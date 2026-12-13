# RATS Finance

A swap aggregator with a 2-level invite program that pays inviters in BNB, built on BNB Smart Chain (BSC).

Website: https://rats.finance · Docs: https://rats.finance/en/docs

## Technology Stack

- Blockchain: BNB Smart Chain (Chain ID 56)
- Smart Contracts: Solidity 0.8.28 (Foundry, OpenZeppelin)
- Frontend: Next.js + wagmi + viem + RainbowKit
- Wallet network: `bsc` from `wagmi/chains` only, see [`src/config/wagmi.ts`](src/config/wagmi.ts)

## Supported Networks

- BNB Smart Chain Mainnet (Chain ID: 56)

Swaps, invites and rewards all settle on BNB Smart Chain. Cross-chain buys let traders pay from Solana, Ethereum, Base, Arbitrum or Robinhood Chain and receive tokens on BNB Smart Chain.

## Contract Addresses

| Network | RatsRouter | RatsReferral |
|---------|------------|--------------|
| BNB Smart Chain Mainnet | [0x5aFF6048F8ab4b8418456664d1c89df785C2A247](https://bscscan.com/address/0x5aFF6048F8ab4b8418456664d1c89df785C2A247) | [0x625e3a7dAf4A5f6cc63D2b37A603265DBfCB64EC](https://bscscan.com/address/0x625e3a7dAf4A5f6cc63D2b37A603265DBfCB64EC) |

## Features

- Best-price swaps on BNB Smart Chain: BNB to token, token to BNB and token to token, including taxed tokens.
- One fee per swap, taken in BNB: 0.8% today, capped at 1% in the contract.
- 2-level invites paid in BNB in the same transaction: Level 1 earns 30% to 50% of the fee by tier (Bronze, Silver, Gold, Diamond), Level 2 earns 10%.
- Invite links by wallet address or short code, such as `https://rats.finance/?ref=yourcode`.
- Give Back: an inviter can share part of their reward with the friends they invited, who claim it in BNB.
- Cross-chain buys into BNB Smart Chain from other chains.
- English and Chinese.
