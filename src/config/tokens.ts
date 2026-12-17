import type { Address } from "viem"

import { WBNB_ADDRESS } from "@/config/fusion"
import { NATIVE_TOKEN } from "@/lib/rats-router"

export interface Token {
  symbol: string
  name: string
  address: Address
  decimals: number
  logoColor: string
  // Missing for the built-in tokens, whose logo is looked up in the fetched list.
  logoUrl?: string
}

const BEP20_DECIMALS = 18
const HUE_DEGREES = 360

export const BNB_TOKEN: Token = { symbol: "BNB", name: "BNB", address: NATIVE_TOKEN, decimals: 18, logoColor: "oklch(0.8 0.16 85)" }
export const WBNB_TOKEN: Token = { symbol: "WBNB", name: "Wrapped BNB", address: WBNB_ADDRESS, decimals: 18, logoColor: "oklch(0.8 0.16 85)" }
export const USDT_TOKEN: Token = {
  symbol: "USDT",
  name: "Tether USD",
  address: "0x55d398326f99059fF775485246999027B3197955",
  decimals: BEP20_DECIMALS,
  logoColor: "oklch(0.68 0.13 165)",
}

// The RATS token. It has no logo in OKX's list or on DexScreener, so it uses the site's rat icon.
export const RATS_TOKEN: Token = {
  symbol: "RATS",
  name: "RATS",
  address: "0x69C98386f337109d5E3AfC734A8c07c4251F6666",
  decimals: 9,
  logoColor: "oklch(0.62 0.19 5)",
  logoUrl: "/icon.png",
}

export const USDC_TOKEN: Token = { symbol: "USDC", name: "USD Coin", address: "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d", decimals: BEP20_DECIMALS, logoColor: "oklch(0.6 0.14 250)" }
export const USD1_TOKEN: Token = {
  symbol: "USD1",
  name: "World Liberty Financial USD",
  address: "0x8d0D000Ee44948FC98c9B98A4FA4921476f08B0d",
  decimals: BEP20_DECIMALS,
  logoColor: "oklch(0.75 0.12 90)",
}

// Always first in the token picker, above the trending tokens.
export const PINNED_TOKENS: readonly Token[] = [BNB_TOKEN, RATS_TOKEN, USDT_TOKEN, USDC_TOKEN]

// Real BNB Chain (BEP-20) contract addresses. Any other token is added by pasting its address.
export const TOKENS: readonly Token[] = [
  ...PINNED_TOKENS,
  { symbol: "CAKE", name: "PancakeSwap", address: "0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82", decimals: BEP20_DECIMALS, logoColor: "oklch(0.72 0.12 205)" },
  { symbol: "BTCB", name: "Bitcoin BEP2", address: "0x7130d2A12B9BCbFAe4f2634d864A1Ee1Ce3Ead9c", decimals: BEP20_DECIMALS, logoColor: "oklch(0.74 0.17 60)" },
  { symbol: "ETH", name: "Ethereum", address: "0x2170Ed0880ac9A755fd29B2688956BD959F933F8", decimals: BEP20_DECIMALS, logoColor: "oklch(0.55 0.1 270)" },
]

export const DEFAULT_SWAP_PAIR = { from: BNB_TOKEN, to: RATS_TOKEN }

export function isNativeToken(token: Token) {
  return token.address === NATIVE_TOKEN
}

export function isSameToken(a: Token, b: Token) {
  return a.address.toLowerCase() === b.address.toLowerCase()
}

// A token added by pasting its address gets a stable color picked from its address.
export function importedToken(address: Address, details: { symbol: string; name: string; decimals: number; logoUrl?: string }): Token {
  const hue = Number.parseInt(address.slice(2, 6), 16) % HUE_DEGREES
  return { ...details, address, logoColor: `oklch(0.66 0.13 ${hue})` }
}
