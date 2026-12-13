import type { Locale } from "@/i18n/config"

import { en, type Dictionary } from "./en"
import { zh } from "./zh"

export type { Dictionary }

const DICTIONARIES: Record<Locale, Dictionary> = { en, zh }

export function getDictionary(locale: Locale) {
  return DICTIONARIES[locale]
}
