"use client"

import { GiftIcon } from "@hugeicons/core-free-icons"
import Link from "next/link"
import { formatEther, parseEther } from "viem"
import { useAccount, useReadContract } from "wagmi"

import { Icon } from "@/components/icon"
import { CONTRACTS } from "@/config/contracts"
import { localizePath } from "@/i18n/config"
import { useLocale, useT } from "@/i18n/i18n-provider"
import { formatBnb } from "@/lib/format"
import { ratsReferralAbi } from "@/lib/rats-router"

const REMINDER_MIN_CLAIMABLE = parseEther("0.01")

export function ClaimReminderBanner() {
  const { address } = useAccount()
  const locale = useLocale()
  const t = useT().invite.rewards
  const { data: claimable } = useReadContract({
    address: CONTRACTS.referral,
    abi: ratsReferralAbi,
    functionName: "claimableOf",
    args: address ? [address] : undefined,
    query: { enabled: address !== undefined },
  })
  if (claimable === undefined || claimable <= REMINDER_MIN_CLAIMABLE) return null

  return (
    <Link
      href={localizePath(locale, "/invite")}
      className="block bg-primary px-4 py-1 text-center text-xs font-extrabold tracking-wide text-primary-foreground uppercase"
    >
      <span className="inline-flex items-center gap-2">
        <Icon icon={GiftIcon} className="size-3.5 shrink-0" />
        {t.title} {formatBnb(Number(formatEther(claimable)))} · {t.claim}
      </span>
    </Link>
  )
}
