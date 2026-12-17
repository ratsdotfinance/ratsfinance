"use client"

import type { UseQueryResult } from "@tanstack/react-query"
import { useState } from "react"
import { isAddressEqual, type Address } from "viem"
import { bsc } from "viem/chains"
import { useAccount, useSwitchChain } from "wagmi"

import { ConnectWalletButton } from "@/components/layout/connect-wallet-button"
import { ImpactConfirmDialog } from "@/components/swap/impact-confirm-dialog"
import { Button } from "@/components/ui/button"
import type { Token } from "@/config/tokens"
import { useT } from "@/i18n/i18n-provider"
import type { AggregatorId } from "@/lib/aggregators"
import { IMPACT_TOO_HIGH_ERROR_CODE, isHighPriceImpact, needsTypedConfirmation } from "@/lib/price-impact"
import { chooseRoute, QuoteRequestError, type SwapRoutes } from "@/lib/swap-api"
import { useSwapActions } from "@/lib/use-swap-actions"
import { useSwapsBlockedReason } from "@/lib/use-swaps-blocked-reason"

interface SwapActionButtonProps {
  fromToken: Token
  amountIn: bigint
  balance?: bigint
  quoteQuery: UseQueryResult<SwapRoutes>
  fetchExecutableRoutes: (trader: Address) => Promise<SwapRoutes>
  preferredAggregator?: AggregatorId
  isBuyingHoneypot: boolean
  isMevProtected: boolean
  isExactApproval: boolean
  gasPrice: bigint | undefined
  onSwapped: () => void
}

interface ButtonState {
  label: string
  onClick?: () => void
  isDangerous?: boolean
}

function isImpactTooHigh(error: unknown) {
  return error instanceof QuoteRequestError && error.code === IMPACT_TOO_HIGH_ERROR_CODE
}

// A quote is only sent if it was built for exactly this trader and amount, not a placeholder from an earlier input.
function usableQuote(quoteQuery: UseQueryResult<SwapRoutes>, preferredAggregator: AggregatorId | undefined, account: Address | undefined, amountIn: bigint) {
  const { data, isPlaceholderData } = quoteQuery
  if (!data || isPlaceholderData || !account) return undefined
  const route = chooseRoute(data, preferredAggregator)
  return route.quote.amountIn === amountIn && isAddressEqual(route.trader, account) ? route : undefined
}

export function SwapActionButton({
  fromToken,
  amountIn,
  balance,
  quoteQuery,
  fetchExecutableRoutes,
  preferredAggregator,
  isBuyingHoneypot,
  isMevProtected,
  isExactApproval,
  gasPrice,
  onSwapped,
}: SwapActionButtonProps) {
  const t = useT()
  const { address, chainId, isConnected } = useAccount()
  const { switchChain } = useSwitchChain()
  const blockedReason = useSwapsBlockedReason()
  const [isConfirmingImpact, setIsConfirmingImpact] = useState(false)
  const quotedRoute = usableQuote(quoteQuery, preferredAggregator, address, amountIn)
  const hasQuoteFailed = quoteQuery.isError && !quoteQuery.isFetching
  const quoteFailure = isImpactTooHigh(quoteQuery.error) ? t.swap.action.impactTooHigh : t.swap.action.quoteFailed

  async function refreshQuote() {
    if (!address) throw new Error("Connect your wallet first")
    return chooseRoute(await fetchExecutableRoutes(address), preferredAggregator)
  }

  const actions = useSwapActions({ fromToken, account: address, quotedRoute, refreshQuote, isMevProtected, isExactApproval, gasPrice, onSwapped })

  function resolveState(): ButtonState {
    const labels = t.swap.action
    if (blockedReason) return { label: t.common[blockedReason] }
    if (chainId !== bsc.id) return { label: t.wallet.wrongNetwork, onClick: () => switchChain({ chainId: bsc.id }) }
    if (actions.step === "approving") return { label: labels.approving(fromToken.symbol) }
    if (actions.step === "swapping") return { label: labels.swapping }
    if (amountIn === BigInt(0)) return { label: labels.enterAmount }
    if (balance !== undefined && balance < amountIn) return { label: labels.insufficient(fromToken.symbol) }
    if (hasQuoteFailed) return { label: quoteFailure }
    if (!quotedRoute || !actions.isAllowanceKnown) return { label: labels.findingPrice }
    if (actions.needsApproval) return { label: labels.approve(fromToken.symbol), onClick: actions.approve }
    if (needsTypedConfirmation(quotedRoute.priceImpact)) return { label: labels.swapAnyway, onClick: () => setIsConfirmingImpact(true), isDangerous: true }
    if (isBuyingHoneypot || isHighPriceImpact(quotedRoute.priceImpact)) return { label: labels.swapAnyway, onClick: actions.swap, isDangerous: true }
    return { label: labels.swap, onClick: actions.swap }
  }

  if (!isConnected) {
    return (
      <>
        <ConnectWalletButton size="lg" className="w-full" />
        {/* Connected, the button itself says why there is no quote. Below the button, so it does not push it down. */}
        {hasQuoteFailed && amountIn > BigInt(0) && <p className="text-center text-sm font-bold text-muted-foreground">{quoteFailure}</p>}
      </>
    )
  }

  const { label, onClick, isDangerous } = resolveState()
  return (
    <>
      <Button size="lg" variant={isDangerous ? "destructive" : "default"} className="w-full" disabled={!onClick} onClick={onClick}>
        {label}
      </Button>
      {needsTypedConfirmation(quotedRoute?.priceImpact) && (
        <ImpactConfirmDialog
          isOpen={isConfirmingImpact}
          priceImpact={quotedRoute.priceImpact}
          onClose={() => setIsConfirmingImpact(false)}
          onConfirm={actions.swap}
        />
      )}
    </>
  )
}
