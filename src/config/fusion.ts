import { parseAbi, type Address } from "viem"

export const PANCAKE_V2_ROUTER: Address = "0x10ED43C718714eb63d5aA57B78B54704E256024E"
export const WBNB_ADDRESS: Address = "0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c"
export const pancakeV2RouterAbi = parseAbi(["function getAmountsOut(uint256 amountIn, address[] path) view returns (uint256[] amounts)"])

// BNB Chain caps one transaction at 2^24 gas (16.7M). A plain token costs ~29k gas per wallet, but taxed tokens cost
// more: BabyAsteroid measured ~37k, which stopped a 500-wallet run. 400 keeps such tokens under the cap.
export const MAX_WALLETS_PER_DISTRIBUTION = 400
export const MAX_VARIANCE_BPS = 9_000
// Room for the price to move between quoting and the transaction landing.
export const DEFAULT_EXACT_BUFFER_PERCENT = "2"
// A taxed token arrives short by its tax, and buyAndDistribute checks what arrives, so this must cover the tax too.
export const DEFAULT_SPEND_SLIPPAGE_PERCENT = "5"
