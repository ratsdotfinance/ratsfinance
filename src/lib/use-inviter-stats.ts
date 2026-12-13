"use client"

import { useQuery } from "@tanstack/react-query"
import { formatEther, type Address } from "viem"
import { useReadContracts } from "wagmi"

import { CONTRACTS } from "@/config/contracts"
import { ratsReferralAbi } from "@/lib/rats-router"
import type { Invitee } from "@/types/onchain"

const TEAM_ENDPOINT = "/api/team"

export interface Team {
  level1: Invitee[]
  level2: Invitee[]
}

// What the contracts hold for one inviter. `stats` is undefined until they answer.
export function useInviterStats(wallet: Address) {
  const referral = { address: CONTRACTS.referral, abi: ratsReferralAbi } as const
  const { data } = useReadContracts({
    allowFailure: false,
    contracts: [
      { ...referral, functionName: "level1EarnedOf", args: [wallet] },
      { ...referral, functionName: "level2EarnedOf", args: [wallet] },
      { ...referral, functionName: "teamVolumeOf", args: [wallet] },
      { ...referral, functionName: "tierIndexOf", args: [wallet] },
      { ...referral, functionName: "kolShareBpsOf", args: [wallet] },
      { ...referral, functionName: "claimableOf", args: [wallet] },
      { ...referral, functionName: "giveBackBpsOf", args: [wallet] },
    ],
  })
  if (!data) return undefined
  const [level1Earned, level2Earned, teamVolume, tierIndex, kolShareBps, claimable, giveBackBps] = data
  return {
    level1EarnedBnb: Number(formatEther(level1Earned)),
    level2EarnedBnb: Number(formatEther(level2Earned)),
    teamVolumeBnb: Number(formatEther(teamVolume)),
    tierIndex,
    kolShareBps: kolShareBps === 0 ? undefined : kolShareBps,
    claimable,
    giveBackBps,
  }
}

async function fetchTeam(wallet: Address): Promise<Team> {
  const response = await fetch(`${TEAM_ENDPOINT}?wallet=${wallet}`)
  if (!response.ok) throw new Error(`Team request failed (${response.status})`)
  return response.json()
}

export function useTeam(wallet: Address) {
  const { data } = useQuery({ queryKey: ["team", wallet], queryFn: () => fetchTeam(wallet) })
  return data
}
