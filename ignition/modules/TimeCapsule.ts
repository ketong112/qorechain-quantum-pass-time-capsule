import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

/**
 * Deploys TimeCapsule, the Q-Day Time Capsule app. On QoreChain the deployer
 * needs a registered ML-DSA-87 key and a live EVM authorisation window first
 * (see README: pnpm window register, then pnpm window open).
 */
export default buildModule("TimeCapsuleModule", (m) => {
  const capsule = m.contract("TimeCapsule");
  return { capsule };
});
