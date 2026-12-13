import {
  ArrowDown01Icon,
  ArrowRight01Icon,
  ArrowDataTransferVerticalIcon,
  CalculatorIcon,
  CheckmarkCircle02Icon,
  Coins01Icon,
  GiftIcon,
  GlobeIcon,
  HelpCircleIcon,
  SecurityCheckIcon,
  Shield01Icon,
  UserGroupIcon,
  WorkHistoryIcon,
} from "@hugeicons/core-free-icons"
import type { ReactNode } from "react"

import { EarningsCalculator } from "@/components/docs/earnings-calculator"
import { FeeSplitChart } from "@/components/docs/fee-split-chart"
import { SectionLinks } from "@/components/docs/section-links"
import { TierChart } from "@/components/docs/tier-chart"
import { Icon, type IconSvgElement } from "@/components/icon"
import { StatTile } from "@/components/stat-tile"
import { Card } from "@/components/ui/card"
import { CONTRACTS, EXPLORER_ADDRESS_URL } from "@/config/contracts"
import { CONFIRM_PRICE_IMPACT_BPS, DEFAULT_SLIPPAGE_BPS, HIGH_PRICE_IMPACT_BPS, MAX_FEE_BPS } from "@/config/protocol"
import type { Dictionary } from "@/i18n/dictionaries"
import type { DocsContent } from "@/i18n/docs"
import { splitTradeFee } from "@/lib/fees"
import { formatAmount, formatBps } from "@/lib/format"
import type { FeeSettings } from "@/lib/protocol-settings"
import { cn } from "@/lib/utils"

const EXAMPLE_TRADE_BNB = 1
const GIVE_BACK_EXAMPLE_TIER = "gold"
const GIVE_BACK_EXAMPLE_BPS = 5000
const BPS_DENOMINATOR = 10_000

const SECTIONS = [
  { id: "swap", icon: ArrowDataTransferVerticalIcon },
  { id: "crossChain", icon: GlobeIcon },
  { id: "fee", icon: Coins01Icon },
  { id: "invite", icon: UserGroupIcon },
  { id: "giveBack", icon: GiftIcon },
  { id: "calculator", icon: CalculatorIcon },
  { id: "protection", icon: Shield01Icon },
  { id: "safety", icon: SecurityCheckIcon },
  { id: "versions", icon: WorkHistoryIcon },
  { id: "faq", icon: HelpCircleIcon },
] as const satisfies readonly { id: keyof DocsContent["sections"]; icon: IconSvgElement }[]

type SectionId = (typeof SECTIONS)[number]["id"]

function Section({ id, title, intro, children }: { id: SectionId; title: string; intro?: string; children: ReactNode }) {
  const { icon } = SECTIONS.find((section) => section.id === id) ?? SECTIONS[0]
  return (
    // The sticky header is taller on phones, where the menu sits on a second row.
    <section id={id} className="scroll-mt-40 space-y-5 md:scroll-mt-28">
      <div className="space-y-2">
        <h2 className="flex items-center gap-3 text-2xl font-black tracking-tight">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
            <Icon icon={icon} className="size-5" />
          </span>
          {title}
        </h2>
        {intro && <p className="max-w-2xl text-base font-semibold text-muted-foreground">{intro}</p>}
      </div>
      {children}
    </section>
  )
}

function CardTitleLine({ children }: { children: ReactNode }) {
  return <h3 className="text-lg font-black tracking-tight">{children}</h3>
}

function SwapSteps({ steps }: { steps: DocsContent["swap"]["steps"] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {steps.map((step, index) => (
        <Card key={step.title} size="sm" className="gap-3 px-4">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary font-black text-primary-foreground">{index + 1}</span>
          <div className="space-y-1">
            <p className="text-base font-extrabold">{step.title}</p>
            <p className="font-semibold text-muted-foreground">{step.body}</p>
          </div>
        </Card>
      ))}
    </div>
  )
}

function InviteChainNode({ name, earning, isYou = false }: { name: string; earning?: string; isYou?: boolean }) {
  return (
    <div
      className={cn(
        "flex flex-1 flex-col justify-center rounded-2xl border-2 p-4 text-center",
        isYou ? "border-primary bg-accent text-accent-foreground" : "bg-muted/60"
      )}
    >
      <p className="font-extrabold">{name}</p>
      {earning && <p className="mt-1 text-sm font-bold text-muted-foreground">{earning}</p>}
    </div>
  )
}

function InviteChainLink({ label }: { label: string }) {
  return (
    <div className="flex shrink-0 items-center justify-center gap-1 text-xs font-extrabold tracking-[0.053em] text-muted-foreground uppercase md:flex-col">
      {label}
      <Icon icon={ArrowRight01Icon} className="hidden size-5 md:block" />
      <Icon icon={ArrowDown01Icon} className="size-5 md:hidden" />
    </div>
  )
}

