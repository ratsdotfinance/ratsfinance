import { formatEther, parseEther } from "viem"

import { CONTRACTS } from "@/config/contracts"
import { DEFAULT_FEE_BPS, DEFAULT_LEVEL2_SHARE_BPS, DEFAULT_TIERS, TIER_IDS, type Tier } from "@/config/protocol"
import { ratsReferralAbi, ratsRouterAbi } from "@/lib/rats-router"

// The fee settings as the contracts hold them now.
export interface FeeSettings {
  feeBps: number
  level2ShareBps: number
  tiers: readonly Tier[]
}

// Only for the moment before the contracts answer, or when they cannot be read.
export const STARTING_FEE_SETTINGS: FeeSettings = { feeBps: DEFAULT_FEE_BPS, level2ShareBps: DEFAULT_LEVEL2_SHARE_BPS, tiers: DEFAULT_TIERS }

export const FEE_SETTINGS_CONTRACTS = [
  { address: CONTRACTS.router, abi: ratsRouterAbi, functionName: "feeBps" },
  { address: CONTRACTS.referral, abi: ratsReferralAbi, functionName: "level2ShareBps" },
  { address: CONTRACTS.referral, abi: ratsReferralAbi, functionName: "tiers" },
] as const

interface ContractTier {
  minTeamVolume: bigint
  level1ShareBps: number
}

export function tiersFromContract(tiers: readonly ContractTier[]): Tier[] {
  return tiers.map((tier, index) => ({ id: TIER_IDS[index], minTeamVolumeBnb: Number(formatEther(tier.minTeamVolume)), level1ShareBps: tier.level1ShareBps }))
}

export function tiersToContract(tiers: readonly Tier[]): ContractTier[] {
  return tiers.map((tier) => ({ minTeamVolume: parseEther(String(tier.minTeamVolumeBnb)), level1ShareBps: tier.level1ShareBps }))
}

export function feeSettingsFromContract([feeBps, level2ShareBps, tiers]: readonly [number, number, readonly ContractTier[]]): FeeSettings {
  return { feeBps, level2ShareBps, tiers: tiersFromContract(tiers) }
}
