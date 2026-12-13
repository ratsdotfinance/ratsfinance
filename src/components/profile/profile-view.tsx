"use client"

import {
  Analytics01Icon,
  Coins01Icon,
  Copy01Icon,
  Exchange01Icon,
  LinkSquare02Icon,
  MoneyReceive02Icon,
  UserMultiple02Icon,
  UserSearch01Icon,
} from "@hugeicons/core-free-icons"
import { useQuery } from "@tanstack/react-query"
import { toast } from "sonner"
import { isAddressEqual } from "viem"
import { useAccount } from "wagmi"

import { EmptyState } from "@/components/empty-state"
import { Icon } from "@/components/icon"
import { ProfileLink } from "@/components/profile-link"
import { StatTile } from "@/components/stat-tile"
import { TierBadge } from "@/components/tier-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { EXPLORER_ADDRESS_URL } from "@/config/contracts"
import { useLocale, useT } from "@/i18n/i18n-provider"
import { formatBnb, formatDate, shortAddress } from "@/lib/format"
import type { Profile } from "@/types/onchain"

const PROFILE_ENDPOINT = "/api/profile"
const HTTP_NOT_FOUND = 404
const EARNED_DECIMALS = 4

class ProfileNotFoundError extends Error {}

async function fetchProfile(id: string): Promise<Profile> {
  const response = await fetch(`${PROFILE_ENDPOINT}?id=${encodeURIComponent(id)}`)
  if (response.status === HTTP_NOT_FOUND) throw new ProfileNotFoundError(id)
  if (!response.ok) throw new Error(`Profile request failed (${response.status})`)
  return response.json()
}

function ProfileHeader({ profile }: { profile: Profile }) {
  const t = useT().profile
  const locale = useLocale()
  const { address: connected } = useAccount()
  const isYou = connected !== undefined && isAddressEqual(connected, profile.address)

  async function copyAddress() {
    await navigator.clipboard.writeText(profile.address)
    toast.success(t.addressCopied)
  }

  return (
    <Card className="gap-4 px-6">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-3xl font-black tracking-tight">{profile.code ? `@${profile.code}` : shortAddress(profile.address)}</h2>
        {isYou && <Badge className="bg-accent text-accent-foreground">{t.you}</Badge>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="min-w-0 truncate font-mono text-sm text-muted-foreground">{profile.address}</span>
        <Button variant="ghost" size="icon-sm" aria-label={t.copyAddress} onClick={copyAddress}>
          <Icon icon={Copy01Icon} />
        </Button>
        <a
          href={`${EXPLORER_ADDRESS_URL}/${profile.address}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-sm font-bold text-primary"
        >
          {t.explorer}
          <Icon icon={LinkSquare02Icon} className="size-4" />
        </a>
      </div>
      {(profile.invitedBy || profile.trading.firstTradeAt) && (
        <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm font-semibold">
          {profile.invitedBy && (
            <div className="flex gap-2">
              <dt className="text-muted-foreground">{t.invitedBy}</dt>
              <dd>
                <ProfileLink address={profile.invitedBy.address} code={profile.invitedBy.code} />
              </dd>
            </div>
          )}
          {profile.trading.firstTradeAt && (
            <div className="flex gap-2">
              <dt className="text-muted-foreground">{t.firstTrade}</dt>
              <dd>{formatDate(profile.trading.firstTradeAt, locale)}</dd>
            </div>
          )}
        </dl>
      )}
    </Card>
  )
}

function InvitingSection({ inviting }: { inviting: Profile["inviting"] }) {
  const t = useT()
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h3 className="text-xl font-black">{t.profile.inviting}</h3>
        <TierBadge tier={inviting.tier} />
        {inviting.kolShareBps !== undefined && <Badge className="bg-pink text-pink-foreground">{t.invite.tier.kol}</Badge>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label={t.invite.level1Earnings} icon={MoneyReceive02Icon} tone="pink" value={formatBnb(inviting.level1EarnedBnb, EARNED_DECIMALS)} />
        <StatTile label={t.invite.level2Earnings} icon={Coins01Icon} tone="blue" value={formatBnb(inviting.level2EarnedBnb, EARNED_DECIMALS)} />
        <StatTile label={t.invite.teamVolume} icon={Analytics01Icon} tone="gold" value={formatBnb(inviting.teamVolumeBnb, 2)} />
        <StatTile label={t.profile.team} icon={UserMultiple02Icon} tone="purple" value={`${inviting.level1Count} · ${inviting.level2Count}`} />
      </div>
    </section>
  )
}

function TradesCard({ trades }: { trades: Profile["recentTrades"] }) {
  const t = useT()
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">{t.profile.recentTrades}</CardTitle>
      </CardHeader>
      <CardContent>
        {trades.length === 0 ? (
          <EmptyState message={t.profile.noTrades} />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t.stats.pair}</TableHead>
                <TableHead className="text-right">{t.stats.size}</TableHead>
                <TableHead className="hidden text-right sm:table-cell">{t.stats.fee}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {trades.map((trade) => (
                <TableRow key={trade.id}>
                  <TableCell>
                    <div>
                      {trade.fromSymbol} → {trade.toSymbol}
                    </div>
                    <div className="text-xs text-muted-foreground">{t.stats.minutesAgo(trade.minutesAgo)}</div>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{formatBnb(trade.sizeBnb, EARNED_DECIMALS)}</TableCell>
                  <TableCell className="hidden text-right text-muted-foreground tabular-nums sm:table-cell">
                    {formatBnb(trade.feeBnb, EARNED_DECIMALS)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}

function hasInviteActivity({ inviting }: Profile) {
  return inviting.level1Count > 0 || inviting.level1EarnedBnb > 0 || inviting.level2EarnedBnb > 0 || inviting.kolShareBps !== undefined
}

export function ProfileView({ id }: { id: string }) {
  const t = useT()
  const {
    data: profile,
    error,
    isPending,
  } = useQuery({
    queryKey: ["profile", id],
    queryFn: () => fetchProfile(id),
    retry: false,
  })

  if (isPending) return <Skeleton className="h-96 w-full rounded-3xl" />
  if (error instanceof ProfileNotFoundError) return <EmptyState message={t.profile.notFound} icon={UserSearch01Icon} />
  if (!profile) return <EmptyState message={t.common.notAvailable} />

  return (
    <div className="space-y-8">
      <ProfileHeader profile={profile} />
      <section className="space-y-4">
        <h3 className="text-xl font-black">{t.profile.trading}</h3>
        <div className="grid gap-4 sm:grid-cols-3">
          <StatTile label={t.profile.volumeTraded} icon={Analytics01Icon} value={formatBnb(profile.trading.volumeBnb, 2)} />
          <StatTile label={t.profile.trades} icon={Exchange01Icon} tone="blue" value={profile.trading.tradeCount.toLocaleString("en-US")} />
          <StatTile label={t.profile.feesPaid} icon={Coins01Icon} tone="gold" value={formatBnb(profile.trading.feesPaidBnb, EARNED_DECIMALS)} />
        </div>
      </section>
      {hasInviteActivity(profile) && <InvitingSection inviting={profile.inviting} />}
      <TradesCard trades={profile.recentTrades} />
    </div>
  )
}
