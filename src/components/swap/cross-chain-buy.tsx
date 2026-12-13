"use client"

import { ArrowUpRight01Icon, Cancel01Icon, Loading03Icon, PencilEdit02Icon, Tick02Icon, Undo02Icon } from "@hugeicons/core-free-icons"
import { useConnectModal } from "@rainbow-me/rainbowkit"
import { useWallet } from "@solana/wallet-adapter-react"
import { useEffect, useState, type ReactNode } from "react"
import { formatUnits, getAddress, isAddress, isAddressEqual, type Address } from "viem"
import { useAccount } from "wagmi"

import { Icon } from "@/components/icon"
import { ConnectWalletButton, SolanaWalletList } from "@/components/layout/connect-wallet-button"
import { HoneypotWarning } from "@/components/swap/honeypot-warning"
import { ImpactConfirmDialog } from "@/components/swap/impact-confirm-dialog"
import { PriceImpactWarning } from "@/components/swap/price-impact-warning"
import { InfoRow } from "@/components/swap/swap-info"
import { TokenAmountPanel } from "@/components/swap/token-amount-panel"
import { TokenLogo } from "@/components/token-logo"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { Skeleton } from "@/components/ui/skeleton"
import { coinAsLogoToken, payChainOf, SOLANA_CHAIN_ID, type PayCoin } from "@/config/cross-chain"
import type { Token } from "@/config/tokens"
import { useT } from "@/i18n/i18n-provider"
import { formatCompact, formatDisplayAmount, formatTokenAmount, formatUsd, parseAmountInput, shortAddress } from "@/lib/format"
import { IMPACT_TOO_HIGH_ERROR_CODE, isHighPriceImpact, needsTypedConfirmation } from "@/lib/price-impact"
import { QuoteRequestError } from "@/lib/swap-api"
import { isHoneypot } from "@/lib/token-safety"
import { cn } from "@/lib/utils"
import {
  fetchExecutableCrossChainQuote,
  useCrossChainBuy,
  useCrossChainQuote,
  usePayCoinBalance,
  usePayerAddress,
  type BridgeOrder,
  type BridgeStage,
} from "@/lib/use-cross-chain-buy"
import { useDebouncedValue } from "@/lib/use-debounced-value"
import { useSwapsBlockedReason } from "@/lib/use-swaps-blocked-reason"
import { useSwapsLive } from "@/lib/use-swap-quote"
import { useTokenBalance } from "@/lib/use-token-balance"
import { useTokenSafety } from "@/lib/use-token-safety"

const QUOTE_DEBOUNCE_MS = 400

interface CrossChainBuyProps {
  payCoin: PayCoin
  slippageBps: number
  paySelect: ReactNode
  receiveToken: Token
  receiveSelect: ReactNode
}

interface ButtonState {
  label: string
  onClick?: () => void
  isDangerous?: boolean
}

