"use client"

import { usePathname } from "next/navigation"

import { Button } from "@/components/ui/button"
import { LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE_SECONDS, localizePath, otherLocale, stripLocale } from "@/i18n/config"
import { useLocale, useT } from "@/i18n/i18n-provider"

export function LanguageToggle() {
  const t = useT().nav
  const locale = useLocale()
  const pathname = usePathname()

  function switchLanguage() {
    const nextLocale = otherLocale(locale)
    document.cookie = `${LOCALE_COOKIE}=${nextLocale}; path=/; max-age=${LOCALE_COOKIE_MAX_AGE_SECONDS}; samesite=lax`
    // Full navigation on purpose: the root layout (html lang, wallet config) depends on the locale.
    window.location.assign(localizePath(nextLocale, stripLocale(pathname)) + window.location.search)
  }

  return (
    <Button variant="outline" size="sm" className="min-w-12 px-3 normal-case" aria-label={t.switchLanguage} onClick={switchLanguage}>
      {t.otherLanguageLabel}
    </Button>
  )
}
