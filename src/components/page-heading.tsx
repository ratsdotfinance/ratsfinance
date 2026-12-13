import type { ReactNode } from "react"

interface PageHeadingProps {
  title: string
  action?: ReactNode
}

export function PageHeading({ title, action }: PageHeadingProps) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <h1 className="text-3xl font-black tracking-tight md:text-4xl">{title}</h1>
      {action}
    </div>
  )
}
