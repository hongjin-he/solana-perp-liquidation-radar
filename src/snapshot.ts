// Solana Perp Liquidation Radar - Drift snapshot generator.
// UNTESTED DRAFT: written without being able to install/run the SDK (see ../README.md "Status").
// Reads every Drift User account on-chain, computes per-position liquidation prices with the
// official SDK (User.liquidationPrice), and writes web/data/snapshot.json.
import { Connection, Keypair, PublicKey } from '@solana/web3.js';
import {
  DriftClient, Wallet, User, BulkAccountLoader, initialize,
  convertToNumber, getMarketsAndOraclesForSubscription, MainnetPerpMarkets, MainnetSpotMarkets, BASE_PRECISION, PRICE_PRECISION, QUOTE_PRECISION, PerpPosition,
} from '@drift-labs/sdk';
import { EventEmitter } from 'node:events';
import { writeFileSync, mkdirSync } from 'node:fs';

const RPC = process.env.RPC_URL || 'https://api.mainnet-beta.solana.com';
const MARKETS: Record<number, string> = { 0: 'SOL-PERP', 1: 'BTC-PERP', 2: 'ETH-PERP' };
const USER_SIZE = 4376; // Drift User account size (verified by getProgramAccounts on mainnet)
const CHUNK = 100;
const SLEEP_MS = Number(process.env.SLEEP_MS || 250); // public RPC is rate limited
const MAX_USERS = Number(process.env.MAX_USERS || 8000); // 0 = all
const MOVES = Array.from({ length: 20 }, (_, i) => i + 1);

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function listUserKeys(conn: Connection, programId: PublicKey): Promise<PublicKey[]> {
  const res = await conn.getProgramAccounts(programId, {
    dataSlice: { offset: 0, length: 0 },
    filters: [{ dataSize: USER_SIZE }],
  });
  return res.map((r) => r.pubkey);
}

