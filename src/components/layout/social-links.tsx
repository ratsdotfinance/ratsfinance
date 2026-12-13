import { NewTwitterIcon, TelegramIcon } from "@hugeicons/core-free-icons"
import type { ReactNode } from "react"

import { Icon } from "@/components/icon"
import { buttonVariants } from "@/components/ui/button"
import { CONTACT_EMAIL, SOCIAL_LINKS } from "@/config/brand"

const SOCIALS = [
  { name: "X", href: SOCIAL_LINKS.x, icon: NewTwitterIcon },
  { name: "Telegram", href: SOCIAL_LINKS.telegram, icon: TelegramIcon },
] as const

export function SocialLinks({ size = "icon-sm", legalLinks }: { size?: "icon-sm" | "icon-lg"; legalLinks?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex items-center justify-center gap-3">
        {SOCIALS.map((social) => (
          <a key={social.name} href={social.href} target="_blank" rel="noopener noreferrer" aria-label={social.name} className={buttonVariants({ variant: "outline", size })}>
            <Icon icon={social.icon} className="size-5" />
          </a>
        ))}
        {legalLinks}
      </div>
      <a href={`mailto:${CONTACT_EMAIL}`} className="text-sm font-semibold text-muted-foreground hover:text-primary hover:underline">
        {CONTACT_EMAIL}
      </a>
    </div>
  )
}
