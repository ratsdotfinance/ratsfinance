"use client"

import { Alert02Icon, ArrowDown01Icon, Search01Icon } from "@hugeicons/core-free-icons"
import { useState } from "react"
import { erc20Abi, getAddress, isAddress, type Address } from "viem"
import { bsc } from "viem/chains"
import { useReadContracts } from "wagmi"

import { Icon } from "@/components/icon"
import { TokenLogo } from "@/components/token-logo"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { BNB_PAY_CHAIN, coinAsLogoToken, PAY_CHAINS, type PayCoin } from "@/config/cross-chain"
import { importedToken, isSameToken, PINNED_TOKENS, type Token } from "@/config/tokens"
import { useT } from "@/i18n/i18n-provider"
import { useDexScreenerLogo, useTokenList, useTrendingTokens } from "@/lib/use-token-list"
import { cn } from "@/lib/utils"

// Only the first matches are drawn; typing narrows them.
const MAX_ROWS_SHOWN = 110

interface TokenSelectDialogProps {
  selected?: Token
  onSelect: (token: Token) => void
  pinnedTokens?: readonly Token[]
  payCoin?: PayCoin
  onSelectPayCoin?: (coin: PayCoin) => void
}

const CHAIN_CHOICES = [BNB_PAY_CHAIN, ...PAY_CHAINS]

function ChainList({ chainId, onChange }: { chainId: number; onChange: (chainId: number) => void }) {
  return (
    <div className="flex w-36 shrink-0 flex-col gap-1 border-r-2 pr-3">
      {CHAIN_CHOICES.map((chain) => (
        <button
          key={chain.id}
          type="button"
          aria-pressed={chain.id === chainId}
          onClick={() => onChange(chain.id)}
          className={cn(
            "flex w-full items-center gap-2 rounded-2xl border-2 border-transparent px-2 py-2 text-left text-sm font-extrabold transition-colors select-none hover:bg-muted active:bg-muted",
            chain.id === chainId && "border-primary/40 bg-accent hover:bg-accent"
          )}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={chain.logoUrl} alt="" aria-hidden className="size-7 shrink-0 rounded-full" />
          <span className="min-w-0 truncate">{chain.name}</span>
        </button>
      ))}
    </div>
  )
}

function ChainBadge({ chainId }: { chainId: number }) {
  const chain = PAY_CHAINS.find((payChain) => payChain.id === chainId)
  if (!chain) return null
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={chain.logoUrl} alt="" aria-hidden className="absolute -right-1 -bottom-1 size-3.5 rounded-full ring-2 ring-card" />
}

