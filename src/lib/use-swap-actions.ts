"use client"

import { useState } from "react"
import { toast } from "sonner"
import { erc20Abi, maxUint256, WaitForTransactionReceiptTimeoutError, type Address, type Hash } from "viem"
import { bsc } from "viem/chains"
import { useConfig, useReadContract, useWriteContract } from "wagmi"
import { getPublicClient, waitForTransactionReceipt } from "wagmi/actions"

import { isNativeToken, type Token } from "@/config/tokens"
import { useT } from "@/i18n/i18n-provider"
import { requestProtectedRpcOnce } from "@/lib/protected-rpc"
import { ratsRouterAbi } from "@/lib/rats-router"
import type { QuotedRoute } from "@/lib/swap-api"
import { isUserRejection, shortErrorMessage } from "@/lib/wallet-errors"

// Wallets send the bare gas estimate, but a Relay route can need more when it runs than when it was estimated. Running
// short reverts the swap at its last step, so the limit gets headroom. Unused gas is not charged.
const GAS_HEADROOM_PERCENT = BigInt(30)
const PERCENT = BigInt(100)
// A swap normally lands within seconds. A wallet can hand back a hash for a transaction that never reaches the chain
// (MetaMask Smart Transactions dropped by its relay, a private RPC, a gas price under the minimum), so the wait stops
// here instead of spinning forever. A swap that still lands later is not reported here; the trader sees it on BscScan.
const RECEIPT_TIMEOUT_MS = 120_000

export type SwapStep = "idle" | "approving" | "swapping"

interface SwapActionsParams {
  fromToken: Token
  account?: Address
  quotedRoute?: QuotedRoute
  refreshQuote: () => Promise<QuotedRoute>
  // Ask the wallet, before its first swap, to send through the protected RPC.
  isMevProtected: boolean
  isExactApproval: boolean
  gasPrice: bigint | undefined
  onSwapped: () => void
}

function explorerTxUrl(hash: Hash) {
  return `${bsc.blockExplorers.default.url}/tx/${hash}`
}

export function useSwapActions({ fromToken, account, quotedRoute, refreshQuote, isMevProtected, isExactApproval, gasPrice, onSwapped }: SwapActionsParams) {
  const t = useT().swap.toast
  const wagmiConfig = useConfig()
  const { writeContractAsync } = useWriteContract()
  const [step, setStep] = useState<SwapStep>("idle")

  const isNative = isNativeToken(fromToken)
  const allowance = useReadContract({
    address: fromToken.address,
    abi: erc20Abi,
    functionName: "allowance",
    args: account && quotedRoute ? [account, quotedRoute.router] : undefined,
    query: { enabled: !isNative && Boolean(account && quotedRoute) },
  })
  const isAllowanceKnown = isNative || allowance.data !== undefined
  const needsApproval = !isNative && quotedRoute !== undefined && (allowance.data ?? BigInt(0)) < quotedRoute.quote.amountIn

  async function runStep(nextStep: SwapStep, failureTitle: string, action: () => Promise<void>) {
    setStep(nextStep)
    try {
      await action()
    } catch (error) {
      if (isUserRejection(error)) toast(t.rejected)
      else toast.error(failureTitle, { description: shortErrorMessage(error) })
    } finally {
      setStep("idle")
    }
  }

  function approve() {
    return runStep("approving", t.approveFailed, async () => {
      if (!quotedRoute) return
      const hash = await writeContractAsync({
        chainId: bsc.id,
        address: fromToken.address,
        abi: erc20Abi,
        functionName: "approve",
        args: [quotedRoute.router, isExactApproval ? quotedRoute.quote.amountIn : maxUint256],
        gasPrice,
      })
      await waitForTransactionReceipt(wagmiConfig, { chainId: bsc.id, hash })
      await allowance.refetch()
      toast.success(t.approved(fromToken.symbol))
    })
  }

  async function sendSwap(route: QuotedRoute) {
    const request = {
      account,
      address: route.router,
      abi: ratsRouterAbi,
      functionName: "swap",
      args: [route.quote, route.swapCall, route.feeCall, route.proposedInviter],
      value: isNative ? route.quote.amountIn : BigInt(0),
    } as const
    const publicClient = getPublicClient(wagmiConfig, { chainId: bsc.id })
    if (!publicClient) throw new Error("BNB Chain is not configured")
    // Also stops a swap that would revert before the wallet opens.
    const gasEstimate = await publicClient.estimateContractGas(request)
    return writeContractAsync({ ...request, chainId: bsc.id, gas: (gasEstimate * (PERCENT + GAS_HEADROOM_PERCENT)) / PERCENT, gasPrice })
  }

  function swap() {
    return runStep("swapping", t.swapFailed, async () => {
      if (isMevProtected && account) await requestProtectedRpcOnce(wagmiConfig, account)
      const hash = await sendSwap(await refreshQuote())
      const viewTx = { label: t.viewTx, onClick: () => window.open(explorerTxUrl(hash), "_blank", "noopener") }
      const toastId = toast.loading(t.swapSent, { action: viewTx })
      try {
        // Throws if the swap reverted on-chain or did not land in time.
        await waitForTransactionReceipt(wagmiConfig, { chainId: bsc.id, hash, timeout: RECEIPT_TIMEOUT_MS })
        toast.success(t.swapDone, { id: toastId, action: viewTx })
        onSwapped()
      } catch (error) {
        if (error instanceof WaitForTransactionReceiptTimeoutError) toast.warning(t.swapNotConfirmed, { id: toastId, action: viewTx })
        else toast.error(t.swapFailed, { id: toastId, description: shortErrorMessage(error), action: viewTx })
      }
    })
  }

  return { step, isAllowanceKnown, needsApproval, approve, swap }
}