function InviteChain({ copy, settings }: { copy: DocsContent["invite"]; settings: FeeSettings }) {
  const lowestShare = formatBps(settings.tiers[0].level1ShareBps)
  const highestShare = formatBps(settings.tiers[settings.tiers.length - 1].level1ShareBps)
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-stretch">
      <InviteChainNode name={copy.you} isYou />
      <InviteChainLink label={copy.invites} />
      <InviteChainNode name={copy.friend} earning={copy.level1Earn(lowestShare, highestShare)} />
      <InviteChainLink label={copy.invites} />
      <InviteChainNode name={copy.friendOfFriend} earning={copy.level2Earn(formatBps(settings.level2ShareBps))} />
    </div>
  )
}

function CheckList({ items }: { items: string[] }) {
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item} className="flex gap-3 font-semibold">
          <Icon icon={CheckmarkCircle02Icon} className="mt-0.5 size-5 shrink-0 text-primary" />
          {item}
        </li>
      ))}
    </ul>
  )
}

function GiveBackExample({ copy, tierNames, settings }: { copy: DocsContent["giveBack"]; tierNames: Dictionary["tiers"]; settings: FeeSettings }) {
  const tier = settings.tiers.find((candidate) => candidate.id === GIVE_BACK_EXAMPLE_TIER)
  if (!tier) throw new Error(`Give Back example tier "${GIVE_BACK_EXAMPLE_TIER}" is missing from fee settings`)
  const level1Bps = (settings.feeBps * tier.level1ShareBps) / BPS_DENOMINATOR
  const friendBps = (level1Bps * GIVE_BACK_EXAMPLE_BPS) / BPS_DENOMINATOR
  const youBps = level1Bps - friendBps
  const level2Bps = (settings.feeBps * settings.level2ShareBps) / BPS_DENOMINATOR
  const treasuryBps = settings.feeBps - level1Bps - level2Bps
  const rows = [
    { label: copy.you, bps: youBps },
    { label: copy.friend, bps: friendBps },
    { label: copy.level2, bps: level2Bps },
    { label: copy.treasury, bps: treasuryBps },
  ]
  return (
    <div className="space-y-4">
      <p className="font-semibold text-muted-foreground">
        {copy.exampleIntro(tierNames[tier.id], formatBps(tier.level1ShareBps), formatBps(GIVE_BACK_EXAMPLE_BPS))}
      </p>
      <ul className="space-y-2">
        {rows.map((row) => (
          <li key={row.label} className="flex items-center justify-between gap-4 rounded-xl bg-muted/60 px-3 py-2">
            <span className="font-extrabold">{row.label}</span>
            <span className="font-bold text-muted-foreground tabular-nums">{copy.ofTrade(formatBps(row.bps))}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function ImpactZones({ zones }: { zones: DocsContent["protection"]["impact"]["zones"] }) {
  const warnAt = formatBps(HIGH_PRICE_IMPACT_BPS)
  const confirmAt = formatBps(CONFIRM_PRICE_IMPACT_BPS)
  const rows = [
    { ...zones.normal(warnAt), swatch: "bg-primary" },
    { ...zones.warning(warnAt, confirmAt), swatch: "bg-gold" },
    { ...zones.confirm(confirmAt), swatch: "bg-destructive" },
  ]
  return (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.range} className="flex items-center gap-3 rounded-xl bg-muted/60 px-3 py-2">
          <span className={cn("size-3 shrink-0 rounded-sm", row.swatch)} />
          <span>
            <span className="block font-extrabold tabular-nums">{row.range}</span>
            <span className="block text-sm font-semibold text-muted-foreground">{row.label}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}

function ContractRow({ label, address }: { label: string; address: string }) {
  return (
    <li className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <span className="font-bold text-muted-foreground">{label}</span>
      <a
        href={`${EXPLORER_ADDRESS_URL}/${address}`}
        target="_blank"
        rel="noopener noreferrer"
        className="font-mono text-sm font-bold break-all text-primary hover:underline"
      >
        {address}
      </a>
    </li>
  )
}

interface DocsPageProps {
  docs: DocsContent
  tierNames: Dictionary["tiers"]
  settings: FeeSettings
}

export function DocsPage({ docs, tierNames, settings }: DocsPageProps) {
  const fee = formatBps(settings.feeBps)
  const highestTier = settings.tiers[settings.tiers.length - 1]
  const exampleSplit = splitTradeFee({
    tradeBnb: EXAMPLE_TRADE_BNB,
    feeBps: settings.feeBps,
    level1ShareBps: settings.tiers[0].level1ShareBps,
    level2ShareBps: settings.level2ShareBps,
    hasLevel1Inviter: true,
    hasLevel2Inviter: true,
  })
  const sectionLinks = SECTIONS.map((section) => ({ id: section.id, title: docs.sections[section.id] }))
  const tiers = settings.tiers.map((tier) => ({
    name: tierNames[tier.id],
    shareBps: tier.level1ShareBps,
    fromVolume: docs.invite.fromVolume(formatAmount(tier.minTeamVolumeBnb, 0)),
  }))

  return (
    <div className="grid gap-10 lg:grid-cols-[13rem_minmax(0,1fr)]">
      <SectionLinks
        links={sectionLinks}
        className="sticky top-28 hidden self-start lg:flex lg:flex-col lg:gap-1"
        linkClassName="rounded-[14px] border-2 border-transparent px-3 py-2 text-[13px] font-extrabold tracking-wide text-muted-foreground uppercase transition-colors hover:bg-muted active:bg-muted"
        currentClassName="border-primary bg-accent text-accent-foreground hover:bg-accent"
      />

      <div className="min-w-0 space-y-14">
        <header className="space-y-6">
          <div className="space-y-2">
            <h1 className="text-3xl font-black tracking-tight md:text-4xl">{docs.title}</h1>
            <p className="max-w-2xl text-lg font-semibold text-muted-foreground">{docs.intro}</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatTile label={docs.facts.fee} value={fee} icon={Coins01Icon} tone="gold" />
            <StatTile label={docs.facts.inviterShare} value={formatBps(highestTier.level1ShareBps)} icon={UserGroupIcon} tone="pink" />
            <StatTile label={docs.facts.payout} value={docs.facts.payoutValue} icon={CheckmarkCircle02Icon} tone="blue" />
          </div>
          <SectionLinks
            links={sectionLinks}
            className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:hidden"
            linkClassName="shrink-0 rounded-full border-2 bg-card px-3 py-1.5 text-sm font-extrabold text-muted-foreground active:bg-muted"
            currentClassName="border-primary bg-accent text-accent-foreground"
          />
        </header>

        <Section id="swap" title={docs.sections.swap} intro={docs.swap.intro}>
          <SwapSteps steps={docs.swap.steps} />
        </Section>

        <Section id="crossChain" title={docs.sections.crossChain} intro={docs.crossChain.intro}>
          <Card className="gap-4 px-6">
            <CheckList items={[...docs.crossChain.points, docs.crossChain.feePoint(fee)]} />
          </Card>
        </Section>

        <Section id="fee" title={docs.sections.fee} intro={docs.fee.intro(fee)}>
          <div className="grid gap-6 *:min-w-0 lg:grid-cols-[1.25fr_1fr]">
            <Card className="gap-5 px-6">
              <CardTitleLine>{docs.fee.splitTitle(EXAMPLE_TRADE_BNB)}</CardTitleLine>
              <FeeSplitChart split={exampleSplit} labels={docs.fee} />
              <p className="text-sm font-semibold text-muted-foreground">{docs.fee.splitNote}</p>
            </Card>
            <Card className="gap-5 px-6">
              <CardTitleLine>{docs.fee.howTitle}</CardTitleLine>
              <ul className="space-y-4">
                {docs.fee.routes.map((route) => (
                  <li key={route.pair} className="space-y-1">
                    <p className="font-extrabold">{route.pair}</p>
                    <p className="font-semibold text-muted-foreground">{route.body(fee)}</p>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </Section>

        <Section id="invite" title={docs.sections.invite} intro={docs.invite.intro}>
          <Card className="gap-5 px-6">
            <CardTitleLine>{docs.invite.tiersTitle}</CardTitleLine>
            <TierChart tiers={tiers} describe={docs.invite.shareOfFee} />
            <p className="text-sm font-semibold text-muted-foreground">{docs.invite.tiersNote}</p>
          </Card>
          <Card className="gap-5 px-6">
            <CardTitleLine>{docs.invite.levelsTitle}</CardTitleLine>
            <InviteChain copy={docs.invite} settings={settings} />
          </Card>
          <Card className="gap-3 px-6">
            <CardTitleLine>{docs.invite.codeTitle}</CardTitleLine>
            <p className="font-semibold text-muted-foreground">{docs.invite.codeBody}</p>
          </Card>
          <Card className="gap-4 px-6">
            <CardTitleLine>{docs.invite.rulesTitle}</CardTitleLine>
            <CheckList items={docs.invite.rules} />
          </Card>
        </Section>

        <Section id="giveBack" title={docs.sections.giveBack} intro={docs.giveBack.intro}>
          <div className="grid gap-6 *:min-w-0 lg:grid-cols-2">
            <Card className="gap-4 px-6">
              <CardTitleLine>{docs.giveBack.howTitle}</CardTitleLine>
              <ol className="space-y-3">
                {docs.giveBack.steps.map((step, index) => (
                  <li key={step} className="flex gap-3 font-semibold">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-black text-primary-foreground">
                      {index + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
            </Card>
            <Card className="gap-4 px-6">
              <CardTitleLine>{docs.giveBack.exampleTitle}</CardTitleLine>
              <GiveBackExample copy={docs.giveBack} tierNames={tierNames} settings={settings} />
            </Card>
          </div>
          <Card className="gap-3 px-6">
            <CardTitleLine>{docs.giveBack.whyTitle}</CardTitleLine>
            <p className="font-semibold text-muted-foreground">{docs.giveBack.whyBody}</p>
          </Card>
        </Section>

        <Section id="calculator" title={docs.sections.calculator} intro={docs.calculator.intro}>
          <EarningsCalculator copy={docs.calculator} tierNames={tierNames} settings={settings} />
        </Section>

        <Section id="protection" title={docs.sections.protection} intro={docs.protection.intro}>
          <div className="grid gap-6 *:min-w-0 lg:grid-cols-3">
            <Card className="gap-3 px-6">
              <CardTitleLine>{docs.protection.slippage.title}</CardTitleLine>
              <p className="font-semibold text-muted-foreground">{docs.protection.slippage.body(formatBps(DEFAULT_SLIPPAGE_BPS))}</p>
            </Card>
            <Card className="gap-4 px-6">
              <CardTitleLine>{docs.protection.impact.title}</CardTitleLine>
              <p className="font-semibold text-muted-foreground">{docs.protection.impact.body}</p>
              <ImpactZones zones={docs.protection.impact.zones} />
            </Card>
            <Card className="gap-4 px-6">
              <CardTitleLine>{docs.protection.honeypot.title}</CardTitleLine>
              <p className="font-semibold text-muted-foreground">{docs.protection.honeypot.body}</p>
              <ul className="space-y-2">
                {docs.protection.honeypot.results.map((result) => (
                  <li key={result.label} className="rounded-xl bg-muted/60 px-3 py-2">
                    <span className="font-extrabold">{result.label}</span>
                    <span className="block text-sm font-semibold text-muted-foreground">{result.body}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </Section>

        <Section id="safety" title={docs.sections.safety}>
          <div className="grid gap-4 sm:grid-cols-2">
            {docs.safety.items.map((item) => (
              <Card key={item.title} size="sm" className="gap-2 px-4">
                <p className="flex items-center gap-2 text-base font-extrabold">
                  <Icon icon={CheckmarkCircle02Icon} className="size-5 shrink-0 text-primary" />
                  {item.title}
                </p>
                <p className="font-semibold text-muted-foreground">{typeof item.body === "string" ? item.body : item.body(formatBps(MAX_FEE_BPS))}</p>
              </Card>
            ))}
          </div>
          <Card className="gap-4 px-6">
            <CardTitleLine>{docs.safety.contractsTitle}</CardTitleLine>
            <ul className="space-y-3">
              <ContractRow label={docs.safety.router} address={CONTRACTS.router} />
              <ContractRow label={docs.safety.referral} address={CONTRACTS.referral} />
            </ul>
          </Card>
        </Section>

        <Section id="versions" title={docs.sections.versions}>
          <Card className="gap-4 px-6">
            <ul className="space-y-4">
              {docs.versions.map((entry) => (
                <li key={entry.version} className="flex flex-col gap-1 sm:flex-row sm:gap-4">
                  <span className="flex shrink-0 items-baseline gap-2 sm:w-44">
                    <span className="font-black">{entry.version}</span>
                    <span className="text-sm font-bold text-muted-foreground">{entry.date}</span>
                  </span>
                  <span className="font-semibold">{entry.body}</span>
                </li>
              ))}
            </ul>
          </Card>
        </Section>

        <Section id="faq" title={docs.sections.faq}>
          <div className="space-y-3">
            {docs.faq.map((entry) => (
              <details key={entry.question} className="group rounded-2xl border-2 bg-card px-5 py-4 shadow-[0px_4px_0px_0px_var(--border)]">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-extrabold select-none [&::-webkit-details-marker]:hidden">
                  {entry.question}
                  <Icon icon={ArrowDown01Icon} className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-3 font-semibold text-muted-foreground">{entry.answer}</p>
              </details>
            ))}
          </div>
        </Section>
      </div>
    </div>
  )
}
