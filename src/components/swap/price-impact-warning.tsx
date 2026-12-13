"use client"

import { Alert02Icon } from "@hugeicons/core-free-icons"

import { Icon } from "@/components/icon"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { useT } from "@/i18n/i18n-provider"
import { formatBps, formatLoss, formatUsd } from "@/lib/format"
import { isHighPriceImpact, type PriceImpact } from "@/lib/price-impact"

export function PriceImpactWarning({ priceImpact }: { priceImpact?: PriceImpact }) {
  const t = useT().swap.impactWarning
  if (!isHighPriceImpact(priceImpact)) return null

  const { lossBps, lossUsd } = priceImpact
  return (
    <Alert variant="destructive" className="border-destructive/60">
      <Icon icon={Alert02Icon} />
      <AlertTitle>{t.title(formatLoss(lossBps))}</AlertTitle>
      <AlertDescription>
        <span className="block font-bold">{lossUsd === undefined ? t.lossShare(formatBps(lossBps)) : t.lossUsd(formatUsd(lossUsd))}</span>
      </AlertDescription>
    </Alert>
  )
}