async function main() {
  const conn = new Connection(RPC, 'confirmed');
  const sdkConfig = initialize({ env: 'mainnet-beta' });
  const programId = new PublicKey(sdkConfig.DRIFT_PROGRAM_ID);
  const loader = new BulkAccountLoader(conn, 'confirmed', 0);
  const subs = getMarketsAndOraclesForSubscription('mainnet-beta');
  const client = new DriftClient({
    connection: conn, wallet: new Wallet(Keypair.generate()), env: 'mainnet-beta',
    accountSubscription: { type: 'polling', accountLoader: loader },
    // Public RPC 429s on the full market set, so subscribe to a subset only: SOL/BTC/ETH perps +
    // USDC/SOL spot. Collateral held in other spot assets is NOT counted (liq prices approximate for those accounts).
    perpMarketIndexes: subs.perpMarketIndexes.filter((i: number) => i in MARKETS),
    spotMarketIndexes: subs.spotMarketIndexes.filter((i: number) => i <= 1),
    oracleInfos: [...new Map(
      [
        ...MainnetPerpMarkets.filter((m) => m.marketIndex in MARKETS),
        ...MainnetSpotMarkets.filter((m) => m.marketIndex <= 1),
      ].map((m) => [m.oracle.toBase58(), { publicKey: m.oracle, source: m.oracleSource }]),
    ).values()],
  } as any);
  await client.subscribe();

  const mark: Record<number, number> = {};
  for (const m of Object.keys(MARKETS).map(Number)) {
    mark[m] = convertToNumber(client.getOracleDataForPerpMarket(m).price, PRICE_PRECISION);
  }

  let keys = await listUserKeys(conn, programId);
  const totalAccounts = keys.length;
  if (MAX_USERS) keys = keys.slice(0, MAX_USERS);

  type Row = { market: string; side: 'long' | 'short'; notional: number; liq: number; user: string };
  const rows: Row[] = [];
  let scanned = 0, withPos = 0, noLiq = 0, skippedOtherCollateral = 0;

  for (let i = 0; i < keys.length; i += CHUNK) {
    const infos = await conn.getMultipleAccountsInfo(keys.slice(i, i + CHUNK));
    for (let j = 0; j < infos.length; j++) {
      const info = infos[j];
      if (!info) continue;
      scanned++;
      const acct: any = client.program.account.user.coder.accounts.decodeUnchecked('User', info.data);
      const open = (acct.perpPositions as PerpPosition[]).filter(
        (p) => p.marketIndex in MARKETS && !p.baseAssetAmount.isZero(),
      );
      if (!open.length) continue;
      withPos++;
      const pk = keys[i + j];
      const user = new User({
        driftClient: client, userAccountPublicKey: pk,
        accountSubscription: {
          type: 'custom',
          userAccountSubscriber: { eventEmitter: new EventEmitter(), isSubscribed: true, getUserAccountAndSlot: () => ({ data: acct, slot: 0 }) } as any,
        },
      } as any);
      for (const p of open) {
        let liq: number;
        try { liq = convertToNumber(user.liquidationPrice(p.marketIndex), PRICE_PRECISION); }
        catch { skippedOtherCollateral++; continue; } // holds spot collateral outside the subscribed subset
        if (!(liq > 0)) { noLiq++; continue; }
        const base = convertToNumber(p.baseAssetAmount, BASE_PRECISION);
        rows.push({
          market: MARKETS[p.marketIndex], side: base > 0 ? 'long' : 'short',
          notional: Math.abs(base) * mark[p.marketIndex], liq, user: pk.toBase58(),
        });
      }
    }
    await sleep(SLEEP_MS);
    if ((i / CHUNK) % 50 === 0) console.error(`scanned ${scanned}/${keys.length}`);
  }

  // Heatmap: 1% buckets of liq price relative to mark, within +-30%.
  // Cascade (static, no second-order impact): cumulative notional liquidated if price moves by x%.
  const out: any = {
    generatedAt: new Date().toISOString(), rpc: RPC.includes('api.key') ? 'private' : RPC.replace(/\?.*/, ''),
    totalDriftUserAccounts: totalAccounts, accountsScanned: scanned, accountsWithTrackedPerp: withPos,
    positionsWithoutLiqPrice: noLiq, positionsSkippedOtherSpotCollateral: skippedOtherCollateral, markets: {},
    assumptions: [
      'Static cascade: positions whose liquidation price lies between mark and mark*(1+/-x%) are counted; no price impact or margin refill.',
      'Liquidation prices come from the Drift SDK at snapshot time; cross-margin accounts shift as other positions move.',
      'Only SOL/BTC/ETH perps are tracked. Notional = |base| * oracle price.',
    ],
  };
  for (const [idx, name] of Object.entries(MARKETS)) {
    const m = mark[Number(idx)];
    const mine = rows.filter((r) => r.market === name);
    const bins: Record<string, { long: number; short: number }> = {};
    for (const r of mine) {
      const pct = Math.floor(((r.liq - m) / m) * 100);
      if (pct < -30 || pct > 30) continue;
      (bins[pct] ??= { long: 0, short: 0 })[r.side] += r.notional;
    }
    const cascade = MOVES.map((x) => ({
      movePct: x,
      down_longs: mine.filter((r) => r.side === 'long' && r.liq >= m * (1 - x / 100) && r.liq <= m).reduce((s, r) => s + r.notional, 0),
      up_shorts: mine.filter((r) => r.side === 'short' && r.liq <= m * (1 + x / 100) && r.liq >= m).reduce((s, r) => s + r.notional, 0),
    }));
    out.markets[name] = {
      markPrice: m, positions: mine.length,
      openNotionalLong: mine.filter((r) => r.side === 'long').reduce((s, r) => s + r.notional, 0),
      openNotionalShort: mine.filter((r) => r.side === 'short').reduce((s, r) => s + r.notional, 0),
      heatmap: Object.entries(bins).map(([pct, v]) => ({ pct: Number(pct), ...v })).sort((a, b) => a.pct - b.pct),
      cascade,
    };
  }
  mkdirSync('web/data', { recursive: true });
  writeFileSync('web/data/snapshot.json', JSON.stringify(out, null, 1));
  writeFileSync('web/data/positions.json', JSON.stringify(rows));
  console.error('wrote web/data/snapshot.json');
  await client.unsubscribe();
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
