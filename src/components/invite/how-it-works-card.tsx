"use client"

import { TierBadge } from "@/components/tier-badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { TierId } from "@/config/protocol"
import { useT } from "@/i18n/i18n-provider"
import { splitTradeFee } from "@/lib/fees"
import { formatAmount, formatBps } from "@/lib/format"
import type { FeeSettings } from "@/lib/protocol-settings"
import { cn } from "@/lib/utils"

const EXAMPLE_TRADE_BNB = 1

function ExampleSplit({ settings }: { settings: FeeSettings }) {
  const t = useT()
  const copy = t.invite.howItWorks
  const exampleTier = settings.tiers[0]
  const split = splitTradeFee({
    tradeBnb: EXAMPLE_TRADE_BNB,
    feeBps: settings.feeBps,
    level1ShareBps: exampleTier.level1ShareBps,
    level2ShareBps: settings.level2ShareBps,
    hasLevel1Inviter: true,
    hasLevel2Inviter: true,
  })
  const rows = [
    { label: copy.exampleFee(EXAMPLE_TRADE_BNB), value: split.fee, isTotal: true },
    { label: copy.exampleLevel1(t.tiers[exampleTier.id], formatBps(exampleTier.level1ShareBps)), value: split.level1 },
    { label: copy.exampleLevel2(formatBps(settings.level2ShareBps)), value: split.level2 },
    { label: copy.treasury, value: split.treasury },
  ]

  return (
    <div className="space-y-2 rounded-2xl border-2 border-dashed p-4 text-sm">
      {rows.map((row) => (
        <div key={row.label} className={cn("flex justify-between gap-4 font-semibold text-muted-foreground", row.isTotal && "font-extrabold text-foreground")}>
          <span>{row.label}</span>
          <span className="font-bold tabular-nums">{formatAmount(row.value)} BNB</span>
        </div>
      ))}
    </div>
  )
}

export function HowItWorksCard({ settings, currentTierId }: { settings: FeeSettings; currentTierId?: TierId }) {
  const t = useT().invite.howItWorks
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">{t.title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <ul className="space-y-2 text-sm font-semibold">
          {t.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ul>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t.tier}</TableHead>
              <TableHead className="text-right">{t.teamVolume}</TableHead>
              <TableHead className="text-right">{t.level1Share}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {settings.tiers.map((tier) => (
              <TableRow key={tier.id} className={cn(tier.id === currentTierId && "bg-accent/60")}>
                <TableCell>
                  <TierBadge tier={tier.id} />
                </TableCell>
                <TableCell className="text-right tabular-nums">{formatAmount(tier.minTeamVolumeBnb)}+ BNB</TableCell>
                <TableCell className="text-right tabular-nums">{formatBps(tier.level1ShareBps)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <p className="text-sm font-semibold text-muted-foreground">{t.level2Note(formatBps(settings.level2ShareBps))}</p>
        <ExampleSplit settings={settings} />
      </CardContent>
    </Card>
  )
}
