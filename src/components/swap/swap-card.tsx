"use client"

import { ArrowUpDownIcon } from "@hugeicons/core-free-icons"
import { useWallet } from "@solana/wallet-adapter-react"
import { useState } from "react"
import { formatUnits, parseEther } from "viem"
import { bsc } from "viem/chains"
import { useAccount } from "wagmi"

import { Icon } from "@/components/icon"
import { LiquiditySettingsDialog, slippageBpsOf, useGasPrices, type GasSpeed, type LiquiditySettings, type Slippage } from "@/components/liquidity/liquidity-settings"
import { CrossChainBuy } from "@/components/swap/cross-chain-buy"
import { HoneypotWarning } from "@/components/swap/honeypot-warning"
import { PriceImpactWarning } from "@/components/swap/price-impact-warning"
import { FrenzyClaimCodeBanner, ReferralBanner } from "@/components/swap/referral-banner"
import { SwapActionButton } from "@/components/swap/swap-action-button"
import { SwapInfo } from "@/components/swap/swap-info"
import { TokenAmountPanel } from "@/components/swap/token-amount-panel"
import { TokenSelectDialog } from "@/components/swap/token-select-dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { EVM_NATIVE_CURRENCY, PAY_CHAINS, SOLANA_CHAIN_ID, SOLANA_NATIVE_CURRENCY, type PayCoin } from "@/config/cross-chain"
import { BNB_TOKEN, DEFAULT_SWAP_PAIR, isNativeToken, isSameToken, type Token } from "@/config/tokens"
import { useT } from "@/i18n/i18n-provider"
import type { AggregatorId } from "@/lib/aggregators"
import { formatTokenAmount, parseAmountInput } from "@/lib/format"
import { chooseRoute } from "@/lib/swap-api"
import { isHoneypot } from "@/lib/token-safety"
import { useAcceptedInvite } from "@/lib/use-accepted-invite"
import { useMevProtection } from "@/lib/use-mev-protection"
import { useDebouncedValue } from "@/lib/use-debounced-value"
import { fetchExecutableSwapRoutes, useSwapRoutes, useSwapsLive } from "@/lib/use-swap-quote"
import { useTokenBalance } from "@/lib/use-token-balance"
import { useTokenSafety } from "@/lib/use-token-safety"

const QUOTE_DEBOUNCE_MS = 400
// The balance buttons on BNB leave this much behind so the swap can still pay for gas.
const BNB_GAS_RESERVE = parseEther("0.002")

function spendableBalance(token: Token, balance: bigint) {
  if (!isNativeToken(token)) return balance
  return balance > BNB_GAS_RESERVE ? balance - BNB_GAS_RESERVE : BigInt(0)
}

function nativePayCoinOf(chainId: number) {
  const chain = PAY_CHAINS.find((payChain) => payChain.id === chainId)
  return chain?.coins.find((coin) => coin.currency === EVM_NATIVE_CURRENCY || coin.currency === SOLANA_NATIVE_CURRENCY)
}

