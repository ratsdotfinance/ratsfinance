"use client"

import { LinkSquare02Icon, TransactionHistoryIcon } from "@hugeicons/core-free-icons"
import { useQuery } from "@tanstack/react-query"
import { useState } from "react"
import type { Address, Hex } from "viem"
import { useAccount } from "wagmi"

import { Icon } from "@/components/icon"
import { ConnectWalletButton } from "@/components/layout/connect-wallet-button"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { EXPLORER_TX_URL } from "@/config/contracts"
import { localeTag } from "@/i18n/config"
import { useLocale, useT } from "@/i18n/i18n-provider"
import { formatDate, formatTokenAmount } from "@/lib/format"
import { cn } from "@/lib/utils"

interface Coin {
  address: Address
  symbol: string
  decimals: number
}

interface LiquidityHistoryEntry {
  activity: "created" | "added" | "removed"
  txHash: Hex
  at: string
  token: Coin
  base: Coin
  amountToken: string
  amountBase: string
}

const HISTORY_ENDPOINT = "/api/liquidity/history"

async function fetchHistory(wallet: Address): Promise<LiquidityHistoryEntry[]> {
  const response = await fetch(`${HISTORY_ENDPOINT}?wallet=${wallet}`)
  if (!response.ok) throw new Error(`Liquidity history request failed (${response.status})`)
  return response.json()
}

function HistoryRow({ entry }: { entry: LiquidityHistoryEntry }) {
  const t = useT().liquidity.history
  const locale = useLocale()
  const amountBase = `${formatTokenAmount(BigInt(entry.amountBase), entry.base.decimals)} ${entry.base.symbol}`
  const amountToken = `${formatTokenAmount(BigInt(entry.amountToken), entry.token.decimals)} ${entry.token.symbol}`
  const time = new Date(entry.at).toLocaleTimeString(localeTag(locale), { hour: "2-digit", minute: "2-digit" })
  return (
    <a
      href={`${EXPLORER_TX_URL}/${entry.txHash}`}
      target="_blank"
      rel="noreferrer"
      className="flex items-center gap-3 rounded-2xl border-2 px-3 py-2.5 transition-colors hover:bg-muted active:bg-muted"
    >
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className={cn("text-sm font-extrabold", entry.activity === "removed" ? "text-destructive" : "text-primary")}>{t.activities[entry.activity]}</span>
          <span className="text-xs font-semibold text-muted-foreground">
            {formatDate(entry.at, locale)} {time}
          </span>
        </span>
        <span className="block truncate text-sm font-bold tabular-nums">
          {amountBase} + {amountToken}
        </span>
      </span>
      <Icon icon={LinkSquare02Icon} className="size-4 shrink-0 text-muted-foreground" />
    </a>
  )
}

function HistoryList({ wallet }: { wallet: Address }) {
  const t = useT().liquidity.history
  const { data, isError } = useQuery({ queryKey: ["liquidity-history", wallet], queryFn: () => fetchHistory(wallet) })
  if (isError) return <p className="py-8 text-center font-semibold text-muted-foreground">{t.failed}</p>
  if (!data) return <p className="py-8 text-center font-semibold text-muted-foreground">{t.loading}</p>
  if (data.length === 0) return <p className="py-8 text-center font-semibold text-muted-foreground">{t.empty}</p>
  return (
    <div className="-mx-2 max-h-[min(28rem,60dvh)] space-y-2 overflow-y-auto overscroll-contain px-2">
      {data.map((entry) => (
        <HistoryRow key={entry.txHash + entry.activity} entry={entry} />
      ))}
    </div>
  )
}

export function LiquidityHistoryDialog() {
  const t = useT().liquidity.history
  const { address } = useAccount()
  const [isOpen, setIsOpen] = useState(false)
  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger render={<Button variant="ghost" size="icon-sm" aria-label={t.title} className="text-muted-foreground" />}>
        <Icon icon={TransactionHistoryIcon} className="size-5" />
      </DialogTrigger>
      <DialogContent className="gap-4">
        <DialogHeader>
          <DialogTitle>{t.title}</DialogTitle>
        </DialogHeader>
        {address ? isOpen && <HistoryList wallet={address} /> : <ConnectWalletButton size="lg" className="w-full" />}
      </DialogContent>
    </Dialog>
  )
}
