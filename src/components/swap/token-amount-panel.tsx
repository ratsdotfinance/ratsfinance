import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

interface TokenAmountPanelProps {
  label: string
  amount: string
  onAmountChange?: (amount: string) => void
  tokenSelect: ReactNode
  balanceLabel?: string
  onFillPercent?: (percent: number) => void
  fillPercents?: readonly number[]
  maxLabel?: string
  isLoading?: boolean
  footer?: ReactNode
}

const DECIMAL_INPUT_PATTERN = /^\d*\.?\d*$/
const FILL_PERCENTS = [10, 25, 50, 100] as const
const FULL_PERCENT = 100

export function TokenAmountPanel({
  label,
  amount,
  onAmountChange,
  tokenSelect,
  balanceLabel,
  onFillPercent,
  fillPercents = FILL_PERCENTS,
  maxLabel,
  isLoading,
  footer,
}: TokenAmountPanelProps) {
  return (
    <div className="rounded-2xl border-2 bg-muted/60 p-4 focus-within:border-primary">
      {/* The fill buttons share the label's row: next to the balance they squeeze it out on a phone. */}
      <div className="mb-2 flex h-5 items-center justify-between gap-2">
        <span className="text-xs font-extrabold tracking-[0.053em] text-muted-foreground uppercase">{label}</span>
        {balanceLabel && onFillPercent && (
          <div className="flex gap-1">
            {fillPercents.map((percent) => (
              <button
                key={percent}
                type="button"
                onClick={() => onFillPercent(percent)}
                className="h-5 rounded-md border px-1.5 text-xs font-extrabold text-primary uppercase select-none hover:border-primary active:opacity-60"
              >
                {percent === FULL_PERCENT ? maxLabel : `${percent}%`}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="flex items-center gap-3">
        <input
          inputMode="decimal"
          enterKeyHint="done"
          autoComplete="off"
          placeholder="0"
          aria-label={label}
          value={amount}
          readOnly={!onAmountChange}
          onChange={(event) => {
            if (DECIMAL_INPUT_PATTERN.test(event.target.value)) onAmountChange?.(event.target.value)
          }}
          className={cn(
            "w-full min-w-0 bg-transparent text-3xl font-black tracking-tight tabular-nums outline-none placeholder:text-faded-gray",
            isLoading && "animate-pulse text-muted-foreground"
          )}
        />
        {tokenSelect}
      </div>
      {/* Always rendered: the balance arrives after the wallet reconnects and must not push the swap button down. */}
      <div className="mt-2 flex h-5 items-center justify-end text-sm font-semibold text-muted-foreground tabular-nums">{balanceLabel}</div>
      {footer}
    </div>
  )
}
