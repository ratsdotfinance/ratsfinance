import type { Metadata } from "next"
import { Suspense } from "react"

import { LiquidityCard } from "@/components/liquidity/liquidity-card"
import { Skeleton } from "@/components/ui/skeleton"
import { resolveLocale, type LocaleParams } from "@/i18n/config"
import { getDictionary } from "@/i18n/dictionaries"

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  return { title: getDictionary(await resolveLocale(props)).nav.liquidity }
}

export default function LiquidityPage() {
  return (
    <Suspense fallback={<Skeleton className="mx-auto h-[574px] w-full max-w-md" />}>
      <LiquidityCard />
    </Suspense>
  )
}
