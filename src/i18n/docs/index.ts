import type { Locale } from "@/i18n/config"

import { en, type DocsContent } from "./en"
import { zh } from "./zh"

export type { DocsContent }

const DOCS: Record<Locale, DocsContent> = { en, zh }

export function getDocs(locale: Locale) {
  return DOCS[locale]
}
