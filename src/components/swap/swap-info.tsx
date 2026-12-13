"use client"

import type { ReactNode } from "react"
import { formatUnits } from "viem"

import { RouteChoice } from "@/components/swap/route-choice"
import { Skeleton } from "@/components/ui/skeleton"
import { isNativeToken, type Token } from "@/config/tokens"
import { useT } from "@/i18n/i18n-provider"
import { AGGREGATORS, type AggregatorId } from "@/lib/aggregators"
import { formatBps, formatDisplayAmount, formatLoss, formatTokenAmount } from "@/lib/format"
import { isHighPriceImpact } from "@/lib/price-impact"
import type { QuotedRoute, SwapRoutes } from "@/lib/swap-api"
import type { TokenSafety } from "@/lib/token-safety"
import { cn } from "@/lib/utils"

export function InfoRow({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div className={cn("flex min-h-5 items-center justify-between gap-4", className)}>
      <span className="font-semibold text-muted-foreground">{label}</span>
      <span className="text-right font-bold tabular-nums">{children}</span>
    </div>
  )
}

interface SwapInfoProps {
  swapRoutes?: SwapRoutes
  // The route the numbers below describe: the trader's pick, or the best price.
  quotedRoute?: QuotedRoute
  // Undefined while the best price is picked automatically.
  preferredAggregator?: AggregatorId
  fromToken: Token
  toToken: Token
  // Honeypot check of the token being bought; undefined for BNB and while it is running.
  safety?: TokenSafety
  hasAmount: boolean
  isQuoting: boolean
  onChooseAggregator: (aggregator: AggregatorId | undefined) => void
}

function exchangeRate({ quote, expectedAmountOut }: QuotedRoute, fromToken: Token, toToken: Token) {
  const amountIn = Number(formatUnits(quote.amountIn, fromToken.decimals))
  const amountOut = Number(formatUnits(expectedAmountOut, toToken.decimals))
  return amountOut / amountIn
}

// Every row is in place as soon as an amount is typed, with a placeholder until its value arrives. The quote and the
// honeypot check land a second or more later; rows appearing then would push the swap button away from the finger.
export function SwapInfo({ swapRoutes, quotedRoute, preferredAggregator, fromToken, toToken, safety, hasAmount, isQuoting, onChooseAggregator }: SwapInfoProps) {
  const { swap, common } = useT()
  const { info: t, route: routeText, safety: safetyText } = swap
  // The tax sits in the honeypot row, not a row of its own, so a taxed token cannot add a row after the check lands.
  const tokenTaxBps = safety?.verdict === "clear" ? Math.max(safety.buyTaxBps, safety.sellTaxBps) : 0
  const loading = <Skeleton className="h-4 w-24 rounded-md" />
  const noQuoteValue = isQuoting ? loading : common.notAvailable
  return (
    <div className="space-y-2.5 rounded-2xl border-2 border-dashed p-4 text-sm">
      {hasAmount && (
        <>
          <InfoRow label={t.rate}>
            {quotedRoute ? `1 ${fromToken.symbol} ≈ ${formatDisplayAmount(exchangeRate(quotedRoute, fromToken, toToken))} ${toToken.symbol}` : noQuoteValue}
          </InfoRow>
          <InfoRow label={t.priceImpact}>
            {!quotedRoute ? (
              noQuoteValue
            ) : quotedRoute.priceImpact ? (
              <span className={isHighPriceImpact(quotedRoute.priceImpact) ? "text-destructive" : undefined}>
                {formatLoss(quotedRoute.priceImpact.lossBps)}
              </span>
            ) : (
              common.notAvailable
            )}
          </InfoRow>
          <InfoRow label={t.minReceived}>
            {quotedRoute ? `${formatTokenAmount(quotedRoute.quote.minAmountOut, toToken.decimals)} ${toToken.symbol}` : noQuoteValue}
          </InfoRow>
        </>
      )}
      {hasAmount && !isNativeToken(toToken) && (
        <InfoRow label={safetyText.label}>
          {!safety ? (
            loading
          ) : (
            <span className={cn("whitespace-nowrap", safety.verdict === "honeypot" && "text-destructive", safety.verdict === "unknown" && "text-muted-foreground")}>
              {safetyText[safety.verdict]}
              {tokenTaxBps > 0 && ` · ${safetyText.taxNote(formatBps(tokenTaxBps))}`}
            </span>
          )}
        </InfoRow>
      )}
      {/* As tall as the route picker that replaces the plain text once a quote is in. */}
      <InfoRow label={routeText.label} className="min-h-8">
        {swapRoutes && quotedRoute ? (
          <RouteChoice
            swapRoutes={swapRoutes}
            selected={quotedRoute}
            preferredAggregator={preferredAggregator}
            toToken={toToken}
            onChoose={onChooseAggregator}
          />
        ) : preferredAggregator ? (
          AGGREGATORS[preferredAggregator].name
        ) : (
          routeText.auto
        )}
      </InfoRow>
    </div>
  )
}
