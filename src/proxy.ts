import { NextResponse, type NextRequest } from "next/server"

import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE, localeFromAcceptLanguage, type Locale } from "@/i18n/config"

// Link previews (Telegram, X, Discord, WhatsApp...) and search crawlers. "bot" alone covers most of them.
const CRAWLER_USER_AGENT = /bot|facebookexternalhit|whatsapp|preview|crawler|spider|slurp/i

// A language the visitor picked with the toggle wins; otherwise their browser's language; otherwise English.
// Crawlers always get English, so a shared link previews in English whatever language the crawler's server asks for.
function visitorLocale(request: NextRequest): Locale {
  if (CRAWLER_USER_AGENT.test(request.headers.get("user-agent") ?? "")) return DEFAULT_LOCALE
  const savedLocale = request.cookies.get(LOCALE_COOKIE)?.value
  if (isLocale(savedLocale)) return savedLocale
  return localeFromAcceptLanguage(request.headers.get("accept-language")) ?? DEFAULT_LOCALE
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const firstSegment = pathname.split("/")[1]
  if (isLocale(firstSegment)) return

  const locale = visitorLocale(request)
  request.nextUrl.pathname = pathname === "/" ? `/${locale}` : `/${locale}${pathname}`
  return NextResponse.redirect(request.nextUrl)
}

export const config = {
  // Skip Next internals, API routes and any path with a file extension (logo, icons).
  matcher: ["/((?!_next|api/|frenzy$|.*\\..*).*)"],
}
