"use client"

import { GiftIcon, UserGroupIcon } from "@hugeicons/core-free-icons"
import Link from "next/link"
import { useState } from "react"
import type { Address } from "viem"
import { useAccount, useReadContract } from "wagmi"

import { Icon } from "@/components/icon"
import { Alert, AlertTitle } from "@/components/ui/alert"
import { CONTRACTS } from "@/config/contracts"
import { localizePath } from "@/i18n/config"
import { useLocale, useT } from "@/i18n/i18n-provider"
import { shortAddress } from "@/lib/format"
import { ratsReferralAbi } from "@/lib/rats-router"
import { decodeShortCode } from "@/lib/referral"

const FRENZY_2_END_MS = Date.parse("2026-12-17T14:00:00Z")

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

export function ReferralBanner({ invitedBy }: { invitedBy?: Address }) {
  const t = useT().swap.referral
  const name = useInviterName(invitedBy)
  if (!name) return null

  return (
    <Alert className="border-primary/40 bg-accent text-accent-foreground">
      <Icon icon={UserGroupIcon} />
      <AlertTitle>{t.invitedTitle(name)}</AlertTitle>
    </Alert>
  )
}

export function FrenzyClaimCodeBanner({ invitedBy }: { invitedBy?: Address }) {
  const { address } = useAccount()
  const locale = useLocale()
  const t = useT().swap.referral
  const { data: ownCode } = useReadContract({
    address: CONTRACTS.referral,
    abi: ratsReferralAbi,
    functionName: "codeOf",
    args: address ? [address] : undefined,
    query: { enabled: address !== undefined },
  })
  const [isFrenzyLive] = useState(() => Date.now() < FRENZY_2_END_MS)
  if (!address || ownCode === undefined || decodeShortCode(ownCode) || invitedBy || !isFrenzyLive) return null

  return (
    <Link href={localizePath(locale, "/invite")} className="block">
      <Alert className="border-primary/40 bg-accent text-accent-foreground">
        <Icon icon={GiftIcon} />
        <AlertTitle>{t.frenzyClaimCode}</AlertTitle>
      </Alert>
    </Link>
  )
}
