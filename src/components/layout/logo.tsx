"use client"

import Image from "next/image"
import Link from "next/link"

import { RATS_LOGO_SRC } from "@/config/brand"
import { localizePath } from "@/i18n/config"
import { useLocale, useT } from "@/i18n/i18n-provider"

export function Logo() {
  const locale = useLocale()
  return (
    <Link href={localizePath(locale, "/")} className="flex items-center gap-2" aria-label={useT().nav.home}>
      <Image src={RATS_LOGO_SRC} alt="" width={40} height={40} priority className="size-10 rounded-full" />
      {/* Min width is the wordmark's width in Nunito: the fallback font is narrower, and the menu must not move when Nunito loads. */}
      <span className="hidden min-w-30 text-xl font-black tracking-tight whitespace-nowrap sm:inline-block">
        RATS <span className="rounded-md bg-pink px-1.5 text-pink-foreground">swap</span>
      </span>
    </Link>
  )
}
