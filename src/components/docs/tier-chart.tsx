import { formatBps } from "@/lib/format"

const TALLEST_BAR_PX = 168

interface TierColumn {
  name: string
  shareBps: number
  fromVolume: string
}

// The inviter's share at each tier: one measure rising in order, so one colour, bars from a zero baseline, and the
// value printed above each of the four bars.
export function TierChart({ tiers, describe }: { tiers: TierColumn[]; describe: (share: string) => string }) {
  const highestShareBps = Math.max(...tiers.map((tier) => tier.shareBps))

  return (
    <div role="img" aria-label={tiers.map((tier) => `${tier.name}: ${describe(formatBps(tier.shareBps))}, ${tier.fromVolume}`).join("; ")}>
      <div className="grid grid-cols-4 items-end gap-2 border-b-2 sm:gap-4">
        {tiers.map((tier) => (
          <div key={tier.name} className="flex flex-col items-center gap-2" title={`${tier.name}: ${describe(formatBps(tier.shareBps))}`}>
            <span className="text-lg font-black tabular-nums sm:text-xl">{formatBps(tier.shareBps)}</span>
            <div className="w-full max-w-24 rounded-t-[4px] bg-primary" style={{ height: `${(tier.shareBps / highestShareBps) * TALLEST_BAR_PX}px` }} />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-4 gap-2 pt-3 text-center sm:gap-4">
        {tiers.map((tier) => (
          <div key={tier.name}>
            <p className="font-extrabold">{tier.name}</p>
            <p className="text-xs font-semibold text-muted-foreground sm:text-sm">{tier.fromVolume}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