function SolanaConnectButton() {
  const t = useT().swap
  const [isOpen, setIsOpen] = useState(false)

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger render={<Button size="lg" className="w-full" />}>{t.action.connectSolana}</DialogTrigger>
      <DialogContent className="gap-4">
        <DialogHeader>
          <DialogTitle>{t.tokenSelect.solanaWalletTitle}</DialogTitle>
        </DialogHeader>
        <SolanaWalletList onPicked={() => setIsOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}

type StepState = "pending" | "active" | "done" | "refunded"

const STEP_ORDER: readonly BridgeStage[] = ["confirm", "sent", "arriving"]
const SECONDS_PER_MINUTE = 60
const MS_PER_SECOND = 1000

interface BridgeStatusCardProps {
  order: BridgeOrder
  payCoin: PayCoin
  payAmount: string
  receiveToken: Token
  receiveAmount: string
  onClose: () => void
}

function formatElapsed(seconds: number) {
  const minutes = Math.floor(seconds / SECONDS_PER_MINUTE)
  return `${minutes}:${String(seconds % SECONDS_PER_MINUTE).padStart(2, "0")}`
}

function stepStateOf(step: BridgeStage, stage: BridgeStage): StepState {
  if (stage === "refunded") return step === "arriving" ? "refunded" : "done"
  if (stage === "done") return "done"
  const stepIndex = STEP_ORDER.indexOf(step)
  const stageIndex = STEP_ORDER.indexOf(stage)
  if (stepIndex < stageIndex) return "done"
  return stepIndex === stageIndex ? "active" : "pending"
}

function StepIcon({ state }: { state: StepState }) {
  return (
    <span
      className={cn(
        "relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full border-2",
        state === "pending" && "bg-muted",
        state === "active" && "border-primary bg-accent text-primary",
        state === "done" && "border-primary bg-primary text-primary-foreground",
        state === "refunded" && "border-destructive bg-destructive text-white"
      )}
    >
      {state === "active" && <Icon icon={Loading03Icon} className="size-4 animate-spin" />}
      {state === "done" && <Icon icon={Tick02Icon} className="size-4" />}
      {state === "refunded" && <Icon icon={Undo02Icon} className="size-4" />}
    </span>
  )
}

function StatusStep({ state, label, txUrl, isLast }: { state: StepState; label: string; txUrl?: string; isLast?: boolean }) {
  const viewLabel = useT().swap.toast.viewTx
  return (
    <li className="relative flex gap-3 pb-5 last:pb-0">
      {!isLast && <span aria-hidden className={cn("absolute top-8 left-[15px] h-[calc(100%-2rem)] w-0.5", state === "done" ? "bg-primary" : "bg-border")} />}
      <StepIcon state={state} />
      <div className="flex min-h-8 min-w-0 flex-1 items-center justify-between gap-2">
        <span className={cn("truncate font-extrabold", state === "pending" && "text-muted-foreground")}>{label}</span>
        {txUrl && (
          <a href={txUrl} target="_blank" rel="noopener" className="flex shrink-0 items-center gap-0.5 text-sm font-extrabold text-primary hover:underline">
            {viewLabel}
            <Icon icon={ArrowUpRight01Icon} className="size-4" />
          </a>
        )}
      </div>
    </li>
  )
}

function BridgeStatusCard({ order, payCoin, payAmount, receiveToken, receiveAmount, onClose }: BridgeStatusCardProps) {
  const t = useT().swap.bridgeStatus
  const { stage, startedAt, sourceTxUrl, destinationTxUrl } = order
  const payChainName = payChainOf(payCoin.chainId).name
  const isFinished = stage === "done" || stage === "refunded"
  const [now, setNow] = useState(() => Date.now())
  const elapsedSeconds = Math.max(0, Math.floor((now - startedAt) / MS_PER_SECOND))

  useEffect(() => {
    if (isFinished) return
    const timer = setInterval(() => setNow(Date.now()), MS_PER_SECOND)
    return () => clearInterval(timer)
  }, [isFinished])
  const arrivalLabel = stage === "refunded" ? t.refunded(payChainName) : stage === "done" ? t.arrived : t.arriving

  return (
    <div className="min-w-0 space-y-5">
      <div className="flex items-center gap-3 rounded-2xl border-2 bg-muted/60 p-3">
        <div className="flex shrink-0 -space-x-3">
          <TokenLogo token={coinAsLogoToken(payCoin)} className="size-10 ring-2 ring-card" />
          <TokenLogo token={receiveToken} className="size-10 ring-2 ring-card" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-black tabular-nums">
            {receiveAmount} {receiveToken.symbol}
          </p>
          <p className="truncate text-sm font-semibold text-muted-foreground tabular-nums">
            {payAmount} {payCoin.symbol} · {payChainName}
          </p>
        </div>
        <span className="shrink-0 text-sm font-extrabold text-muted-foreground tabular-nums">{formatElapsed(elapsedSeconds)}</span>
      </div>

      <ol>
        <StatusStep state={stepStateOf("confirm", stage)} label={t.confirm} />
        <StatusStep state={stepStateOf("sent", stage)} label={t.sentFrom(payChainName)} txUrl={sourceTxUrl} />
        <StatusStep state={stepStateOf("arriving", stage)} label={arrivalLabel} txUrl={destinationTxUrl} isLast />
      </ol>

      {isFinished && (
        <Button size="lg" variant={stage === "refunded" ? "outline" : "default"} className="w-full" onClick={onClose}>
          {t.done}
        </Button>
      )}
    </div>
  )
}

interface SendToProps {
  walletAddress?: Address
  address: string
  onAddressChange: (address: string) => void
}

function SendTo({ walletAddress, address, onAddressChange }: SendToProps) {
  const t = useT()
  const { openConnectModal } = useConnectModal()
  const [isPasting, setIsPasting] = useState(address !== "")
  const isValidAddress = isAddress(address)

  function clear() {
    onAddressChange("")
    setIsPasting(false)
  }

  const clearButton = (
    <InputGroupButton size="icon-xs" aria-label={t.swap.clearAddress} onClick={clear}>
      <Icon icon={Cancel01Icon} />
    </InputGroupButton>
  )

  function addressBox(shownAddress: Address, action: ReactNode) {
    return (
      <InputGroup>
        <span className="min-w-0 flex-1 truncate pl-3.5 text-[13px] font-bold tracking-tight tabular-nums">
          <span className="sm:hidden">{shortAddress(shownAddress)}</span>
          <span className="hidden sm:inline">{shownAddress}</span>
        </span>
        <InputGroupAddon align="inline-end">{action}</InputGroupAddon>
      </InputGroup>
    )
  }

  function choice() {
    if (!isPasting && walletAddress) {
      return addressBox(
        walletAddress,
        <InputGroupButton size="icon-xs" aria-label={t.swap.editAddress} onClick={() => setIsPasting(true)}>
          <Icon icon={PencilEdit02Icon} />
        </InputGroupButton>
      )
    }
    if (!isPasting) {
      return (
        <div className="grid grid-cols-2 gap-2">
          <Button size="xs" variant="outline" onClick={openConnectModal}>
            {t.wallet.connect}
          </Button>
          <Button size="xs" variant="outline" onClick={() => setIsPasting(true)}>
            {t.swap.pasteAddress}
          </Button>
        </div>
      )
    }
    if (isValidAddress) return addressBox(getAddress(address), clearButton)
    return (
      <InputGroup>
        <InputGroupInput
          autoFocus
          aria-label={t.swap.pasteAddress}
          aria-invalid={address !== ""}
          placeholder={t.swap.pasteAddress}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          value={address}
          onChange={(event) => onAddressChange(event.target.value.trim())}
        />
        <InputGroupAddon align="inline-end">{clearButton}</InputGroupAddon>
      </InputGroup>
    )
  }

  return (
    <div className="mt-3 border-t-2 border-dashed pt-3">
      <span className="mb-2 block text-xs font-extrabold tracking-[0.053em] text-muted-foreground uppercase">{t.swap.sendTo}</span>
      {choice()}
    </div>
  )
}

export function CrossChainBuy({ payCoin, slippageBps, paySelect, receiveToken, receiveSelect }: CrossChainBuyProps) {
  const t = useT()
  const labels = t.swap.action
  const { address: trader, isConnected } = useAccount()
  const solana = useWallet()
  const isLive = useSwapsLive()
  const blockedReason = useSwapsBlockedReason()
  const payer = usePayerAddress(payCoin)
  const [amountInput, setAmountInput] = useState("")
  const [typedRecipient, setTypedRecipient] = useState("")
  const [isConfirmingImpact, setIsConfirmingImpact] = useState(false)
  const [isOrderOpen, setIsOrderOpen] = useState(false)
  const [orderAmounts, setOrderAmounts] = useState({ pay: "", receive: "" })
  const isPayingFromSolana = payCoin.chainId === SOLANA_CHAIN_ID
  const typedAddress = isAddress(typedRecipient) ? getAddress(typedRecipient) : undefined
  const recipient = typedAddress ?? trader

  const amountIn = parseAmountInput(amountInput, payCoin.decimals)
  const hasAmount = amountIn > BigInt(0)
  const quotedAmountIn = useDebouncedValue(amountIn, QUOTE_DEBOUNCE_MS)
  const quoteParams = { coin: payCoin, amountIn: quotedAmountIn, payer, trader: recipient, tokenOut: receiveToken.address, slippageBps }
  const quoteQuery = useCrossChainQuote({ ...quoteParams, enabled: isLive === true })
  const balanceQuery = usePayCoinBalance(payCoin, payer)
  const receiveBalance = useTokenBalance(receiveToken, recipient)
  const balance = balanceQuery.data

  const quote = hasAmount ? quoteQuery.data : undefined
  const safety = useTokenSafety(receiveToken, quote?.outputRisk)
  const isOutputStale = quotedAmountIn !== amountIn || quoteQuery.isFetching
  const isQuoteForThisInput =
    quote !== undefined &&
    !isOutputStale &&
    recipient !== undefined &&
    isAddressEqual(quote.trader, recipient) &&
    isAddressEqual(quote.tokenOut, receiveToken.address)
  const hasQuoteFailed = quoteQuery.isError && !quoteQuery.isFetching
  const isQuoting = hasAmount && !quote && !hasQuoteFailed
  const quoteFailure =
    quoteQuery.error instanceof QuoteRequestError && quoteQuery.error.code === IMPACT_TOO_HIGH_ERROR_CODE ? labels.impactTooHigh : labels.quoteFailed

  async function refreshQuote() {
    if (!payer || !recipient) throw new Error("Connect your wallet first")
    return fetchExecutableCrossChainQuote({ ...quoteParams, payer, trader: recipient })
  }

  function handleBought() {
    setAmountInput("")
    void balanceQuery.refetch()
    void receiveBalance.refetch()
  }

  const purchase = useCrossChainBuy({
    coin: payCoin,
    quote,
    refreshQuote,
    onBought: handleBought,
  })

  function startBuy() {
    const receive = quote ? formatCompact(Number(formatUnits(quote.amountOut, receiveToken.decimals))) : ""
    setOrderAmounts({ pay: amountInput, receive })
    setIsOrderOpen(true)
    void purchase.buy()
  }

  function fillPercent(percent: number) {
    if (balance === undefined) return
    const spendable = balance > payCoin.gasReserve ? balance - payCoin.gasReserve : BigInt(0)
    setAmountInput(formatUnits((spendable * BigInt(percent)) / BigInt(100), payCoin.decimals))
  }

  function resolveState(): ButtonState {
    if (blockedReason) return { label: t.common[blockedReason] }
    if (purchase.step === "paying") return { label: labels.paying }
    if (purchase.step === "bridging") return { label: labels.bridging }
    if (!hasAmount) return { label: labels.enterAmount }
    if (balance !== undefined && balance < amountIn) return { label: labels.insufficient(payCoin.symbol) }
    if (hasQuoteFailed) return { label: quoteFailure }
    if (!quote || !isQuoteForThisInput) return { label: labels.findingPrice }
    if (needsTypedConfirmation(quote.priceImpact)) return { label: labels.swapAnyway, onClick: () => setIsConfirmingImpact(true), isDangerous: true }
    if (isHoneypot(safety) || isHighPriceImpact(quote.priceImpact)) return { label: labels.swapAnyway, onClick: startBuy, isDangerous: true }
    return { label: labels.swap, onClick: startBuy }
  }

  function actionButton() {
    if (!isPayingFromSolana && !isConnected) return <ConnectWalletButton size="lg" className="w-full" />
    if (isPayingFromSolana && !solana.publicKey) return <SolanaConnectButton />
    if (!recipient) {
      return (
        <Button size="lg" className="w-full" disabled>
          {labels.chooseRecipient}
        </Button>
      )
    }

    const { label, onClick, isDangerous } = resolveState()
    return (
      <Button size="lg" variant={isDangerous ? "destructive" : "default"} className="w-full" disabled={!onClick} onClick={onClick}>
        {label}
      </Button>
    )
  }

  const loading = <Skeleton className="h-4 w-24 rounded-md" />
  const noQuoteValue = isQuoting ? loading : t.common.notAvailable
  const rate = quote ? Number(formatUnits(quote.amountOut, receiveToken.decimals)) / Number(formatUnits(quotedAmountIn, payCoin.decimals)) : undefined

  return (
    <>
      <div className="relative space-y-2">
        <TokenAmountPanel
          label={t.swap.youPay}
          amount={amountInput}
          onAmountChange={setAmountInput}
          tokenSelect={paySelect}
          balanceLabel={balance === undefined ? undefined : t.swap.balance(formatTokenAmount(balance, payCoin.decimals))}
          onFillPercent={fillPercent}
          maxLabel={t.swap.max}
        />
        <TokenAmountPanel
          label={t.swap.youReceive}
          amount={quote ? formatTokenAmount(quote.amountOut, receiveToken.decimals) : ""}
          isLoading={quote !== undefined && isOutputStale}
          tokenSelect={receiveSelect}
          balanceLabel={receiveBalance.balance === undefined ? undefined : t.swap.balance(formatTokenAmount(receiveBalance.balance, receiveToken.decimals))}
          footer={<SendTo walletAddress={trader} address={typedRecipient} onAddressChange={setTypedRecipient} />}
        />
      </div>

      <div className="space-y-2.5 rounded-2xl border-2 border-dashed p-4 text-sm">
        {hasAmount && (
          <>
            <InfoRow label={t.swap.info.rate}>{rate ? `1 ${payCoin.symbol} ≈ ${formatDisplayAmount(rate)} ${receiveToken.symbol}` : noQuoteValue}</InfoRow>
            <InfoRow label={t.swap.info.minReceived}>
              {quote ? `${formatTokenAmount(quote.minAmountOut, receiveToken.decimals)} ${receiveToken.symbol}` : noQuoteValue}
            </InfoRow>
            <InfoRow label={t.swap.info.bridgeFee}>{quote ? formatUsd(quote.relayFeeUsd) : noQuoteValue}</InfoRow>
            <InfoRow label={t.swap.info.arrival}>{quote ? t.swap.info.arrivesIn(quote.timeEstimateSeconds) : noQuoteValue}</InfoRow>
          </>
        )}
      </div>

      <HoneypotWarning token={receiveToken} safety={safety} />
      <PriceImpactWarning priceImpact={quote?.priceImpact} />

      {actionButton()}
      {quote && needsTypedConfirmation(quote.priceImpact) && (
        <ImpactConfirmDialog isOpen={isConfirmingImpact} priceImpact={quote.priceImpact} onClose={() => setIsConfirmingImpact(false)} onConfirm={startBuy} />
      )}
      <Dialog open={isOrderOpen && purchase.order !== undefined} onOpenChange={setIsOrderOpen}>
        <DialogContent className="gap-4">
          <DialogHeader>
            <DialogTitle>{t.swap.bridgeStatus.title}</DialogTitle>
          </DialogHeader>
          {purchase.order && (
            <BridgeStatusCard
              order={purchase.order}
              payCoin={payCoin}
              payAmount={orderAmounts.pay}
              receiveToken={receiveToken}
              receiveAmount={orderAmounts.receive}
              onClose={() => setIsOrderOpen(false)}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
