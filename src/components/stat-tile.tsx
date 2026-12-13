import type { ReactNode } from "react"

import { Icon, type IconSvgElement } from "@/components/icon"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"

const TONE_CLASSES = {
  green: "bg-accent text-accent-foreground",
  blue: "bg-chart-2/12 text-chart-2",
  gold: "bg-gold/20 text-[oklch(0.55_0.12_80)] dark:text-gold",
  purple: "bg-chart-4/15 text-chart-4",
  pink: "bg-pink/12 text-pink",
} as const

interface StatTileProps {
  label: string
  value: ReactNode
  hint?: ReactNode
  icon: IconSvgElement
  tone?: keyof typeof TONE_CLASSES
}

export function StatTile({ label, value, hint, icon, tone = "green" }: StatTileProps) {
  return (
    <Card size="sm" className="gap-3 px-4">
      <div className="flex items-center gap-3">
        <span className={cn("flex size-10 items-center justify-center rounded-xl", TONE_CLASSES[tone])}>
          <Icon icon={icon} className="size-5" />
        </span>
        <span className="text-xs font-extrabold tracking-[0.053em] text-muted-foreground uppercase">{label}</span>
      </div>
      <div className="text-2xl font-black tracking-tight tabular-nums">{value}</div>
      {hint && <div className="text-sm font-semibold text-muted-foreground">{hint}</div>}
    </Card>
  )
}
