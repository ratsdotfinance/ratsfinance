import { BPS_DENOMINATOR, type Tier } from "@/config/protocol"

export interface FeeSplit {
  fee: number
  level1: number
  level2: number
  treasury: number
}

interface FeeSplitInput {
  tradeBnb: number
  feeBps: number
  level1ShareBps: number
  level2ShareBps: number
  hasLevel1Inviter: boolean
  hasLevel2Inviter: boolean
}

const PERCENT = 100
const BPS_PER_PERCENT = BPS_DENOMINATOR / PERCENT

export function percentToBps(percent: number) {
  return Math.round(percent * BPS_PER_PERCENT)
}

export function bpsToPercent(bps: number) {
  return bps / BPS_PER_PERCENT
}

export function percentOf(part: number, whole: number) {
  return (part / whole) * PERCENT
}

export function bpsOf(amount: number, bps: number) {
  return (amount * bps) / BPS_DENOMINATOR
}

export function splitTradeFee(input: FeeSplitInput): FeeSplit {
  const fee = bpsOf(input.tradeBnb, input.feeBps)
  const level1 = input.hasLevel1Inviter ? bpsOf(fee, input.level1ShareBps) : 0
  const level2 = input.hasLevel2Inviter ? bpsOf(fee, input.level2ShareBps) : 0
  return { fee, level1, level2, treasury: fee - level1 - level2 }
}

export function tierForTeamVolume(teamVolumeBnb: number, tiers: readonly Tier[]) {
  return tiers.findLast((tier) => teamVolumeBnb >= tier.minTeamVolumeBnb) ?? tiers[0]
}

export function tierAfter(tier: Tier, tiers: readonly Tier[]): Tier | undefined {
  return tiers[tiers.findIndex((candidate) => candidate.id === tier.id) + 1]
}
