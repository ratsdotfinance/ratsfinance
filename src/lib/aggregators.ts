// The swap aggregators the quote server asks for routes. The router contract works with any of them.
export const AGGREGATOR_IDS = ["relay", "okx"] as const
export type AggregatorId = (typeof AGGREGATOR_IDS)[number]

export const AGGREGATORS: Record<AggregatorId, { name: string; logo: string }> = {
  relay: { name: "Relay", logo: "/aggregators/relay.svg" },
  okx: { name: "OKX", logo: "/aggregators/okx.png" },
}
