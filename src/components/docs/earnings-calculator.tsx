"use client"

import { useState } from "react"

import { Card } from "@/components/ui/card"
import { Slider } from "@/components/ui/slider"
import type { TierId } from "@/config/protocol"
import { bpsOf, tierForTeamVolume } from "@/lib/fees"
import { formatAmount, formatBnb, formatBps } from "@/lib/format"
import type { FeeSettings } from "@/lib/protocol-settings"

const LEVEL1_VOLUME = { max: 2_000, step: 10, initial: 300 }
const LEVEL2_VOLUME = { max: 5_000, step: 50, initial: 500 }
const EARNED_DECIMALS = 3

interface EarningsCalculatorProps {
  copy: { level1Volume: string; level2Volume: string; youEarn: string; tier: string; fromLevel1: string; fromLevel2: string; note: string }
  tierNames: Record<TierId, string>
  settings: FeeSettings
}

function VolumeSlider({ label, volume, range, onChange }: { label: string; volume: number; range: typeof LEVEL1_VOLUME; onChange: (volume: number) => void }) {
  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between gap-4">
        <span className="font-bold text-muted-foreground">{label}</span>
        <span className="text-xl font-black tabular-nums">{formatAmount(volume, 0)}</span>
      </div>
      <Slider value={[volume]} min={0} max={range.max} step={range.step} aria-label={label} onValueChange={(value) => onChange(Array.isArray(value) ? value[0] : value)} />
    </div>
  )
}

export function EarningsCalculator({ copy, tierNames, settings }: EarningsCalculatorProps) {
  const [level1Volume, setLevel1Volume] = useState(LEVEL1_VOLUME.initial)
  const [level2Volume, setLevel2Volume] = useState(LEVEL2_VOLUME.initial)
  const tier = tierForTeamVolume(level1Volume, settings.tiers)
  const fromLevel1 = bpsOf(bpsOf(level1Volume, settings.feeBps), tier.level1ShareBps)
  const fromLevel2 = bpsOf(bpsOf(level2Volume, settings.feeBps), settings.level2ShareBps)
  const rows = [
    { label: copy.tier, value: `${tierNames[tier.id]} · ${formatBps(tier.level1ShareBps)}` },
    { label: copy.fromLevel1, value: formatBnb(fromLevel1, EARNED_DECIMALS) },
    { label: copy.fromLevel2, value: formatBnb(fromLevel2, EARNED_DECIMALS) },
  ]

  return (
    <Card className="grid gap-6 px-6 md:grid-cols-2 md:items-center">
      <div className="space-y-8">
        <VolumeSlider label={copy.level1Volume} volume={level1Volume} range={LEVEL1_VOLUME} onChange={setLevel1Volume} />
        <VolumeSlider label={copy.level2Volume} volume={level2Volume} range={LEVEL2_VOLUME} onChange={setLevel2Volume} />
        <p className="text-sm font-semibold text-muted-foreground">{copy.note}</p>
      </div>
      <div className="space-y-4 rounded-2xl border-2 border-primary/30 bg-accent p-6">
        <div>
          <p className="text-xs font-extrabold tracking-[0.053em] text-accent-foreground/80 uppercase">{copy.youEarn}</p>
          <p className="text-4xl font-black tracking-tight text-accent-foreground tabular-nums sm:text-5xl">{formatBnb(fromLevel1 + fromLevel2, EARNED_DECIMALS)}</p>
        </div>
        <ul className="space-y-2 border-t-2 border-primary/20 pt-4">
          {rows.map((row) => (
            <li key={row.label} className="flex justify-between gap-4 font-bold">
              <span className="text-accent-foreground/80">{row.label}</span>
              <span className="text-accent-foreground tabular-nums">{row.value}</span>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  )
}
