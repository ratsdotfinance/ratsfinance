"use client"

import { UserGroupIcon } from "@hugeicons/core-free-icons"
import type { Address } from "viem"
import { useReadContract, useReadContracts } from "wagmi"

import { Icon } from "@/components/icon"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { CONTRACTS } from "@/config/contracts"
import { BPS_DENOMINATOR } from "@/config/protocol"
import { useT } from "@/i18n/i18n-provider"
import { formatBps, shortAddress } from "@/lib/format"
import { ratsReferralAbi } from "@/lib/rats-router"
import { decodeShortCode } from "@/lib/referral"

// The inviter's short code if they have one, else their short address.
export function useInviterName(inviter?: Address) {
  const { data: code } = useReadContract({
    address: CONTRACTS.referral,
    abi: ratsReferralAbi,
    functionName: "codeOf",
    args: inviter ? [inviter] : undefined,
    query: { enabled: inviter !== undefined, staleTime: Infinity },
  })
  if (!inviter) return undefined
  return (code && decodeShortCode(code)) ?? shortAddress(inviter)
}

function useGiveBackShareBps(inviter?: Address) {
  const referral = { address: CONTRACTS.referral, abi: ratsReferralAbi } as const
  const { data } = useReadContracts({
    allowFailure: false,
    contracts: inviter
      ? [
          { ...referral, functionName: "level1ShareBpsOf", args: [inviter] },
          { ...referral, functionName: "giveBackBpsOf", args: [inviter] },
        ]
      : [],
    query: { enabled: inviter !== undefined },
  })
  if (!data || data.length === 0) return 0
  const [level1ShareBps, giveBackBps] = data
  return (level1ShareBps * giveBackBps) / BPS_DENOMINATOR
}

export function ReferralBanner({ invitedBy }: { invitedBy?: Address }) {
  const t = useT().swap.referral
  const name = useInviterName(invitedBy)
  const giveBackShareBps = useGiveBackShareBps(invitedBy)
  if (!name) return null

  return (
    <Alert className="border-primary/40 bg-accent text-accent-foreground">
      <Icon icon={UserGroupIcon} />
      <AlertTitle>{t.invitedTitle(name)}</AlertTitle>
      {giveBackShareBps > 0 && <AlertDescription className="font-bold text-accent-foreground">{t.giveBack(formatBps(giveBackShareBps))}</AlertDescription>}
    </Alert>
  )
}
