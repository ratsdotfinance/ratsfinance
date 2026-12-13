import { HugeiconsIcon, type HugeiconsIconProps } from "@hugeicons/react"

export type { IconSvgElement } from "@hugeicons/react"

const DESIGN_SYSTEM_STROKE_WIDTH = 2.5

export function Icon(props: HugeiconsIconProps) {
  return <HugeiconsIcon strokeWidth={DESIGN_SYSTEM_STROKE_WIDTH} {...props} />
}
