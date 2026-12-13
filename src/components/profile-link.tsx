"use client"

import Link from "next/link"
import type { Address } from "viem"

import { ARE_PROFILES_PUBLIC } from "@/config/features"
import { localizePath } from "@/i18n/config"
import { useLocale } from "@/i18n/i18n-provider"
import { shortAddress } from "@/lib/format"
import { cn } from "@/lib/utils"

export function profilePath(address: Address, code?: string) {
  return `/profile/${code ?? address}`
}

// A wallet as people know it: its short code if it has one, else its short address, linking to its profile.
export function ProfileLink({ address, code, className }: { address: Address; code?: string; className?: string }) {
  const locale = useLocale()
  const name = code ? `@${code}` : shortAddress(address)
  const nameClassName = cn("font-bold", !code && "font-mono", className)
  if (!ARE_PROFILES_PUBLIC) return <span className={nameClassName}>{name}</span>
  return (
    <Link href={localizePath(locale, profilePath(address, code))} className={cn(nameClassName, "underline-offset-4 hover:underline")}>
      {name}
    </Link>
  )
}
