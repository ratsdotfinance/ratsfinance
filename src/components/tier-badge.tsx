"use client"

import { Award01Icon, Crown02Icon, Diamond02Icon, Medal01Icon } from "@hugeicons/core-free-icons"

import { Icon, type IconSvgElement } from "@/components/icon"
import { Badge } from "@/components/ui/badge"
import type { TierId } from "@/config/protocol"
import { useT } from "@/i18n/i18n-provider"
import { cn } from "@/lib/utils"

const TIER_STYLES: Record<TierId, { icon: IconSvgElement; className: string }> = {
  bronze: { icon: Medal01Icon, className: "border-chart-3/40 bg-chart-3/15 text-[oklch(0.55_0.14_55)] dark:text-chart-3" },
  silver: { icon: Award01Icon, className: "border-faded-gray/50 bg-muted text-pencil-gray" },
  gold: { icon: Crown02Icon, className: "border-gold/50 bg-gold/20 text-[oklch(0.55_0.12_80)] dark:text-gold" },
  diamond: { icon: Diamond02Icon, className: "border-chart-2/40 bg-chart-2/10 text-chart-2" },
}

export function TierIcon({ tier, className }: { tier: TierId; className?: string }) {
  return <Icon icon={TIER_STYLES[tier].icon} className={className} />
}

export function TierBadge({ tier, className }: { tier: TierId; className?: string }) {
  const tierName = useT().tiers[tier]
  return (
    <Badge variant="outline" className={cn(TIER_STYLES[tier].className, className)}>
      <TierIcon tier={tier} />
      {tierName}
    </Badge>
  )
}
