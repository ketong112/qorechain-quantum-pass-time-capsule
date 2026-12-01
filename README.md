# Q-Day Time Capsule

Seal a short message on the QoreChain testnet. The contract will not reveal it
until its unlock time has passed — then anyone can open it. Built for the
**Build Before Q-Day** developer fest, **Quantum Pass** (beginner level), solo.

A capsule is sealed with a **hybrid-signed transaction**: the account's
classical secp256k1 key plus its post-quantum ML-DSA-87 key, both checked by
the validators. The chain emits a `pqc_hybrid_verify` event with status
`verified` for it.

**Project page:** https://build.qorechain.io/p/q-day-time-capsule ·
**Demo video (2:55):** https://youtu.be/e6EmhiQKG0E

## Live on the QoreChain testnet (`qorechain-diana`, EVM chain ID 9800)

| What | Address / hash |
| --- | --- |
| TimeCapsule contract | `0x3C963A7a23200b5F7C306e13D0B68D9b8b1a987c` |
| Deployer / sealer (testnet only) | `0xeA6Cb499d9A60A3C97700FE2BA2F506b94Ce4B43` (`qor1afktfxwe5c9re9mspl3t5t6sdw2vuj6r7zr6v5`) |
| PQC key registration | `11AF198923CE9FF770C60E08FBAAE30411052B497F4669A284B21271D26DB10E` (native lane) |
| Hybrid-signed window open | `4954219F84EAEEBFA05E68FAFA4FBDF663ED96939521881F5C6D60B71C1DE349` — `pqc_hybrid_verify` status `verified`, algorithm `dilithium5` |
| Seal capsule #0 | `0x5fe9109b143f9fb0a33f4ed65929fe419e866e221f8414964e8ebe7af04302b9` (block 11097187) |
| Reveal capsule #0 | `0x9334f62ca709fe845535950a27c1506a730b71e6df3f93dba0d1884ae1d0d1c1` (block 11097281) |
| Hybrid-signed window open (demo video) | `943A56F0A2E12AC656A10B918758F21015C5FAA29F6959932B9F100633899BE3` — `pqc_hybrid_verify` status `verified`, algorithm `dilithium5` |
| Seal capsule #1 (demo video) | `0xe5fcb6e0663e604f92b13f3aef98124c57ebf173123671a043b40c0ec857b7c2` — "Q-Day Time Capsule #1 — sealed 1 Dec 2026 for the Build Before Q-Day fest. Quantum-safe today, readable soon." |
| Reveal capsule #1 (demo video) | `0xc62c38070e60071d4b99f2ac2eda61bf629c69d94ae25826e9c7d92081ed4aec` (block 11097700) |
| Faucet claim (100 test QOR) | `726ACB3CC6B1983B907D9AAED2877D686F9F6E2F8B8A656B62A007596DC049F0` |

Explorer: https://explore.qore.network (switch to Testnet) — search any hash above.
REST check for the hybrid transaction:
`GET https://api-testnet.qore.host/cosmos/tx/v1beta1/txs/4954219F84EAEEBFA05E68FAFA4FBDF663ED96939521881F5C6D60B71C1DE349`

## What it does

- `seal(string message, uint256 unlockTime)` — seal a message (1–280 chars)
  until a future unlock time (max 365 days out). Emits `CapsuleSealed` with the
  message hash. Returns the capsule id.
- `reveal(uint256 id)` — open a capsule after its unlock time. Reverts with
  `TimeCapsule: still sealed` before that. Emits `CapsuleOpened`.
- `getCapsule(uint256 id)` — metadata only (owner, unlock time, created time,
  message hash, sealed or not). The message itself is never in this answer.
- `capsuleCount()` — how many capsules exist.

Honest note: raw chain storage is public on every EVM chain, so the seal is a
time-locked reveal ceremony enforced by the contract — not encryption. Do not
seal secrets.

## Try it

### Web UI (connects QoreX)

Open `apps/web/index.html` in a browser (any static host works, or just open
the file). It connects **QoreX** (`window.qorex.evm`, EIP-1193) or MetaMask as
a fallback, switches to chain 9800, and lets you seal capsules and open them
once unlocked. The end-to-end flow verified for this repo is the CLI flow
below; the web UI implements the same contract calls against QoreX per the
QoreChain dApp integration docs.

### CLI (the verified path)

```sh
pnpm install
pnpm test            # 9 passing: 2 scaffold Counter + 7 TimeCapsule
pnpm window status   # shows the throwaway testnet account
pnpm window register # one-time ML-DSA-87 key registration (~0.09 QOR)
pnpm window open     # hybrid-signed tx that opens the EVM authorisation window
pnpm deploy:capsule  # deploys TimeCapsule to the testnet
npx tsx --env-file=.env scripts/demo-seal.ts   # seals capsule, proves early
                     # reveal reverts, waits for unlock, opens it
```

The throwaway testnet account lives in `.env` (`PRIVATE_KEY` +
`QORE_PQC_RECOVERY_CODE`). It holds test QOR only — never real funds, never
commit `.env` (it is gitignored). Get test QOR from the dashboard faucet:
https://dashboard.qorechain.io/faucet (100 QOR / 24h).

## How it was built

Scaffolded with `create-qorechain-dapp@0.14.0`:

```sh
npx create-qorechain-dapp@latest qday-time-capsule -t hardhat --network testnet --package-manager pnpm
```

The scaffold's `Counter` contract and its test are kept as-is. Everything
under `contracts/TimeCapsule.sol`, `test/TimeCapsule.ts`,
`ignition/modules/TimeCapsule.ts`, `scripts/demo-seal.ts` and `apps/web/` is
original work written for this fest. The idea (a time-locked message capsule)
is different from the fest's example apps (counter, guestbook, inspector, pay,
tip jar, airdrop): the lock is the feature — the contract itself refuses to
reveal before the unlock time, and the demo proves the revert on chain.

## Credits (open source used)

- [create-qorechain-dapp](https://www.npmjs.com/package/create-qorechain-dapp)
  (`@qorechain/sdk`, `@qorechain/evm`) — scaffold, PQC key + EVM window
  helpers. Apache-2.0.
- [Hardhat 3](https://hardhat.org/) + Hardhat Ignition — build, test, deploy.
- [viem](https://viem.sh/) — test + demo script chain client.
- [ethers v6](https://docs.ethers.org/) (CDN in `apps/web/`) — browser wallet calls.
- QoreChain docs: Workshop 1 guide
  (https://docs.qorechain.io/build-before-qday/workshop-1) — the hybrid-signing
  flow this project follows.

## License

MIT — see [LICENSE](LICENSE).
