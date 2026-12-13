export const LOCALES = ["en", "zh"] as const
export type Locale = (typeof LOCALES)[number]

export const DEFAULT_LOCALE: Locale = "en"
export const LOCALE_COOKIE = "NEXT_LOCALE"
export const LOCALE_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365

const LOCALE_TAGS: Record<Locale, "zh-CN" | "en-US"> = { zh: "zh-CN", en: "en-US" }

export function isLocale(value: string | undefined): value is Locale {
  return LOCALES.includes(value as Locale)
}

// The visitor's most preferred language that the site has, read from the browser's Accept-Language header
// ("zh-CN,zh;q=0.9,en;q=0.8"). Undefined when the header names none of them.
export function localeFromAcceptLanguage(header: string | null): Locale | undefined {
  if (!header) return undefined
  const preferences = header.split(",").map((entry) => {
    const [tag, quality] = entry.trim().split(";q=")
    return { language: tag.split("-")[0].toLowerCase(), quality: quality === undefined ? 1 : Number(quality) }
  })
  return preferences
    .sort((a, b) => b.quality - a.quality)
    .map((preference) => preference.language)
    .find(isLocale)
}

export function localeTag(locale: Locale) {
  return LOCALE_TAGS[locale]
}

export function otherLocale(locale: Locale): Locale {
  return locale === "zh" ? "en" : "zh"
}

export function localizePath(locale: Locale, path: string) {
  return path === "/" ? `/${locale}` : `/${locale}${path}`
}

export function stripLocale(pathname: string) {
  const [, firstSegment, ...rest] = pathname.split("/")
  if (!isLocale(firstSegment)) return pathname
  return `/${rest.join("/")}`
}

export interface LocaleParams {
  params: Promise<{ locale: string }>
}

// The [locale] layout already 404s unknown locales; this only narrows the type for pages.
export async function resolveLocale({ params }: LocaleParams): Promise<Locale> {
  const { locale } = await params
  return isLocale(locale) ? locale : DEFAULT_LOCALE
}
