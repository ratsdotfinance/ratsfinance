"use client"

import { useState } from "react"

import type { Token } from "@/config/tokens"
import { useListedLogoUrl } from "@/lib/use-token-list"
import { cn } from "@/lib/utils"

export function TokenLogo({ token, className }: { token: Token; className?: string }) {
  const listedLogoUrl = useListedLogoUrl(token.address)
  const logoUrl = token.logoUrl ?? listedLogoUrl
  const [brokenLogoUrl, setBrokenLogoUrl] = useState<string>()

  if (logoUrl && logoUrl !== brokenLogoUrl) {
    return (
      // Token logos come from many hosts (OKX, DexScreener), so they cannot go through next/image's host allowlist.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={logoUrl}
        alt=""
        aria-hidden
        loading="lazy"
        onError={() => setBrokenLogoUrl(logoUrl)}
        className={cn("size-8 shrink-0 rounded-full bg-muted object-cover", className)}
      />
    )
  }

  return (
    <span
      aria-hidden
      style={{ backgroundColor: token.logoColor }}
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-full text-[11px] font-black text-white shadow-[inset_0_-3px_0_0_oklch(0_0_0/0.18)]",
        className
      )}
    >
      {token.symbol.slice(0, 2)}
    </span>
  )
}
