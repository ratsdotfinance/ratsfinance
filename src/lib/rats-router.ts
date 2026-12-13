import { parseAbi, zeroAddress, type Address, type Hex } from "viem"

// Mirrors contracts/src/RatsRouter.sol. Keep field order and names identical to the Solidity structs.

export const NATIVE_TOKEN = zeroAddress
export const BPS_DENOMINATOR = BigInt(10_000)

export interface SwapCall {
  target: Address
  spender: Address
  data: Hex
}

export interface SwapQuote {
  tokenIn: Address
  tokenOut: Address
  amountIn: bigint
  swapAmountIn: bigint
  feeAmountIn: bigint
  minAmountOut: bigint
  deadline: bigint
}

export const EMPTY_SWAP_CALL: SwapCall = { target: zeroAddress, spender: zeroAddress, data: "0x" }
export const ratsRouterAbi = parseAbi([
  "struct SwapQuote { address tokenIn; address tokenOut; uint256 amountIn; uint256 swapAmountIn; uint256 feeAmountIn; uint256 minAmountOut; uint256 deadline; }",
  "struct SwapCall { address target; address spender; bytes data; }",
  "struct BuyOrder { address tokenOut; uint256 swapAmountIn; uint256 minAmountOut; address target; bytes data; }",
  "function swap(SwapQuote quote, SwapCall swapCall, SwapCall feeCall, address proposedInviter) payable returns (uint256 amountOut)",
  "function bridgeIn(address user, uint16 maxFeeBps, address inviter, bytes inviteSignature) returns (uint256 amountOut)",
  "function bridgeInAndBuy(address user, uint16 maxFeeBps, address inviter, bytes inviteSignature, BuyOrder order) returns (uint256 amountOut)",
  "function feeBps() view returns (uint16)",
  "function isFeeFree(address account) view returns (bool)",
  "function referral() view returns (address)",
  "function swapCount() view returns (uint256)",
  "function totalVolumeBnb() view returns (uint256)",
  "function totalFeesBnb() view returns (uint256)",
  "function totalLevel1Rewards() view returns (uint256)",
  "function totalLevel2Rewards() view returns (uint256)",
  "function totalGiveBack() view returns (uint256)",
  "function status() view returns (uint8)",
])

// Router.status(), in the order of the Solidity enum.
export const ROUTER_STATUSES = ["live", "paused", "shutdown"] as const
export type RouterStatus = (typeof ROUTER_STATUSES)[number]

export const ratsReferralAbi = parseAbi([
  "function inviterForCode(string code) view returns (address)",
  "function isInviterLocked(address trader) view returns (bool)",
  "function inviterOf(address trader) view returns (address)",
  "function teamVolumeOf(address inviter) view returns (uint256)",
  "function tierIndexOf(address inviter) view returns (uint8)",
  "function level1EarnedOf(address account) view returns (uint256)",
  "function level2EarnedOf(address account) view returns (uint256)",
  "function kolShareBpsOf(address account) view returns (uint16)",
  "function codeOf(address account) view returns (bytes32)",
  "function claimCode(string code)",
  "function level2ShareBps() view returns (uint16)",
  "function inviteeCountOf(address inviter) view returns (uint256)",
  "struct Tier { uint128 minTeamVolume; uint16 level1ShareBps; }",
  "function tiers() view returns (Tier[4])",
  "function level1ShareBpsOf(address inviter) view returns (uint16)",
  "function giveBackBpsOf(address inviter) view returns (uint16)",
  "function setGiveBack(uint16 giveBackBps)",
  "function claimableOf(address account) view returns (uint256)",
  "function claim()",
  "function treasuryWallet() view returns (address)",
])

export function feeOf(amount: bigint, feeBps: bigint) {
  return (amount * feeBps) / BPS_DENOMINATOR
}
