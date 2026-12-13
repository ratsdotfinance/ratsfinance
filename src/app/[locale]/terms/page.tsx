import type { Metadata } from "next"
import type { ReactNode } from "react"

import { PageHeading } from "@/components/page-heading"
import { Card, CardContent } from "@/components/ui/card"
import { COMPANY_NAME, CONTACT_EMAIL, SOCIAL_LINKS } from "@/config/brand"

const TITLE = "Terms of Service"
const LAST_UPDATED = "December 12, 2026"

const SECTIONS: { title: string; paragraphs: ReactNode[]; bullets?: string[] }[] = [
  {
    title: "1. What we provide",
    paragraphs: [
      "The Site is a software interface that helps you find token swap routes on BNB Chain and other supported blockchains, including cross-chain swaps, and submit transactions from your own wallet. RATS Finance does not take custody of your funds, hold your private keys, or execute transactions for you. Every transaction is signed by you and processed by the blockchain.",
    ],
  },
  {
    title: "2. Eligibility",
    paragraphs: [
      "You must be at least 18 years old and legally able to enter into these Terms. You may not use the Site if you are located in, or a resident of, a country or region subject to U.S. sanctions, or if you are on any U.S. or international sanctions list. You are responsible for following the laws that apply to you.",
    ],
  },
  {
    title: "3. Your wallet and transactions",
    paragraphs: [
      "You are solely responsible for your wallet, private keys, and seed phrase. Blockchain transactions are final and cannot be reversed. Check every transaction before you sign it. We cannot recover lost funds or cancel transactions.",
    ],
  },
  {
    title: "4. Fees",
    paragraphs: [
      "The Site charges a fee on swaps (currently 0.8%), which is shown before you confirm a transaction. The swap contract cannot charge more than 1%. Network (gas) fees, and any fees charged by third-party routing or bridging services, are not controlled by us.",
    ],
  },
  {
    title: "5. Invite rewards and Give Back",
    paragraphs: [
      'The Site offers an invite program. Users who invite others may receive a share of the swap fees paid by the wallets they invited, and inviters may choose to share part of their reward with the people they invite ("Give Back").',
    ],
    bullets: [
      "Rewards are paid in BNB from swap fees and depend entirely on real trading volume. There is no guaranteed or minimum reward.",
      "An invite is linked to a wallet on its first swap with an invite and cannot be changed afterwards.",
      "Once turned on, a Give Back percentage can be raised but not lowered. Give Back rewards are held for the invited user to claim.",
      "You may not invite yourself, use multiple wallets, fake or wash trading, bots, or any other way to inflate volume or rewards. We may refuse, withhold or cancel rewards linked to such activity.",
      "We may change reward tiers, percentages or the rules of the program for future swaps at any time. Changes do not affect rewards already earned.",
      "Invite rewards are not an investment, interest, or a share of profits in RATS Finance.",
    ],
  },
  {
    title: "6. Risks",
    paragraphs: [
      "Digital assets are highly volatile and risky. Prices can change quickly, and you may lose some or all of your funds. Smart contracts and third-party protocols may contain bugs or be exploited. Cross-chain swaps rely on third-party bridging and routing services and may be delayed, fail, or result in loss. Prices, quotes, and routes shown on the Site are estimates and may differ from the final result.",
    ],
  },
  {
    title: "7. No advice",
    paragraphs: ["Nothing on the Site is financial, investment, legal, or tax advice. Do your own research and consult a professional if needed."],
  },
  {
    title: "8. Prohibited use",
    paragraphs: [
      "You agree not to use the Site for illegal activity, money laundering, fraud, market manipulation, abuse of the invite program, or to interfere with or attack the Site or its users.",
    ],
  },
  {
    title: "9. Third-party services",
    paragraphs: [
      "The Site may connect to third-party wallets, protocols, routing and bridging services, and data sources. We are not responsible for them, and your use of them is subject to their own terms.",
    ],
  },
  {
    title: "10. Disclaimer of warranties",
    paragraphs: ['The Site is provided "as is" and "as available," without warranties of any kind, express or implied.'],
  },
  {
    title: "11. Limitation of liability",
    paragraphs: [
      `To the fullest extent allowed by law, ${COMPANY_NAME} and its members, managers, and contributors are not liable for any indirect, incidental, or consequential damages, or for any loss of funds, profits, rewards, or data arising from your use of the Site.`,
    ],
  },
  {
    title: "12. Changes",
    paragraphs: [
      'We may update these Terms at any time. The "Last updated" date shows when they last changed. Continued use of the Site means you accept the updated Terms.',
    ],
  },
  {
    title: "13. Governing law",
    paragraphs: ["These Terms are governed by the laws of the State of Wyoming, USA, without regard to its conflict-of-law rules."],
  },
  {
    title: "14. Contact",
    paragraphs: [
      `${COMPANY_NAME}, Wyoming, USA`,
      <>
        Email:{" "}
        <a href={`mailto:${CONTACT_EMAIL}`} className="text-primary hover:underline">
          {CONTACT_EMAIL}
        </a>
      </>,
      <>
        X:{" "}
        <a href={SOCIAL_LINKS.x} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
          {SOCIAL_LINKS.x}
        </a>
      </>,
    ],
  },
]

export const metadata: Metadata = { title: TITLE }

export default function TermsPage() {
  return (
    <>
      <PageHeading title={TITLE} />
      <Card>
        <CardContent className="max-w-3xl space-y-6">
          <p className="text-sm font-bold text-muted-foreground">Last updated: {LAST_UPDATED}</p>
          <p className="font-semibold">
            {`These Terms of Service ("Terms") govern your use of rats.finance and the RATS Swap interface (the "Site"), operated by ${COMPANY_NAME}, a Wyoming limited liability company ("RATS Finance," "we," "us"). By using the Site, you agree to these Terms. If you don't agree, please don't use the Site.`}
          </p>
          {SECTIONS.map((section) => (
            <section key={section.title} className="space-y-2">
              <h2 className="text-lg font-black tracking-tight">{section.title}</h2>
              {section.paragraphs.map((paragraph, index) => (
                <p key={index} className="font-semibold text-muted-foreground">
                  {paragraph}
                </p>
              ))}
              {section.bullets && (
                <ul className="list-disc space-y-2 pl-5 font-semibold text-muted-foreground">
                  {section.bullets.map((bullet) => (
                    <li key={bullet}>{bullet}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </CardContent>
      </Card>
    </>
  )
}
