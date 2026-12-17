"use client"

import { ArrowDataTransferVerticalIcon, BookOpen01Icon, DropletIcon, UserGroupIcon } from "@hugeicons/core-free-icons"
import Link from "next/link"
import { usePathname } from "next/navigation"

import { Icon, type IconSvgElement } from "@/components/icon"
import { SwapsStatusBanner } from "@/components/layout/swaps-status-banner"
import { ClaimReminderBanner } from "@/components/layout/claim-reminder-banner"
import { ConnectWalletButton } from "@/components/layout/connect-wallet-button"
import { LanguageToggle } from "@/components/layout/language-toggle"
import { Logo } from "@/components/layout/logo"
import { ThemeToggle } from "@/components/layout/theme-toggle"
import { localizePath, stripLocale } from "@/i18n/config"
import type { Dictionary } from "@/i18n/dictionaries"
import { useLocale, useT } from "@/i18n/i18n-provider"
import { cn } from "@/lib/utils"

interface NavItem {
  path: string
  labelKey: keyof Pick<Dictionary["nav"], "swap" | "liquidity" | "invite" | "docs">
  icon: IconSvgElement
}

const NAV_ITEMS: readonly NavItem[] = [
  { path: "/", labelKey: "swap", icon: ArrowDataTransferVerticalIcon },
  { path: "/liquidity", labelKey: "liquidity", icon: DropletIcon },
  { path: "/invite", labelKey: "invite", icon: UserGroupIcon },
  { path: "/docs", labelKey: "docs", icon: BookOpen01Icon },
]

function NavLinks({ className }: { className?: string }) {
  const t = useT().nav
  const locale = useLocale()
  const currentPath = stripLocale(usePathname())

  return (
    <nav className={cn("flex items-center gap-1", className)}>
      {NAV_ITEMS.map((item) => {
        const isActive = currentPath === item.path
        return (
          <Link
            key={item.path}
            href={localizePath(locale, item.path)}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-[14px] border-2 border-transparent px-3 py-2 text-[13px] font-extrabold tracking-wide text-muted-foreground uppercase transition-colors hover:bg-muted active:bg-muted",
              isActive && "border-primary bg-accent text-accent-foreground hover:bg-accent"
            )}
          >
            <Icon icon={item.icon} className="size-5" />
            {t[item.labelKey]}
          </Link>
        )
      })}
    </nav>
  )
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b-2 bg-background/90 pt-[env(safe-area-inset-top)] backdrop-blur">
      <SwapsStatusBanner />
      <ClaimReminderBanner />
      <div className="mx-auto flex h-18 max-w-6xl items-center gap-4 px-4">
        <Logo />
        <NavLinks className="hidden md:flex" />
        <div className="ml-auto flex items-center gap-2">
          <LanguageToggle />
          <ThemeToggle />
          <ConnectWalletButton offersSolana />
        </div>
      </div>
      <NavLinks className="overflow-x-auto px-4 pb-3 md:hidden" />
    </header>
  )
}
