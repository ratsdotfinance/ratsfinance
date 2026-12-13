import type { Metadata } from "next"

import { DocsPage } from "@/components/docs/docs-page"
import { resolveLocale, type LocaleParams } from "@/i18n/config"
import { getDictionary } from "@/i18n/dictionaries"
import { getDocs } from "@/i18n/docs"
import { readFeeSettings } from "@/server/protocol-settings"

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  const locale = await resolveLocale(props)
  return { title: getDictionary(locale).nav.docs, description: getDocs(locale).intro }
}

export default async function Docs(props: LocaleParams) {
  const locale = await resolveLocale(props)
  return <DocsPage docs={getDocs(locale)} tierNames={getDictionary(locale).tiers} settings={await readFeeSettings()} />
}
