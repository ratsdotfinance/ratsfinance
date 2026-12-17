import type { Metadata, Viewport } from "next"
import { Nunito, Nunito_Sans } from "next/font/google"
import { notFound } from "next/navigation"
import type { ReactNode } from "react"

import { SiteFooter } from "@/components/layout/site-footer"
import { SiteHeader } from "@/components/layout/site-header"
import { PAGE_BACKGROUND, SHARE_BANNER, SITE_NAME, X_HANDLE } from "@/config/brand"
import { isLocale, localeTag, LOCALES } from "@/i18n/config"
import { getDictionary } from "@/i18n/dictionaries"
import { I18nProvider } from "@/i18n/i18n-provider"
import { cn } from "@/lib/utils"

import { Providers } from "../providers"
import "../globals.css"

const nunito = Nunito({ subsets: ["latin"], variable: "--font-nunito" })
const nunitoSans = Nunito_Sans({ subsets: ["latin"], variable: "--font-nunito-sans" })

// `cover` lets the page paint under the notch and home indicator; globals.css pads the content back out of them.
// The dark status bar colour is set in providers.tsx when the theme changes.
export const viewport: Viewport = {
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: PAGE_BACKGROUND.light,
}

interface LocaleLayoutProps {
  children: ReactNode
  params: Promise<{ locale: string }>
}

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }))
}

export async function generateMetadata({ params }: Omit<LocaleLayoutProps, "children">): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  const { description } = getDictionary(locale).meta
  const banner = { url: SHARE_BANNER.pathFor(locale), width: SHARE_BANNER.width, height: SHARE_BANNER.height, alt: description }
  return {
    // Chat apps and social sites need the banner's full address; without the site URL they get a wrong one.
    metadataBase: process.env.NEXT_PUBLIC_SITE_URL,
    title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
    description,
    openGraph: { type: "website", siteName: SITE_NAME, title: SITE_NAME, description, locale: localeTag(locale), images: [banner] },
    twitter: { card: "summary_large_image", site: X_HANDLE, title: SITE_NAME, description, images: [banner] },
  }
}

export default async function LocaleLayout({ children, params }: LocaleLayoutProps) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()

  return (
    <html lang={localeTag(locale)} suppressHydrationWarning className={cn("h-full antialiased", nunito.variable, nunitoSans.variable)}>
      <head>
        <link rel="manifest" href="/manifest.webmanifest" />
        <link rel="shortcut icon" href="/favicon.ico" />
      </head>
      <body className="flex min-h-full flex-col">
        <I18nProvider locale={locale}>
          <Providers locale={locale}>
            <SiteHeader />
            <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 md:py-12">{children}</main>
            <SiteFooter locale={locale} />
          </Providers>
        </I18nProvider>
      </body>
    </html>
  )
}
