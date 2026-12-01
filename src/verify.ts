// Verification draft: sample 10 accounts with open SOL/BTC/ETH perps from web/data/positions.json,
// re-fetch each with a fresh SDK User subscription, and compare liquidationPrice() with the snapshot.
// Same-SDK reproducibility check only (not independent). Also manually compare 3 of the printed addresses against app.drift.trade (Portfolio -> Liq. Price).
import { Connection, Keypair, PublicKey } from '@solana/web3.js';
import { DriftClient, Wallet, User, BulkAccountLoader, convertToNumber, PRICE_PRECISION, MainnetPerpMarkets, MainnetSpotMarkets } from '@drift-labs/sdk';
import { readFileSync } from 'node:fs';

const RPC = process.env.RPC_URL || 'https://api.mainnet-beta.solana.com';
const MKT: Record<string, number> = { 'SOL-PERP': 0, 'BTC-PERP': 1, 'ETH-PERP': 2 };
const rows = JSON.parse(readFileSync('web/data/positions.json', 'utf8')) as any[];
const pick = [...rows].sort(() => Math.random() - 0.5).slice(0, 10);

const conn = new Connection(RPC, 'confirmed');
const loader = new BulkAccountLoader(conn, 'confirmed', 0);
const client = new DriftClient({ connection: conn, wallet: new Wallet(Keypair.generate()), env: 'mainnet-beta',
  accountSubscription: { type: 'polling', accountLoader: loader },
  perpMarketIndexes: [0, 1, 2], spotMarketIndexes: [0, 1],
  oracleInfos: [...new Map([...MainnetPerpMarkets.filter((m) => m.marketIndex <= 2), ...MainnetSpotMarkets.filter((m) => m.marketIndex <= 1)]
    .map((m) => [m.oracle.toBase58(), { publicKey: m.oracle, source: m.oracleSource }])).values()] } as any);
await client.subscribe();
for (const r of pick) {
  const u = new User({ driftClient: client, userAccountPublicKey: new PublicKey(r.user),
    accountSubscription: { type: 'polling', accountLoader: loader } } as any);
  await u.subscribe();
  const fresh = convertToNumber(u.liquidationPrice(MKT[r.market]), PRICE_PRECISION);
  const err = (Math.abs(fresh - r.liq) / r.liq) * 100;
  console.log(`${r.user} ${r.market} ${r.side} snapshot=${r.liq.toFixed(4)} fresh=${fresh.toFixed(4)} err=${err.toFixed(3)}%`);
  await u.unsubscribe();
}
process.exit(0);
