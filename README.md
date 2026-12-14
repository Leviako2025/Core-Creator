# Core-Creator
WORLD CORE PLANET

## Galactic Guardian

Summon the holographic CYAN-01 guardian to battle a Void Monster.
Use Fight, Pulse Beam, Star Shield, or Nova Strike in the battle panel.
The holographic tower is built into the world; use its control to hide or show it.

## Holographic character NFTs

The collection panel connects to Base Sepolia and mints ERC-721 characters with
on-chain SVG artwork and JSON metadata. The contract is free to mint by default;
the owner can set an ERC-20 price later. Minting and any token approval require
confirmation in the user's wallet. The app never asks for a seed phrase or private key.

### Deploying the collection

1. Open `contracts/HolographicCharacters.sol` in Remix and compile with Solidity 0.8.24.
2. Connect Remix to MetaMask on Base Sepolia and deploy with the existing ERC-20
   token address as the constructor argument:
   `0xc07E97021A8F4B2b8D1c63e4f8A91D52e7B3a901`
3. The deploying wallet is the collection owner and initial payment treasury.
   Paste the new ERC-721 address into the app's collection panel and choose
   **Load collection**.
4. Minting is free until the owner calls `setMintPrice`. A nonzero price is set
   in the ERC-20 token's smallest units; collectors approve the exact amount in
   their wallet before minting.
