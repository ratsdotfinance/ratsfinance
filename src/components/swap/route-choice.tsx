"use client"

import { ArrowDown01Icon, FlashIcon } from "@hugeicons/core-free-icons"
import Image from "next/image"
import { useState, type ReactNode } from "react"

import { Icon } from "@/components/icon"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import type { Token } from "@/config/tokens"
import { useT } from "@/i18n/i18n-provider"
import { AGGREGATORS, type AggregatorId } from "@/lib/aggregators"
import { formatLoss, formatTokenAmount } from "@/lib/format"
import type { QuotedRoute, SwapRoutes } from "@/lib/swap-api"
import { cn } from "@/lib/utils"

const BPS = BigInt(10_000)
const LOGO_PIXELS = 40

interface RouteChoiceProps {
  swapRoutes: SwapRoutes
  // The route in use: the trader's pick, or the best price.
  selected: QuotedRoute
  // Undefined while the best price is picked automatically.
  preferredAggregator?: AggregatorId
  toToken: Token
  onChoose: (aggregator: AggregatorId | undefined) => void
}

interface RouteOptionProps {
  logo: ReactNode
  title: string
  subtitle?: string
  tag?: ReactNode
  isSelected?: boolean
  onPick?: () => void
}

// How much less a route pays than the best one, in bps of the best output.
function shortfallBps(route: QuotedRoute, best: QuotedRoute) {
  if (best.expectedAmountOut === BigInt(0)) return 0
  return Number(((best.expectedAmountOut - route.expectedAmountOut) * BPS) / best.expectedAmountOut)
}

function AggregatorLogo({ aggregator, className }: { aggregator: AggregatorId; className?: string }) {
  return <Image src={AGGREGATORS[aggregator].logo} alt="" width={LOGO_PIXELS} height={LOGO_PIXELS} className={cn("shrink-0", className)} />
}

function PriceTag({ route, best, bestLabel }: { route: QuotedRoute; best: QuotedRoute; bestLabel: string }) {
  if (route === best) return <Badge>{bestLabel}</Badge>
  return <Badge variant="outline">{formatLoss(shortfallBps(route, best))}</Badge>
}

function RouteOption({ logo, title, subtitle, tag, isSelected = false, onPick }: RouteOptionProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={isSelected}
      disabled={!onPick}
      onClick={onPick}
      className={cn(
        "flex w-full items-center gap-3 rounded-2xl border-2 border-transparent px-3 py-2.5 text-left transition-colors select-none enabled:hover:bg-muted enabled:active:bg-muted disabled:opacity-50",
        isSelected && "border-primary/40 bg-accent enabled:hover:bg-accent"
      )}
    >
      {logo}
      <span className="min-w-0 flex-1">
        <span className="flex items-center justify-between gap-2">
          <span className="font-extrabold">{title}</span>
          {tag}
        </span>
        {subtitle && <span className="block truncate text-sm font-semibold text-muted-foreground">{subtitle}</span>}
      </span>
    </button>
  )
}

// Shows the aggregator in use on the right of the Route row; tapping it opens the list to pick another.
export function RouteChoice({ swapRoutes, selected, preferredAggregator, toToken, onChoose }: RouteChoiceProps) {
  const t = useT().swap.route
  const [isOpen, setIsOpen] = useState(false)
  const [best] = swapRoutes.routes

  function choose(aggregator: AggregatorId | undefined) {
    onChoose(aggregator)
    setIsOpen(false)
  }

  function received(route: QuotedRoute) {
    return t.youReceive(`${formatTokenAmount(route.expectedAmountOut, toToken.decimals)} ${toToken.symbol}`)
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger
        render={
          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-full border-2 bg-card py-0.5 pr-1.5 pl-1 font-extrabold transition-colors hover:bg-muted"
          />
        }
      >
        <AggregatorLogo aggregator={selected.aggregator} className="size-5 rounded-md" />
        {AGGREGATORS[selected.aggregator].name}
        <Icon icon={ArrowDown01Icon} className="text-muted-foreground" />
      </DialogTrigger>
      <DialogContent className="gap-4">
        <DialogHeader>
          <DialogTitle>{t.title}</DialogTitle>
        </DialogHeader>
        <div role="radiogroup" aria-label={t.title} className="-mx-2 min-w-0 space-y-1 px-2">
          <RouteOption
            logo={
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <Icon icon={FlashIcon} className="size-5" />
              </span>
            }
            title={t.auto}
            isSelected={preferredAggregator === undefined}
            onPick={() => choose(undefined)}
          />
          {swapRoutes.routes.map((route) => (
            <RouteOption
              key={route.aggregator}
              logo={<AggregatorLogo aggregator={route.aggregator} className="size-10 rounded-xl" />}
              title={AGGREGATORS[route.aggregator].name}
              subtitle={received(route)}
              tag={<PriceTag route={route} best={best} bestLabel={t.best} />}
              isSelected={preferredAggregator === route.aggregator}
              onPick={() => choose(route.aggregator)}
            />
          ))}
          {swapRoutes.unavailable.map((aggregator) => (
            <RouteOption
              key={aggregator}
              logo={<AggregatorLogo aggregator={aggregator} className="size-10 rounded-xl" />}
              title={AGGREGATORS[aggregator].name}
              subtitle={t.noRoute}
            />
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}
