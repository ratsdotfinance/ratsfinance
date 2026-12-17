import { getAddress, isAddress, type Address } from "viem"

// The live contracts, from env so a new deployment is a Railway variable change. The NEXT_PUBLIC_ values are written
// into the browser code when the site is built, so changing them needs a redeploy. Each process.env name must stay
// written out in full: that is how Next finds and inlines it.

function requiredAddress(name: string, value: string | undefined): Address {
  if (!value || !isAddress(value)) throw new Error(`${name} must be set to a contract address`)
  return getAddress(value)
}

export const CONTRACTS = {
  router: requiredAddress("NEXT_PUBLIC_RATS_ROUTER_ADDRESS", process.env.NEXT_PUBLIC_RATS_ROUTER_ADDRESS),
  referral: requiredAddress("NEXT_PUBLIC_RATS_REFERRAL_ADDRESS", process.env.NEXT_PUBLIC_RATS_REFERRAL_ADDRESS),
} as const

export function liquidityContractAddress() {
  return requiredAddress("NEXT_PUBLIC_RATS_LIQUIDITY_ADDRESS", process.env.NEXT_PUBLIC_RATS_LIQUIDITY_ADDRESS)
}

// Routers replaced by a newer one. Their trades still count on Stats, profiles, teams and the frenzy leaderboard.
const RETIRED_ROUTERS: readonly Address[] = [getAddress("0x7efDEFDBB853cC59D77efa605f7AE004C32718F4")]
if (RETIRED_ROUTERS.includes(CONTRACTS.router)) throw new Error("NEXT_PUBLIC_RATS_ROUTER_ADDRESS is a retired router")
export const ALL_ROUTERS: Address[] = [CONTRACTS.router, ...RETIRED_ROUTERS]

export const EXPLORER_ADDRESS_URL = "https://bscscan.com/address"
export const EXPLORER_TX_URL = "https://bscscan.com/tx"
