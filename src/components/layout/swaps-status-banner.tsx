"use client"

import { Alert02Icon } from "@hugeicons/core-free-icons"

import { Icon } from "@/components/icon"
import { useT } from "@/i18n/i18n-provider"
import { useSwapsBlockedReason } from "@/lib/use-swaps-blocked-reason"

// Shown only while swaps cannot go through, so a live site never flashes it.
export function SwapsStatusBanner() {
  const reason = useSwapsBlockedReason()
  const t = useT().common
  if (!reason) return null
  return (
    <div className="bg-pink px-4 py-2 text-center text-sm font-bold text-pink-foreground">
      <span className="inline-flex items-center gap-2">
        <Icon icon={Alert02Icon} className="size-4 shrink-0" />
        {t[reason]}
      </span>
    </div>
  )
}
