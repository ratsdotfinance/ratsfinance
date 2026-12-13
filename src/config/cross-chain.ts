import { parseEther, parseUnits, type Address, type Chain } from "viem"
import { arbitrum, base, bsc, mainnet, robinhood } from "viem/chains"

import type { Token } from "@/config/tokens"

export const SOLANA_CHAIN_ID = 792703809
export const SOLANA_RPC_URL = "https://solana-rpc.publicnode.com"
const RELAY_ICON_URL = (chainId: number) => `https://assets.relay.link/icons/${chainId}/light.png`
const SOLANA_LOGO_URL = "/chains/solana.png"
export const EVM_NATIVE_CURRENCY = "0x0000000000000000000000000000000000000000"
export const SOLANA_NATIVE_CURRENCY = "11111111111111111111111111111111"
const STABLECOIN_DECIMALS = 6
const ETHEREUM_GAS_RESERVE = parseEther("0.003")
const LAYER2_GAS_RESERVE = parseEther("0.0003")
const UNLISTED_LOGO_ADDRESS: Address = "0x000000000000000000000000000000000000dEaD"
const LOGO_TWIN_ON_BNB_CHAIN: Record<string, Address> = {
  USDC: "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d",
  USDT: "0x55d398326f99059fF775485246999027B3197955",
}

export interface PayCoin {
  chainId: number
  symbol: string
  name: string
  currency: string
  decimals: number
  logoColor: string
  logoUrl?: string
  logoAddress: Address
  gasReserve: bigint
}

export interface PayChain {
  id: number
  name: string
  logoUrl: string
  evmChain?: Chain
  coins: PayCoin[]
}

function nativeCoin(chainId: number, symbol: string, name: string, currency: string, decimals: number, logoUrl: string, gasReserve: bigint): PayCoin {
  return {
    chainId,
    symbol,
    name,
    currency,
    decimals,
    logoColor: "oklch(0.55 0.1 270)",
    logoUrl,
    logoAddress: UNLISTED_LOGO_ADDRESS,
    gasReserve,
  }
}

function stablecoin(chainId: number, symbol: string, name: string, currency: string): PayCoin {
  const logoAddress = LOGO_TWIN_ON_BNB_CHAIN[symbol] ?? UNLISTED_LOGO_ADDRESS
  return { chainId, symbol, name, currency, decimals: STABLECOIN_DECIMALS, logoColor: "oklch(0.6 0.14 250)", logoAddress, gasReserve: BigInt(0) }
}

function ether(chainId: number, gasReserve: bigint) {
  return nativeCoin(chainId, "ETH", "Ether", EVM_NATIVE_CURRENCY, 18, RELAY_ICON_URL(mainnet.id), gasReserve)
}

export const PAY_CHAINS: readonly PayChain[] = [
  {
    id: SOLANA_CHAIN_ID,
    name: "Solana",
    logoUrl: SOLANA_LOGO_URL,
    coins: [
      nativeCoin(SOLANA_CHAIN_ID, "SOL", "Solana", SOLANA_NATIVE_CURRENCY, 9, SOLANA_LOGO_URL, parseUnits("0.01", 9)),
      stablecoin(SOLANA_CHAIN_ID, "USDC", "USD Coin", "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"),
      stablecoin(SOLANA_CHAIN_ID, "USDT", "Tether USD", "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB"),
    ],
  },
  {
    id: mainnet.id,
    name: "Ethereum",
    logoUrl: RELAY_ICON_URL(mainnet.id),
    evmChain: mainnet,
    coins: [
      ether(mainnet.id, ETHEREUM_GAS_RESERVE),
      stablecoin(mainnet.id, "USDC", "USD Coin", "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48"),
      stablecoin(mainnet.id, "USDT", "Tether USD", "0xdAC17F958D2ee523a2206206994597C13D831ec7"),
    ],
  },
  {
    id: base.id,
    name: "Base",
    logoUrl: RELAY_ICON_URL(base.id),
    evmChain: base,
    coins: [
      ether(base.id, LAYER2_GAS_RESERVE),
      stablecoin(base.id, "USDC", "USD Coin", "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913"),
      stablecoin(base.id, "USDT", "Tether USD", "0xfde4C96c8593536E31F229EA8f37b2ADa2699bb2"),
    ],
  },
  {
    id: arbitrum.id,
    name: "Arbitrum",
    logoUrl: RELAY_ICON_URL(arbitrum.id),
    evmChain: arbitrum,
    coins: [
      ether(arbitrum.id, LAYER2_GAS_RESERVE),
      stablecoin(arbitrum.id, "USDC", "USD Coin", "0xaf88d065e77c8cC2239327C5EDb3A432268e5831"),
      stablecoin(arbitrum.id, "USDT", "Tether USD", "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9"),
    ],
  },
  {
    id: robinhood.id,
    name: "Robinhood",
    logoUrl: RELAY_ICON_URL(robinhood.id),
    evmChain: robinhood,
    coins: [ether(robinhood.id, LAYER2_GAS_RESERVE), stablecoin(robinhood.id, "USDG", "Global Dollar", "0x5fc5360d0400a0fd4f2af552add042d716f1d168")],
  },
]

export const BNB_PAY_CHAIN = { id: bsc.id, name: "BNB Chain", logoUrl: RELAY_ICON_URL(bsc.id) } as const

export function payChainOf(chainId: number) {
  const chain = PAY_CHAINS.find((payChain) => payChain.id === chainId)
  if (!chain) throw new Error(`Chain ${chainId} is not a pay chain`)
  return chain
}

export function isEvmCurrency(currency: string): currency is Address {
  return currency.startsWith("0x")
}

export function coinAsLogoToken(coin: PayCoin): Token {
  return { symbol: coin.symbol, name: coin.name, address: coin.logoAddress, decimals: coin.decimals, logoColor: coin.logoColor, logoUrl: coin.logoUrl }
}
