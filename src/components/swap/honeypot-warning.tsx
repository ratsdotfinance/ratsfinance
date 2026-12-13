"use client"

import { Alert02Icon } from "@hugeicons/core-free-icons"

import { Icon } from "@/components/icon"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import type { Token } from "@/config/tokens"
import { useT } from "@/i18n/i18n-provider"
import { isHoneypot, type TokenSafety } from "@/lib/token-safety"

export function HoneypotWarning({ token, safety }: { token: Token; safety?: TokenSafety }) {
  const t = useT().swap.safety
  if (!isHoneypot(safety)) return null
  return (
    <Alert variant="destructive" className="border-destructive/60">
      <Icon icon={Alert02Icon} />
      <AlertTitle>{t.warningTitle(token.symbol)}</AlertTitle>
      <AlertDescription>{t.warningBody}</AlertDescription>
    </Alert>
  )
}
