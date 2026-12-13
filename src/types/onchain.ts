// Shapes of the data the site reads from the Rats contracts and the database.
import type { Address } from "viem"

import type { TierId } from "@/config/protocol"

export interface Invitee {
  address: Address
  code?: string
  joinedAt: string
  volumeBnb: number
  yourEarningsBnb: number
}

export interface DailyVolume {
  date: string
  volumeBnb: number
}

export interface TopInviter {
  address: Address
  code?: string
  tier: TierId
  teamVolumeBnb: number
  earnedBnb: number
  isKol?: boolean
}

export interface RecentTrade {
  id: string
  trader: Address
  fromSymbol: string
  toSymbol: string
  sizeBnb: number
  feeBnb: number
  minutesAgo: number
}

export interface FeeTotals {
  feesBnb: number
  paidToLevel1Bnb: number
  paidToLevel2Bnb: number
  givenBackBnb: number
}

export interface SiteStats {
  volumeBnb: number
  tradeCount: number
  fees: FeeTotals
  dailyVolume: DailyVolume[]
  topInviters: TopInviter[]
  recentTrades: RecentTrade[]
}

export interface Profile {
  address: Address
  code?: string
  invitedBy?: { address: Address; code?: string; at: string }
  trading: { tradeCount: number; volumeBnb: number; feesPaidBnb: number; firstTradeAt?: string }
  inviting: {
    level1Count: number
    level2Count: number
    teamVolumeBnb: number
    level1EarnedBnb: number
    level2EarnedBnb: number
    tier: TierId
    kolShareBps?: number
  }
  recentTrades: RecentTrade[]
}
