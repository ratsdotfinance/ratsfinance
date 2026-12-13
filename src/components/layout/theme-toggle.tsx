"use client"

import { Moon02Icon, Sun03Icon } from "@hugeicons/core-free-icons"
import { useTheme } from "next-themes"

import { Icon } from "@/components/icon"
import { Button } from "@/components/ui/button"
import { useT } from "@/i18n/i18n-provider"

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const t = useT().nav

  return (
    <Button
      variant="outline"
      size="icon-sm"
      aria-label={t.toggleTheme}
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
    >
      <Icon icon={Sun03Icon} className="hidden dark:block" />
      <Icon icon={Moon02Icon} className="dark:hidden" />
    </Button>
  )
}