export function SwapCard() {
  const t = useT()
  const { address, chainId: walletChainId } = useAccount()
  const solanaAddress = useWallet().publicKey?.toBase58()
  const isLive = useSwapsLive()
  const inviteRef = useAcceptedInvite()
  const mevProtection = useMevProtection()
  const gasPrices = useGasPrices()
  const [fromToken, setFromToken] = useState<Token>(DEFAULT_SWAP_PAIR.from)
  const [toToken, setToToken] = useState<Token>(DEFAULT_SWAP_PAIR.to)
  const [payCoin, setPayCoin] = useState<PayCoin>()
  const [amountInput, setAmountInput] = useState("")
  const [gasSpeed, setGasSpeed] = useState<GasSpeed>("default")
  const [slippage, setSlippage] = useState<Slippage>("auto")
  const [isExactApproval, setIsExactApproval] = useState(false)
  const [preferredAggregator, setPreferredAggregator] = useState<AggregatorId>()
  const [followedWalletChainId, setFollowedWalletChainId] = useState(walletChainId)
  const [followedSolanaAddress, setFollowedSolanaAddress] = useState(solanaAddress)

  if (walletChainId !== followedWalletChainId) {
    setFollowedWalletChainId(walletChainId)
    if (walletChainId === bsc.id && payCoin) selectFrom(BNB_TOKEN)
    const walletChainCoin = walletChainId === undefined ? undefined : nativePayCoinOf(walletChainId)
    if (walletChainCoin) selectPayCoin(walletChainCoin)
  }
  if (solanaAddress !== followedSolanaAddress) {
    setFollowedSolanaAddress(solanaAddress)
    const solanaCoin = nativePayCoinOf(SOLANA_CHAIN_ID)
    if (solanaAddress && solanaCoin) selectPayCoin(solanaCoin)
  }

  const settings: LiquiditySettings = { gasSpeed, slippage, isMevProtected: mevProtection.isOn }
  const slippageBps = slippageBpsOf(slippage)

  function changeSettings(next: LiquiditySettings) {
    setGasSpeed(next.gasSpeed)
    setSlippage(next.slippage)
    if (next.isMevProtected !== mevProtection.isOn) mevProtection.setIsOn(next.isMevProtected)
  }

  const amountIn = parseAmountInput(amountInput, fromToken.decimals)
  const hasAmount = amountIn > BigInt(0)
  const quotedAmountIn = useDebouncedValue(amountIn, QUOTE_DEBOUNCE_MS)
  const quoteParams = { fromToken, toToken, amountIn: quotedAmountIn, trader: address, slippageBps, inviteRef }
  const quoteQuery = useSwapRoutes({ ...quoteParams, enabled: isLive === true })
  const fromBalance = useTokenBalance(fromToken, address)
  const toBalance = useTokenBalance(toToken, address)

  const swapRoutes = hasAmount ? quoteQuery.data : undefined
  const quotedRoute = swapRoutes && chooseRoute(swapRoutes, preferredAggregator)
  const safety = useTokenSafety(toToken, swapRoutes?.routes.find((route) => route.outputRisk)?.outputRisk)
  const isOutputStale = quotedAmountIn !== amountIn || quoteQuery.isFetching
  const hasQuoteFailed = quoteQuery.isError && !quoteQuery.isFetching
  const isQuoting = isLive === true && hasAmount && !quotedRoute && !hasQuoteFailed

  function selectFrom(token: Token) {
    setPayCoin(undefined)
    if (isSameToken(token, toToken)) setToToken(fromToken)
    setFromToken(token)
  }

  function selectPayCoin(coin: PayCoin) {
    setPayCoin(coin)
    setAmountInput("")
  }

  function selectTo(token: Token) {
    if (isSameToken(token, fromToken)) setFromToken(toToken)
    setToToken(token)
  }

  function flipDirection() {
    setFromToken(toToken)
    setToToken(fromToken)
  }

  function fillPercent(percent: number) {
    if (fromBalance.balance === undefined) return
    const amount = (spendableBalance(fromToken, fromBalance.balance) * BigInt(percent)) / BigInt(100)
    setAmountInput(formatUnits(amount, fromToken.decimals))
  }

  function handleSwapped() {
    setAmountInput("")
    void fromBalance.refetch()
    void toBalance.refetch()
  }

  function balanceLabel(token: Token, balance?: bigint) {
    return balance === undefined ? undefined : t.swap.balance(formatTokenAmount(balance, token.decimals))
  }

  return (
    <div className="mx-auto w-full max-w-md space-y-4">
      <ReferralBanner invitedBy={inviteRef} />
      <FrenzyClaimCodeBanner invitedBy={inviteRef} />
      <Card>
        <CardHeader className="flex items-center justify-between">
          <CardTitle>{t.swap.title}</CardTitle>
          <LiquiditySettingsDialog
            settings={settings}
            gasPrices={gasPrices}
            onChange={changeSettings}
            exactApproval={{ isOn: isExactApproval, onChange: setIsExactApproval }}
          />
        </CardHeader>
        <CardContent className="space-y-4">
          {payCoin ? (
            <CrossChainBuy
              payCoin={payCoin}
              slippageBps={slippageBps}
              paySelect={<TokenSelectDialog selected={fromToken} onSelect={selectFrom} payCoin={payCoin} onSelectPayCoin={selectPayCoin} />}
              receiveToken={toToken}
              receiveSelect={<TokenSelectDialog selected={toToken} onSelect={selectTo} />}
            />
          ) : (
            <>
              <div className="relative space-y-2">
                <TokenAmountPanel
                  label={t.swap.youPay}
                  amount={amountInput}
                  onAmountChange={setAmountInput}
                  tokenSelect={<TokenSelectDialog selected={fromToken} onSelect={selectFrom} onSelectPayCoin={selectPayCoin} />}
                  balanceLabel={balanceLabel(fromToken, fromBalance.balance)}
                  onFillPercent={fillPercent}
                  maxLabel={t.swap.max}
                />
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label={t.swap.flip}
                  onClick={flipDirection}
                  // Centred with margins, not a translate: the button's press effect is itself a translate and would replace it.
                  className="absolute inset-0 z-10 m-auto rounded-xl bg-card"
                >
                  <Icon icon={ArrowUpDownIcon} className="size-5" />
                </Button>
                <TokenAmountPanel
                  label={t.swap.youReceive}
                  amount={quotedRoute ? formatTokenAmount(quotedRoute.expectedAmountOut, toToken.decimals) : ""}
                  isLoading={quotedRoute !== undefined && isOutputStale}
                  tokenSelect={<TokenSelectDialog selected={toToken} onSelect={selectTo} />}
                  balanceLabel={balanceLabel(toToken, toBalance.balance)}
                />
              </div>

              <SwapInfo
                swapRoutes={swapRoutes}
                quotedRoute={quotedRoute}
                preferredAggregator={preferredAggregator}
                fromToken={fromToken}
                toToken={toToken}
                safety={safety}
                hasAmount={hasAmount}
                isQuoting={isQuoting}
                onChooseAggregator={setPreferredAggregator}
              />
              <HoneypotWarning token={toToken} safety={safety} />
              <PriceImpactWarning priceImpact={quotedRoute?.priceImpact} />

              <SwapActionButton
                fromToken={fromToken}
                amountIn={amountIn}
                balance={fromBalance.balance}
                quoteQuery={quoteQuery}
                fetchExecutableRoutes={(trader) => fetchExecutableSwapRoutes({ ...quoteParams, trader })}
                preferredAggregator={preferredAggregator}
                isBuyingHoneypot={isHoneypot(safety)}
                isMevProtected={mevProtection.isOn}
                isExactApproval={isExactApproval}
                gasPrice={gasPrices[gasSpeed]}
                onSwapped={handleSwapped}
              />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
