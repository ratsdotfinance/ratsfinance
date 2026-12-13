import Link from "next/link"

import { SocialLinks } from "@/components/layout/social-links"
import { COMPANY_NAME } from "@/config/brand"
import { localizePath, type Locale } from "@/i18n/config"
import { getDictionary } from "@/i18n/dictionaries"

const LEGAL_LINK_CLASS = "text-sm font-extrabold text-muted-foreground hover:text-primary hover:underline"

export function SiteFooter({ locale }: { locale: Locale }) {
  const t = getDictionary(locale).footer
  return (
    <footer className="mx-auto flex w-full max-w-6xl flex-col items-center gap-2 px-4 pb-8">
      <SocialLinks
        legalLinks={
          <>
            <Link href={localizePath(locale, "/terms")} className={LEGAL_LINK_CLASS}>
              {t.terms}
            </Link>
            <span className="text-muted-foreground" aria-hidden>
              ·
            </span>
            <Link href={localizePath(locale, "/privacy")} className={LEGAL_LINK_CLASS}>
              {t.privacy}
            </Link>
          </>
        }
      />
      <p className="text-center text-xs font-semibold text-muted-foreground">© 2026 {COMPANY_NAME}, a Wyoming company</p>
    </footer>
  )
}
