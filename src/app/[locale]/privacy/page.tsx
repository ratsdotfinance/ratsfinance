import type { Metadata } from "next"
import type { ReactNode } from "react"

import { PageHeading } from "@/components/page-heading"
import { Card, CardContent } from "@/components/ui/card"
import { COMPANY_NAME, CONTACT_EMAIL } from "@/config/brand"

const TITLE = "Privacy Policy"
const LAST_UPDATED = "December 12, 2026"

const emailLink = (
  <a href={`mailto:${CONTACT_EMAIL}`} className="text-primary hover:underline">
    {CONTACT_EMAIL}
  </a>
)

const COLLECTED: { lead: string; text: string }[] = [
  {
    lead: "Wallet addresses and transactions.",
    text: "When you connect a wallet, the Site reads your public wallet address to show balances and build transactions, on BNB Chain and other supported chains. Blockchain transactions are public by nature and are not controlled by us.",
  },
  {
    lead: "Invite and reward data.",
    text: "If you use the invite program, we keep the link between your wallet and your inviter, your invite code, the free signature you make to confirm an invite, your Give Back setting, and your team volume and rewards. Much of this is also recorded on the blockchain and is public.",
  },
  {
    lead: "Usage data.",
    text: "We may collect basic technical information such as browser type, device type, pages visited, and approximate region, through server logs or privacy-friendly analytics.",
  },
  { lead: "Information you send us.", text: "If you email us, we receive your email address and whatever you include in your message." },
]

const SECTIONS: { title: string; paragraphs: ReactNode[] }[] = [
  {
    title: "2. How we use information",
    paragraphs: [
      "We use information to operate and improve the Site, calculate and pay invite and Give Back rewards, keep the Site secure, prevent abuse of the invite program, comply with the law, and answer your messages.",
    ],
  },
  {
    title: "3. Sharing",
    paragraphs: [
      "We do not sell your personal information. We may share limited information with service providers who help us run the Site (such as hosting, analytics, RPC, routing and bridging providers), or when required by law. When you make a swap, the routing or bridging service used receives the transaction details needed to complete it.",
    ],
  },
  {
    title: "4. Cookies",
    paragraphs: [
      "The Site may use cookies or local storage to remember your settings, such as your language, connected wallet, or the invite link you opened. You can clear or block these in your browser.",
    ],
  },
  {
    title: "5. Data retention",
    paragraphs: [
      "We keep information only as long as needed for the purposes above or as required by law. Information recorded on the blockchain cannot be changed or deleted by us.",
    ],
  },
  {
    title: "6. Your choices",
    paragraphs: [<>You can disconnect your wallet at any time. To ask about or delete information you&apos;ve sent us, email {emailLink}.</>],
  },
  {
    title: "7. Children",
    paragraphs: ["The Site is not intended for anyone under 18."],
  },
  {
    title: "8. Changes",
    paragraphs: ['We may update this Policy from time to time. The "Last updated" date shows when it last changed.'],
  },
  {
    title: "9. Contact",
    paragraphs: [`${COMPANY_NAME}, Wyoming, USA`, <>Email: {emailLink}</>],
  },
]

export const metadata: Metadata = { title: TITLE }

export default function PrivacyPage() {
  return (
    <>
      <PageHeading title={TITLE} />
      <Card>
        <CardContent className="max-w-3xl space-y-6">
          <p className="text-sm font-bold text-muted-foreground">Last updated: {LAST_UPDATED}</p>
          <p className="font-semibold">
            {`This Privacy Policy explains how ${COMPANY_NAME}, a Wyoming limited liability company ("RATS Finance," "we," "us"), handles information when you use rats.finance (the "Site").`}
          </p>
          <section className="space-y-2">
            <h2 className="text-lg font-black tracking-tight">1. Information we collect</h2>
            <ul className="list-disc space-y-2 pl-5 font-semibold text-muted-foreground">
              {COLLECTED.map((item) => (
                <li key={item.lead}>
                  <span className="font-extrabold text-foreground">{item.lead}</span> {item.text}
                </li>
              ))}
            </ul>
            <p className="font-semibold text-muted-foreground">
              We do not ask for your name, ID documents, or private keys, and we never have access to your funds.
            </p>
          </section>
          {SECTIONS.map((section) => (
            <section key={section.title} className="space-y-2">
              <h2 className="text-lg font-black tracking-tight">{section.title}</h2>
              {section.paragraphs.map((paragraph, index) => (
                <p key={index} className="font-semibold text-muted-foreground">
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
        </CardContent>
      </Card>
    </>
  )
}
