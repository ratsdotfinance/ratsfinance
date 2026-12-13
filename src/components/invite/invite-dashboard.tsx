"use client"

import { Coins01Icon, GiftIcon, MoneyReceive02Icon, UserMultiple02Icon } from "@hugeicons/core-free-icons"
import { Suspense } from "react"
import { formatEther, type Address } from "viem"
import { useAccount } from "wagmi"

import { Icon } from "@/components/icon"
import { GiveBackCard } from "@/components/invite/give-back-card"
import { HowItWorksCard } from "@/components/invite/how-it-works-card"
import { InviteCodeCard } from "@/components/invite/invite-code"
import { InviteLinkCard } from "@/components/invite/invite-link-card"
import { InviteesTable } from "@/components/invite/invitees-table"
import { TierProgressCard } from "@/components/invite/tier-progress-card"
import { ConnectWalletButton } from "@/components/layout/connect-wallet-button"
import { StatTile } from "@/components/stat-tile"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { CONTRACTS } from "@/config/contracts"
import { useT } from "@/i18n/i18n-provider"
import { formatBnb } from "@/lib/format"
import { ratsReferralAbi } from "@/lib/rats-router"
import { useContractAction } from "@/lib/use-contract-action"
import { useInviterStats, useTeam } from "@/lib/use-inviter-stats"
import { useFeeSettings } from "@/lib/use-protocol-settings"

const EARNED_DECIMALS = 4

function ConnectPrompt() {
  const t = useT().invite
  return (
    <Card className="items-center gap-4 px-6 py-10 text-center">
      <span className="flex size-16 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
        <Icon icon={UserMultiple02Icon} className="size-8" />
      </span>
      <p className="text-xl font-black">{t.connectTitle}</p>
      <ConnectWalletButton size="default" />
    </Card>
  )
}

// As tall as the number it stands in for, so nothing moves when the contracts answer.
const LOADING_VALUE = <Skeleton className="h-8 w-28" />

function EarningsTiles({ stats }: { stats: ReturnType<typeof useInviterStats> }) {
  const t = useT().invite
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <StatTile label={t.level1Earnings} icon={MoneyReceive02Icon} tone="pink" value={stats ? formatBnb(stats.level1EarnedBnb, EARNED_DECIMALS) : LOADING_VALUE} />
      <StatTile label={t.level2Earnings} icon={Coins01Icon} tone="blue" value={stats ? formatBnb(stats.level2EarnedBnb, EARNED_DECIMALS) : LOADING_VALUE} />
      <StatTile label={t.teamVolume} icon={UserMultiple02Icon} tone="gold" value={stats ? formatBnb(stats.teamVolumeBnb, 2) : LOADING_VALUE} />
    </div>
  )
}

// Give Back from the wallet's own trades, and rewards that could not be sent to it, wait here until claimed.
function ClaimCard({ amount }: { amount: bigint }) {
  const t = useT().invite.rewards
  const { run, write, isBusy } = useContractAction()
  return (
    <Card className="flex-row flex-wrap items-center gap-4 px-6">
      <span className="flex size-12 items-center justify-center rounded-xl bg-accent text-accent-foreground">
        <Icon icon={GiftIcon} className="size-6" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-xs font-extrabold tracking-[0.053em] text-muted-foreground uppercase">{t.title}</div>
        <div className="text-2xl font-black tabular-nums">{formatBnb(Number(formatEther(amount)), EARNED_DECIMALS)}</div>
      </div>
      <Button
        disabled={isBusy}
        onClick={() => void run("claim", () => write({ address: CONTRACTS.referral, abi: ratsReferralAbi, functionName: "claim" }), t.claimed)}
      >
        {isBusy ? t.claiming : t.claim}
      </Button>
    </Card>
  )
}

function ConnectedDashboard({ address }: { address: Address }) {
  const settings = useFeeSettings()
  const stats = useInviterStats(address)
  const team = useTeam(address)
  const tier = stats ? settings.tiers[stats.tierIndex] : undefined
  const level1ShareBps = stats && tier ? (stats.kolShareBps ?? tier.level1ShareBps) : undefined

  return (
    <div className="space-y-6">
      <EarningsTiles stats={stats} />
      {stats && stats.claimable > BigInt(0) && <ClaimCard amount={stats.claimable} />}
      <div className="grid gap-6 *:min-w-0 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <InviteLinkCard address={address} />
          {stats && level1ShareBps !== undefined ? (
            <GiveBackCard key={stats.giveBackBps} savedBps={stats.giveBackBps} level1ShareBps={level1ShareBps} />
          ) : (
            <Skeleton className="h-20 w-full rounded-3xl" />
          )}
          <InviteesTable team={team} />
        </div>
        <div className="space-y-6">
          {stats ? (
            <TierProgressCard tiers={settings.tiers} tierIndex={stats.tierIndex} teamVolumeBnb={stats.teamVolumeBnb} kolShareBps={stats.kolShareBps} />
          ) : (
            <Skeleton className="h-72 w-full rounded-3xl" />
          )}
          <HowItWorksCard settings={settings} currentTierId={tier?.id} />
        </div>
      </div>
    </div>
  )
}

export function InviteDashboard() {
  const { address } = useAccount()
  const settings = useFeeSettings()

  return (
    <div className="space-y-6">
      <Suspense fallback={<Skeleton className="h-44 w-full rounded-3xl" />}>
        <InviteCodeCard />
      </Suspense>
      {address ? (
        <ConnectedDashboard address={address} />
      ) : (
        <div className="grid gap-6 *:min-w-0 lg:grid-cols-[1fr_1.1fr]">
          <ConnectPrompt />
          <HowItWorksCard settings={settings} />
        </div>
      )}
    </div>
  )
}
