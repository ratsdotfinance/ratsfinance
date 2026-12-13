"use client"

import { EmptyState } from "@/components/empty-state"
import { ProfileLink } from "@/components/profile-link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useLocale, useT } from "@/i18n/i18n-provider"
import { formatBnb, formatDate } from "@/lib/format"
import type { Team } from "@/lib/use-inviter-stats"
import type { Invitee } from "@/types/onchain"

const INVITEE_LEVELS = ["level1", "level2"] as const
const VOLUME_DECIMALS = 4

function InviteeRows({ invitees }: { invitees?: readonly Invitee[] }) {
  const t = useT().invite.team
  const locale = useLocale()
  if (invitees === undefined) return <Skeleton className="h-32 w-full rounded-2xl" />
  if (invitees.length === 0) {
    return <EmptyState message={t.empty} />
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t.wallet}</TableHead>
          <TableHead className="hidden sm:table-cell">{t.joined}</TableHead>
          <TableHead className="hidden text-right sm:table-cell">{t.volume}</TableHead>
          <TableHead className="text-right">{t.earned}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {invitees.map((invitee) => (
          <TableRow key={invitee.address}>
            <TableCell>
              <ProfileLink address={invitee.address} code={invitee.code} />
            </TableCell>
            <TableCell className="hidden text-muted-foreground sm:table-cell">{formatDate(invitee.joinedAt, locale)}</TableCell>
            <TableCell className="hidden text-right tabular-nums sm:table-cell">{formatBnb(invitee.volumeBnb, VOLUME_DECIMALS)}</TableCell>
            <TableCell className="text-right text-earn tabular-nums">+{formatBnb(invitee.yourEarningsBnb)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

// `team` is undefined while it loads.
export function InviteesTable({ team }: { team?: Team }) {
  const t = useT().invite.team

  return (
    <Card>
      <Tabs defaultValue="level1">
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle className="text-xl">{t.title}</CardTitle>
          <TabsList>
            {INVITEE_LEVELS.map((level) => (
              <TabsTrigger key={level} value={level} className="px-4">
                {t[level]} · {team ? team[level].length : "…"}
              </TabsTrigger>
            ))}
          </TabsList>
        </CardHeader>
        <CardContent className="pt-4">
          {INVITEE_LEVELS.map((level) => (
            <TabsContent key={level} value={level}>
              <InviteeRows invitees={team?.[level]} />
            </TabsContent>
          ))}
        </CardContent>
      </Tabs>
    </Card>
  )
}
