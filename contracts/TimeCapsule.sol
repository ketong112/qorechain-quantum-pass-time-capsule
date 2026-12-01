// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title Q-Day Time Capsule
/// @notice Seal a short message on chain that the contract will not reveal
///         until its unlock time has passed. Anyone can seal a capsule;
///         anyone can read it once it opens. The time lock is enforced by
///         the contract: `reveal` reverts while the capsule is sealed.
/// @dev Raw chain storage is public on every EVM chain, so the seal is a
///      time-locked reveal ceremony, not encryption. Do not seal secrets.
///      Messages are capped at 280 characters and unlocks at 365 days so
///      a capsule stays cheap to seal on the QoreChain testnet.
contract TimeCapsule {
    /// @notice Longest message allowed, in characters.
    uint256 public constant MAX_MESSAGE_LENGTH = 280;

    /// @notice Longest lock allowed, in seconds (365 days).
    uint256 public constant MAX_LOCK_DURATION = 365 days;

    /// @notice One sealed message.
    struct Capsule {
        address owner;
        string message;
        uint256 unlockTime;
        uint256 createdAt;
    }

    /// @notice All capsules, in sealing order.
    Capsule[] private capsules;

    /// @notice Emitted when a capsule is sealed.
    /// @param id The capsule's id.
    /// @param owner Who sealed it.
    /// @param unlockTime When it opens (unix seconds).
    /// @param messageHash keccak256 of the message, so the opening can be checked.
    event CapsuleSealed(
        uint256 indexed id,
        address indexed owner,
        uint256 unlockTime,
        bytes32 messageHash
    );

    /// @notice Emitted when a capsule is opened (read) after its unlock time.
    event CapsuleOpened(uint256 indexed id, address indexed reader);

    /// @notice Seal a message until `unlockTime`.
    /// @param message The message to seal (1-280 characters).
    /// @param unlockTime Unix time when the capsule opens. Must be in the
    ///        future and at most 365 days out.
    /// @return id The new capsule's id.
    function seal(string calldata message, uint256 unlockTime) external returns (uint256 id) {
        bytes memory raw = bytes(message);
        require(raw.length > 0, "TimeCapsule: empty message");
        require(raw.length <= MAX_MESSAGE_LENGTH, "TimeCapsule: message too long");
        require(unlockTime > block.timestamp, "TimeCapsule: unlock must be in the future");
        require(
            unlockTime <= block.timestamp + MAX_LOCK_DURATION,
            "TimeCapsule: unlock too far out"
        );

        id = capsules.length;
        capsules.push(
            Capsule({
                owner: msg.sender,
                message: message,
                unlockTime: unlockTime,
                createdAt: block.timestamp
            })
        );
        emit CapsuleSealed(id, msg.sender, unlockTime, keccak256(raw));
    }

    /// @notice Read a capsule's message. Reverts while it is sealed.
    /// @param id The capsule's id.
    /// @return message The sealed message.
    function reveal(uint256 id) external returns (string memory message) {
        require(id < capsules.length, "TimeCapsule: unknown capsule");
        Capsule storage capsule = capsules[id];
        require(block.timestamp >= capsule.unlockTime, "TimeCapsule: still sealed");
        emit CapsuleOpened(id, msg.sender);
        return capsule.message;
    }

    /// @notice Read a capsule's metadata without its message.
    /// @param id The capsule's id.
    /// @return owner Who sealed it.
    /// @return unlockTime When it opens (unix seconds).
    /// @return createdAt When it was sealed (unix seconds).
    /// @return messageHash keccak256 of the message.
    /// @return isSealed True while the unlock time has not passed.
    function getCapsule(uint256 id)
        external
        view
        returns (
            address owner,
            uint256 unlockTime,
            uint256 createdAt,
            bytes32 messageHash,
            bool isSealed
        )
    {
        require(id < capsules.length, "TimeCapsule: unknown capsule");
        Capsule storage capsule = capsules[id];
        return (
            capsule.owner,
            capsule.unlockTime,
            capsule.createdAt,
            keccak256(bytes(capsule.message)),
            block.timestamp < capsule.unlockTime
        );
    }

    /// @notice How many capsules exist.
    function capsuleCount() external view returns (uint256) {
        return capsules.length;
    }
}
