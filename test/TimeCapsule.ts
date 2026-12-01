import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { network } from "hardhat";

describe("TimeCapsule", async () => {
  // Runs on Hardhat's simulated network; no QoreChain endpoint is needed.
  const { viem } = await network.create();
  const [wallet] = await viem.getWalletClients();
  const owner = wallet.account.address;

  async function deploy() {
    const capsule = await viem.deployContract("TimeCapsule");
    return { capsule };
  }

  async function latestTimestamp(): Promise<bigint> {
    const client = await viem.getPublicClient();
    const block = await client.getBlock();
    return block.timestamp;
  }

  it("seals a capsule and counts it", async () => {
    const { capsule } = await deploy();
    const now = await latestTimestamp();
    await capsule.write.seal(["Hello, Q-Day!", now + 3600n]);
    assert.equal(await capsule.read.capsuleCount(), 1n);
  });

  it("emits CapsuleSealed with the message hash", async () => {
    const { capsule } = await deploy();
    const now = await latestTimestamp();
    const msg = "Sealed for the future";
    const { keccak256, toHex } = await import("viem");
    const hash = keccak256(toHex(msg));
    await viem.assertions.emitWithArgs(
      capsule.write.seal([msg, now + 60n]),
      capsule,
      "CapsuleSealed",
      [0n, owner, now + 60n, hash],
    );
    const meta = await capsule.read.getCapsule([0n]);
    assert.equal(meta[3], hash);
    assert.equal(meta[4], true);
  });

  it("refuses to reveal while sealed", async () => {
    const { capsule } = await deploy();
    const now = await latestTimestamp();
    await capsule.write.seal(["Not yet", now + 3600n]);
    await assert.rejects(capsule.read.reveal([0n]), /still sealed/);
  });

  it("reveals after the unlock time", async () => {
    const { capsule } = await deploy();
    const now = await latestTimestamp();
    await capsule.write.seal(["Open sesame", now + 3600n]);
    const testClient = await viem.getTestClient();
    await testClient.increaseTime({ seconds: 3601 });
    await testClient.mine({ blocks: 1 });
    assert.equal(await capsule.read.reveal([0n]), "Open sesame");
    const meta = await capsule.read.getCapsule([0n]);
    assert.equal(meta[4], false);
  });

  it("rejects an empty message, a long message, and a bad unlock time", async () => {
    const { capsule } = await deploy();
    const now = await latestTimestamp();
    await assert.rejects(capsule.write.seal(["", now + 60n]), /empty message/);
    await assert.rejects(capsule.write.seal(["x".repeat(281), now + 60n]), /too long/);
    await assert.rejects(capsule.write.seal(["ok", now - 1n]), /in the future/);
    await assert.rejects(
      capsule.write.seal(["ok", now + 366n * 24n * 3600n]),
      /too far out/,
    );
  });

  it("rejects unknown capsule ids", async () => {
    const { capsule } = await deploy();
    await assert.rejects(capsule.read.getCapsule([0n]), /unknown capsule/);
    await assert.rejects(capsule.read.reveal([0n]), /unknown capsule/);
  });

  it("keeps the message out of getCapsule metadata", async () => {
    const { capsule } = await deploy();
    const now = await latestTimestamp();
    await capsule.write.seal(["Secret-ish", now + 3600n]);
    const meta = await capsule.read.getCapsule([0n]);
    assert.equal(meta.length, 5);
    assert.equal(meta[0].toLowerCase(), owner.toLowerCase());
    assert.equal(meta[1], now + 3600n);
  });
});
