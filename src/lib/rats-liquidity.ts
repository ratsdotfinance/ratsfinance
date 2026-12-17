import { parseAbi } from "viem"

export const ratsLiquidityAbi = parseAbi([
  "struct PoolDeposit { address token; address base; uint256 amountTokenDesired; uint256 amountBaseDesired; uint256 amountTokenMin; uint256 amountBaseMin; uint256 feeBnbMin; uint256 deadline; bool baseFirst; }",
  "struct PoolWithdrawal { address token; address base; uint256 liquidity; uint256 amountTokenMin; uint256 amountBaseMin; uint256 deadline; }",
  "function createPoolWithBase(PoolDeposit deposit, address proposedInviter) payable returns (uint256 liquidity)",
  "function addLiquidityWithBase(PoolDeposit deposit, address proposedInviter) payable returns (uint256 liquidity)",
  "function removeLiquidityWithBase(PoolWithdrawal withdrawal) returns (uint256 amountBase)",
  "function feeBps() view returns (uint16)",
  "function status() view returns (uint8)",
  "function pancakeFactory() view returns (address)",
])

export const pancakeV2FactoryAbi = parseAbi(["function getPair(address tokenA, address tokenB) view returns (address pair)"])

export const pancakeV2PairAbi = parseAbi([
  "function getReserves() view returns (uint112 reserve0, uint112 reserve1, uint32 blockTimestampLast)",
  "function token0() view returns (address)",
  "function totalSupply() view returns (uint256)",
  "function balanceOf(address account) view returns (uint256)",
])

// LiquidityAdded and LiquidityRemoved came from the first version, which paired tokens with BNB only.
export const ratsLiquidityEvents = parseAbi([
  "event LiquidityAdded(address indexed provider, address indexed token, address indexed pair, bool created, uint256 amountToken, uint256 amountBnb, uint256 liquidity, uint256 feeBnb)",
  "event LiquidityRemoved(address indexed provider, address indexed token, address indexed pair, uint256 liquidity, uint256 amountToken, uint256 amountBnb)",
  "event PoolLiquidityAdded(address indexed provider, address indexed token, address indexed pair, address base, bool created, uint256 amountToken, uint256 amountBase, uint256 liquidity, uint256 feeBnb)",
  "event PoolLiquidityRemoved(address indexed provider, address indexed token, address indexed pair, address base, uint256 liquidity, uint256 amountToken, uint256 amountBase)",
])
