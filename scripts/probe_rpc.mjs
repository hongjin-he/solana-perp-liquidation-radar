// Probe: count Drift User accounts via public RPC (no dependencies).
const RPC = process.env.RPC_URL || 'https://api.mainnet-beta.solana.com';
const DRIFT = 'dRiftyHA39MWEi3m9aunc5MzRF1JYuBsbn6VPcn33UH';
const res = await fetch(RPC, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({
    jsonrpc: '2.0', id: 1, method: 'getProgramAccounts',
    params: [DRIFT, { encoding: 'base64', dataSlice: { offset: 0, length: 0 }, filters: [{ dataSize: 4376 }] }],
  }),
});
const j = await res.json();
console.log('status', res.status, 'accounts', j.result ? j.result.length : j.error);