function withoutRepeats(tokens: readonly Token[]) {
  const seen = new Set<string>()
  return tokens.filter((token) => {
    const key = token.address.toLowerCase()
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

function matchesSearch(token: Token, query: string) {
  const needle = query.trim().toLowerCase()
  return [token.symbol, token.name, token.address].some((field) => field.toLowerCase().includes(needle))
}

function TokenRow({ token, isSelected, note, onPick }: { token: Token; isSelected: boolean; note?: string; onPick: () => void }) {
  return (
    <button
      type="button"
      onClick={onPick}
      className={cn(
        "flex w-full items-center gap-3 rounded-2xl border-2 border-transparent px-3 py-2.5 text-left transition-colors select-none hover:bg-muted active:bg-muted",
        isSelected && "border-primary/40 bg-accent hover:bg-accent"
      )}
    >
      <TokenLogo token={token} className="size-10" />
      <span className="min-w-0 flex-1">
        <span className="block font-extrabold">{token.symbol}</span>
        <span className="block truncate text-sm font-semibold text-muted-foreground">{token.name}</span>
        {note && (
          <span className="mt-1 flex items-center gap-1 text-xs font-bold text-destructive">
            <Icon icon={Alert02Icon} className="size-3.5 shrink-0" />
            {note}
          </span>
        )}
      </span>
    </button>
  )
}

function useTokenAtAddress(address?: Address) {
  const contract = { address, abi: erc20Abi } as const
  const { data, isLoading } = useReadContracts({
    allowFailure: false,
    contracts: [
      { ...contract, functionName: "symbol" },
      { ...contract, functionName: "name" },
      { ...contract, functionName: "decimals" },
    ],
    query: { enabled: Boolean(address) },
  })
  const logoUrl = useDexScreenerLogo(address)
  if (!address || !data) return { token: undefined, isLoading }
  const [symbol, name, decimals] = data
  return { token: importedToken(address, { symbol, name, decimals, logoUrl }), isLoading }
}

function PastedTokenResult({ address, selected, onPick }: { address: Address; selected: Token | undefined; onPick: (token: Token) => void }) {
  const t = useT().swap.tokenSelect
  const { token, isLoading } = useTokenAtAddress(address)
  if (isLoading) return <p className="py-8 text-center font-semibold text-muted-foreground">{t.lookingUp}</p>
  if (!token) return <p className="py-8 text-center font-semibold text-muted-foreground">{t.notAToken}</p>
  return <TokenRow token={token} isSelected={selected !== undefined && isSameToken(token, selected)} note={t.imported} onPick={() => onPick(token)} />
}

export function TokenSelectDialog({ selected, onSelect, pinnedTokens = PINNED_TOKENS, payCoin, onSelectPayCoin }: TokenSelectDialogProps) {
  const t = useT().swap.tokenSelect
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [chainId, setChainId] = useState<number>(payCoin?.chainId ?? bsc.id)
  const chainCoins = PAY_CHAINS.find((chain) => chain.id === chainId)?.coins
  const allTokens = useTokenList()
  const trendingTokens = useTrendingTokens() ?? []
  const trimmedQuery = query.trim()
  // Nothing typed: the pinned tokens, then what is trending. Typing searches everything.
  const candidates = trimmedQuery === "" ? [...pinnedTokens, ...trendingTokens] : [...trendingTokens, ...allTokens]
  const visibleTokens = withoutRepeats(candidates)
    .filter((token) => matchesSearch(token, query))
    .slice(0, MAX_ROWS_SHOWN)
  const pastedAddress = visibleTokens.length === 0 && isAddress(trimmedQuery) ? getAddress(trimmedQuery) : undefined

  function pick(token: Token) {
    onSelect(token)
    setIsOpen(false)
    setQuery("")
  }

  function pickPayCoin(coin: PayCoin) {
    onSelectPayCoin?.(coin)
    setIsOpen(false)
  }

  const shownToken = payCoin ? coinAsLogoToken(payCoin) : selected

  const tokenPanel = chainCoins ? (
    <div className="-mx-2 space-y-1 px-2">
      {chainCoins.map((coin) => (
        <TokenRow
          key={coin.currency}
          token={coinAsLogoToken(coin)}
          isSelected={payCoin?.chainId === coin.chainId && payCoin.currency === coin.currency}
          onPick={() => pickPayCoin(coin)}
        />
      ))}
    </div>
  ) : (
    <>
      <InputGroup>
        <InputGroupAddon>
          <Icon icon={Search01Icon} />
        </InputGroupAddon>
        <InputGroupInput
          autoFocus
          enterKeyHint="search"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder={t.search}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </InputGroup>
      <div className="-mx-2 max-h-[min(24rem,50dvh)] space-y-1 overflow-y-auto overscroll-contain px-2">
        {visibleTokens.map((token) => (
          <TokenRow key={token.address} token={token} isSelected={!payCoin && selected !== undefined && isSameToken(token, selected)} onPick={() => pick(token)} />
        ))}
        {pastedAddress && <PastedTokenResult address={pastedAddress} selected={selected} onPick={pick} />}
        {visibleTokens.length === 0 && !pastedAddress && <p className="py-8 text-center font-semibold text-muted-foreground">{t.empty}</p>}
      </div>
    </>
  )

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(nextIsOpen) => {
        if (nextIsOpen) setChainId(payCoin?.chainId ?? bsc.id)
        setIsOpen(nextIsOpen)
      }}
    >
      <DialogTrigger render={<Button variant="outline" className="h-11 shrink-0 gap-2 px-2 pr-3 text-foreground normal-case hover:text-foreground" />}>
        {shownToken ? (
          <>
            <span className="relative shrink-0">
              <TokenLogo token={shownToken} className="size-7" />
              {payCoin && <ChainBadge chainId={payCoin.chainId} />}
            </span>
            <span className="max-w-24 truncate">{shownToken.symbol}</span>
          </>
        ) : (
          <span className="pl-1">{t.title}</span>
        )}
        <Icon icon={ArrowDown01Icon} className="text-muted-foreground" />
      </DialogTrigger>
      <DialogContent className={cn("gap-4", onSelectPayCoin && "sm:max-w-lg")}>
        <DialogHeader>
          <DialogTitle>{t.title}</DialogTitle>
        </DialogHeader>
        {onSelectPayCoin ? (
          <div className="flex min-h-[calc(min(24rem,50dvh)+3.75rem)] min-w-0 gap-3">
            <ChainList chainId={chainId} onChange={setChainId} />
            <div className="min-w-0 flex-1 space-y-3">{tokenPanel}</div>
          </div>
        ) : (
          tokenPanel
        )}
      </DialogContent>
    </Dialog>
  )
}
