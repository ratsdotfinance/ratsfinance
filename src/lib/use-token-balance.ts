"use client"

import { erc20Abi, type Address } from "viem"
import { useBalance, useReadContract } from "wagmi"

import { isNativeToken, type Token } from "@/config/tokens"

export function useTokenBalance(token: Token | undefined, account?: Address) {
  const isNative = token !== undefined && isNativeToken(token)
  const native = useBalance({ address: account, query: { enabled: Boolean(account) && isNative } })
  const erc20 = useReadContract({
    address: token?.address,
    abi: erc20Abi,
    functionName: "balanceOf",
    args: account ? [account] : undefined,
    query: { enabled: Boolean(account) && token !== undefined && !isNative },
  })
  return {
    balance: isNative ? native.data?.value : erc20.data,
    refetch: isNative ? native.refetch : erc20.refetch,
  }
}
