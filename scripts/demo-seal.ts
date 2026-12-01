/**
 * demo-seal.ts — seal one capsule on the QoreChain testnet, show that it
 * cannot be opened early, wait for the unlock, then open it.
 *
 * Run:  npx tsx --env-file=.env scripts/demo-seal.ts
 * Needs: PRIVATE_KEY in .env, a registered PQC key and a live EVM window
 *        (pnpm window register / pnpm window open).
 */
import { readFileSync } from "node:fs";
import {
  createPublicClient,
  createWalletClient,
  http,
  type Hex,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";

const CONTRACT = "0x3C963A7a23200b5F7C306e13D0B68D9b8b1a987c" as const;
const RPC = "https://evm-testnet.qore.host";
const CHAIN = {
  id: 9800,
  name: "qorechain-diana",
  nativeCurrency: { name: "QOR", symbol: "QOR", decimals: 6 },
  rpcUrls: { default: { http: [RPC] } },
} as const;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const artifact = JSON.parse(
    readFileSync("artifacts/contracts/TimeCapsule.sol/TimeCapsule.json", "utf8"),
  ) as { abi: never };
  const key = process.env.PRIVATE_KEY?.trim();
  if (!key || !/^0x[0-9a-fA-F]{64}$/.test(key)) throw new Error("Set PRIVATE_KEY in .env");
  const account = privateKeyToAccount(key as Hex);
  const publicClient = createPublicClient({ chain: CHAIN, transport: http(RPC) });
  const wallet = createWalletClient({ account, chain: CHAIN, transport: http(RPC) });

  const count = (await publicClient.readContract({
    address: CONTRACT,
    abi: artifact.abi,
    functionName: "capsuleCount",
  })) as bigint;
  console.log("existing capsules:", count.toString());

  const message = "Q-Day Time Capsule #1 — sealed 1 Dec 2026 for the Build Before Q-Day fest. Quantum-safe today, readable soon.";
  const latest = await publicClient.getBlock();
  const unlockTime = latest.timestamp + 120n; // opens in 2 minutes
  console.log("sealing capsule, unlock at", new Date(Number(unlockTime) * 1000).toISOString());

  const sealHash = await wallet.writeContract({
    address: CONTRACT,
    abi: artifact.abi,
    functionName: "seal",
    args: [message, unlockTime],
  });
  console.log("seal tx:", sealHash);
  await publicClient.waitForTransactionReceipt({ hash: sealHash });
  console.log("seal confirmed. capsule id:", count.toString());

  // Early reveal must fail.
  try {
    await publicClient.readContract({
      address: CONTRACT,
      abi: artifact.abi,
      functionName: "reveal",
      args: [count],
    });
    console.log("ERROR: early reveal did NOT revert");
  } catch (e) {
    console.log("early reveal reverted as expected:", (e as Error).message.split("\n")[0].slice(0, 120));
  }

  const meta = (await publicClient.readContract({
    address: CONTRACT,
    abi: artifact.abi,
    functionName: "getCapsule",
    args: [count],
  })) as [string, bigint, bigint, string, boolean];
  console.log("metadata: owner", meta[0], "| unlock", new Date(Number(meta[1]) * 1000).toISOString(), "| sealed:", meta[4]);

  console.log("waiting for unlock (~2 min)...");
  await sleep(135_000);

  const revealHash = await wallet.writeContract({
    address: CONTRACT,
    abi: artifact.abi,
    functionName: "reveal",
    args: [count],
  });
  console.log("reveal tx:", revealHash);
  const receipt = await publicClient.waitForTransactionReceipt({ hash: revealHash });
  console.log("reveal confirmed in block", receipt.blockNumber.toString());
  console.log("message:", message);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
