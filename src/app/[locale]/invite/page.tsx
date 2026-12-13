import type { Metadata } from "next"

import { InviteDashboard } from "@/components/invite/invite-dashboard"
import { PageHeading } from "@/components/page-heading"
import { resolveLocale, type LocaleParams } from "@/i18n/config"
import { getDictionary } from "@/i18n/dictionaries"

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  return { title: getDictionary(await resolveLocale(props)).nav.invite }
}

export default async function InvitePage(props: LocaleParams) {
  const t = getDictionary(await resolveLocale(props))
  return (
    <>
      <PageHeading title={t.nav.invite} />
      <InviteDashboard />
    </>
  )
}
