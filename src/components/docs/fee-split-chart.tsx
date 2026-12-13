import { percentOf } from "@/lib/fees"
import type { FeeSplit } from "@/lib/fees"
import { formatBnb } from "@/lib/format"
import { cn } from "@/lib/utils"

// A share is printed on its block only when the block is wide enough to hold it on a phone.
const MIN_LABELLED_PERCENT = 20

interface FeeSplitChartProps {
  split: FeeSplit
  labels: { total: string; level1: string; level2: string; treasury: string }
}

// One fee split into who receives it: a tall segmented bar with each share printed on its block, and a legend that
// gives every part's name, amount and share, so no part is identified by colour alone.
export function FeeSplitChart({ split, labels }: FeeSplitChartProps) {
  const segments = [
    { label: labels.level1, value: split.level1, swatch: "bg-viz-1" },
    { label: labels.level2, value: split.level2, swatch: "bg-viz-2" },
    { label: labels.treasury, value: split.treasury, swatch: "bg-viz-3" },
  ].map((segment) => ({ ...segment, percent: Math.round(percentOf(segment.value, split.fee)) }))

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-extrabold tracking-[0.053em] text-muted-foreground uppercase">{labels.total}</p>
        <p className="text-3xl font-black tracking-tight">{formatBnb(split.fee)}</p>
      </div>
      <div className="flex h-14 gap-0.5 overflow-hidden rounded-xl" role="img" aria-label={segments.map((segment) => `${segment.label} ${segment.percent}%`).join(", ")}>
        {segments.map((segment) => (
          <div
            key={segment.label}
            title={`${segment.label}: ${formatBnb(segment.value)} (${segment.percent}%)`}
            style={{ width: `${segment.percent}%` }}
            className={cn("flex items-center justify-center text-base font-black text-white dark:text-background", segment.swatch)}
          >
            {segment.percent >= MIN_LABELLED_PERCENT && `${segment.percent}%`}
          </div>
        ))}
      </div>
      <ul className="space-y-3">
        {segments.map((segment) => (
          <li key={segment.label} className="flex items-center gap-3 font-bold">
            <span className={cn("size-3 shrink-0 rounded-sm", segment.swatch)} />
            <span className="flex-1 text-muted-foreground">{segment.label}</span>
            <span className="tabular-nums">{formatBnb(segment.value)}</span>
            <span className="w-12 text-right text-muted-foreground tabular-nums">{segment.percent}%</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
