export const BPS_DENOMINATOR = 10_000

export const DEFAULT_FEE_BPS = 80
export const MAX_FEE_BPS = 100

export const DEFAULT_LEVEL2_SHARE_BPS = 1_000
export const MAX_LEVEL2_SHARE_BPS = 1_500

// Level 1 + Level 2 can never exceed the whole fee.
export const MAX_KOL_SHARE_BPS = BPS_DENOMINATOR - MAX_LEVEL2_SHARE_BPS

export const MAX_GIVE_BACK_BPS = 10_000

export const TIER_IDS = ["bronze", "silver", "gold", "diamond"] as const
export type TierId = (typeof TIER_IDS)[number]

export interface Tier {
  id: TierId
  minTeamVolumeBnb: number
  level1ShareBps: number
}

export const DEFAULT_TIERS: readonly Tier[] = [
  { id: "bronze", minTeamVolumeBnb: 0, level1ShareBps: 3_000 },
  { id: "silver", minTeamVolumeBnb: 50, level1ShareBps: 3_500 },
  { id: "gold", minTeamVolumeBnb: 250, level1ShareBps: 4_000 },
  { id: "diamond", minTeamVolumeBnb: 1_000, level1ShareBps: 5_000 },
]

export const REFERRAL_QUERY_PARAM = "ref"

// 1% matches Relay's own automatic setting; 0.5% made volatile tokens fail on normal price moves.
export const DEFAULT_SLIPPAGE_BPS = 100
export const SLIPPAGE_PRESETS_BPS = [50, 100, 300] as const
export const MAX_SLIPPAGE_BPS = 5_000

// A swap that loses more than this share of its value to price impact gets a red warning before it is sent.
export const HIGH_PRICE_IMPACT_BPS = 1_000
// Above this the trader also has to type a word before the swap is sent.
export const CONFIRM_PRICE_IMPACT_BPS = 3_000
