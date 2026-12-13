"use client"

import { createContext, useContext, type ReactNode } from "react"

import { DEFAULT_LOCALE, type Locale } from "@/i18n/config"
import { getDictionary } from "@/i18n/dictionaries"

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE)

export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>
}

export function useLocale() {
  return useContext(LocaleContext)
}

export function useT() {
  return getDictionary(useLocale())
}
