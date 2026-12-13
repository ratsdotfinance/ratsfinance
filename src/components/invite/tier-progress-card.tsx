"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { TierBadge, TierIcon } from "@/components/tier-badge"
import { useT } from "@/i18n/i18n-provider"
import type { Tier } from "@/config/protocol"
import { percentOf } from "@/lib/fees"
import { formatAmount, formatBps } from "@/lib/format"

const FULL_PROGRESS_PERCENT = 100

interface TierProgressCardProps {
  tiers: readonly Tier[]
  // From the contract, which keeps a tier once reached even if its threshold is raised later.
  tierIndex: number
  teamVolumeBnb: number
  kolShareBps?: number
}

export function TierProgressCard({ tiers, tierIndex, teamVolumeBnb, kolShareBps }: TierProgressCardProps) {
  const t = useT()
  const tier = tiers[tierIndex]
  const nextTier = tiers.at(tierIndex + 1)
  const level1ShareBps = kolShareBps ?? tier.level1ShareBps
  const progressPercent = nextTier
    ? Math.max(0, percentOf(teamVolumeBnb - tier.minTeamVolumeBnb, nextTier.minTeamVolumeBnb - tier.minTeamVolumeBnb))
    : FULL_PROGRESS_PERCENT

  return (
    <Card className="gap-5">
      <CardHeader>
        <CardDescription className="text-xs font-extrabold tracking-[0.053em] uppercase">{t.invite.tier.label}</CardDescription>
        <CardTitle className="flex items-center gap-3 text-3xl">
          <TierIcon tier={tier.id} className="size-8 text-accent-foreground" />
          {t.tiers[tier.id]}
          {kolShareBps !== undefined && <Badge className="bg-pink text-pink-foreground">{t.invite.tier.kol}</Badge>}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="rounded-2xl bg-accent p-4">
          <div className="text-4xl font-black text-accent-foreground tabular-nums">{formatBps(level1ShareBps)}</div>
          <div className="text-sm font-bold text-accent-foreground/80">{t.invite.tier.shareCaption}</div>
        </div>
        {nextTier ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm font-bold">
              <span className="tabular-nums">
                {formatAmount(teamVolumeBnb, 1)} / {formatAmount(nextTier.minTeamVolumeBnb)} BNB
              </span>
              <TierBadge tier={nextTier.id} />
            </div>
            <Progress value={progressPercent} aria-label={t.invite.tier.progressLabel(t.tiers[nextTier.id])} />
            <p className="text-sm font-semibold text-muted-foreground">
              {t.invite.tier.moreVolume(formatAmount(Math.max(0, nextTier.minTeamVolumeBnb - teamVolumeBnb), 1), formatBps(nextTier.level1ShareBps))}
            </p>
          </div>
        ) : (
          <p className="font-bold text-muted-foreground">{t.invite.tier.topTier}</p>
        )}
      </CardContent>
    </Card>
  )
}
