import { UserGroupIcon } from "@hugeicons/core-free-icons"
import Link from "next/link"
import { Suspense } from "react"

import { Icon } from "@/components/icon"
import { InviteCodePrompt } from "@/components/invite/invite-code"
import { SwapCard } from "@/components/swap/swap-card"
import { buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { localizePath, resolveLocale, type Locale, type LocaleParams } from "@/i18n/config"
import { getDictionary } from "@/i18n/dictionaries"
import { formatBps } from "@/lib/format"
import { readFeeSettings } from "@/server/protocol-settings"

async function InvitePromo({ locale }: { locale: Locale }) {
  const t = getDictionary(locale).swap.promo
  const { tiers } = await readFeeSettings()
  return (
    <div className="mx-auto mt-6 flex w-full max-w-md items-center gap-4 rounded-2xl border-2 border-primary/30 bg-accent p-4">
      <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
        <Icon icon={UserGroupIcon} className="size-6" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-black text-accent-foreground">{t.title(formatBps(tiers[tiers.length - 1].level1ShareBps))}</p>
      </div>
      <Link href={localizePath(locale, "/invite")} className={buttonVariants({ size: "sm", variant: "secondary" })}>
        {t.cta}
      </Link>
    </div>
  )
}

export default async function SwapPage(props: LocaleParams) {
  const locale = await resolveLocale(props)
  return (
    <>
      {/* The swap card's height before an amount is typed, so the invite banner below does not move when it loads. */}
      <Suspense fallback={<Skeleton className="mx-auto h-[574px] w-full max-w-md" />}>
        <SwapCard />
      </Suspense>
      <Suspense fallback={<div className="mt-4 h-6" />}>
        <InviteCodePrompt />
      </Suspense>
      <InvitePromo locale={locale} />
    </>
  )
}
