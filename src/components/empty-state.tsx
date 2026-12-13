import { Clock01Icon } from "@hugeicons/core-free-icons"

import { Icon, type IconSvgElement } from "@/components/icon"
import { cn } from "@/lib/utils"

interface EmptyStateProps {
  message: string
  icon?: IconSvgElement
  className?: string
}

export function EmptyState({ message, icon = Clock01Icon, className }: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed px-6 py-10 text-center", className)}>
      <span className="flex size-12 items-center justify-center rounded-xl bg-accent text-accent-foreground">
        <Icon icon={icon} className="size-6" />
      </span>
      <p className="max-w-64 font-semibold text-muted-foreground">{message}</p>
    </div>
  )
}
