import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { PageHeading } from "@/components/page-heading"
import { ProfileView } from "@/components/profile/profile-view"
import { ARE_PROFILES_PUBLIC } from "@/config/features"
import { DEFAULT_LOCALE, isLocale } from "@/i18n/config"
import { getDictionary } from "@/i18n/dictionaries"

// Every profile is its own URL with nothing to share between them, so the page renders per request.
export const instant = false

interface ProfileParams {
  params: Promise<{ locale: string; id: string }>
}

async function readParams(params: ProfileParams["params"]) {
  const { locale, id } = await params
  return { locale: isLocale(locale) ? locale : DEFAULT_LOCALE, id: decodeURIComponent(id) }
}

export async function generateMetadata({ params }: ProfileParams): Promise<Metadata> {
  const { locale } = await readParams(params)
  return { title: getDictionary(locale).profile.title }
}

export default async function ProfilePage({ params }: ProfileParams) {
  if (!ARE_PROFILES_PUBLIC) notFound()
  const { locale, id } = await readParams(params)
  return (
    <>
      <PageHeading title={getDictionary(locale).profile.title} />
      <ProfileView id={id} />
    </>
  )
}
