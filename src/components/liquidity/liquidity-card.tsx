"use client"

import { ArrowDataTransferHorizontalIcon, ArrowUpDownIcon, SecurityCheckIcon } from "@hugeicons/core-free-icons"
import { useState } from "react"
import { erc20Abi, formatUnits, isAddressEqual, parseEther, parseUnits, zeroAddress, type Address } from "viem"
import { bsc } from "viem/chains"
import { useAccount, useConfig, useReadContract, useReadContracts, useSwitchChain } from "wagmi"

import { Icon } from "@/components/icon"
import { ConnectWalletButton } from "@/components/layout/connect-wallet-button"
import { LiquidityHistoryDialog } from "@/components/liquidity/liquidity-history"
import { LiquiditySettingsDialog, slippageBpsOf, useGasPrices, type GasSpeed, type LiquiditySettings, type Slippage } from "@/components/liquidity/liquidity-settings"
import { InfoRow } from "@/components/swap/swap-info"
import { TokenAmountPanel } from "@/components/swap/token-amount-panel"
import { TokenSelectDialog } from "@/components/swap/token-select-dialog"
import { TokenLogo } from "@/components/token-logo"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { liquidityContractAddress } from "@/config/contracts"
import { PANCAKE_V2_ROUTER, pancakeV2RouterAbi, WBNB_ADDRESS } from "@/config/fusion"
import { BNB_TOKEN, isNativeToken, isSameToken, USD1_TOKEN, USDC_TOKEN, USDT_TOKEN, WBNB_TOKEN, type Token } from "@/config/tokens"
import { useT } from "@/i18n/i18n-provider"
import { formatBps, formatTokenAmount, formatUsd, parseAmountInput } from "@/lib/format"
import { requestProtectedRpcOnce } from "@/lib/protected-rpc"
import { pancakeV2FactoryAbi, pancakeV2PairAbi, ratsLiquidityAbi } from "@/lib/rats-liquidity"
import { useAcceptedInvite } from "@/lib/use-accepted-invite"
import { useContractAction } from "@/lib/use-contract-action"
import { useMevProtection } from "@/lib/use-mev-protection"
import { useTokenBalance } from "@/lib/use-token-balance"

const MODES = ["add", "remove"] as const
type Mode = (typeof MODES)[number]
const POOL_VERSIONS = ["V2", "V3", "V4"] as const
const LIVE_POOL_VERSION = "V2"
const DEX = "PancakeSwap"

// One side of every pool is one of these; the fee is taken from that side. Earlier ones win when both sides are.
const BASE_TOKENS: readonly Token[] = [BNB_TOKEN, WBNB_TOKEN, USDT_TOKEN, USDC_TOKEN, USD1_TOKEN]
const NOT_A_BASE = -1
const FILL_PERCENTS = [25, 50, 75, 100] as const

const BPS = BigInt(10_000)
const POOL_VALUE_PER_BASE_SIDE = BigInt(2)
const LP_DECIMALS = 18
const PERCENT = BigInt(100)
const DEADLINE_SECONDS = 20 * 60
const BNB_GAS_RESERVE = parseEther("0.002")
const LIQUIDITY_STATUS_LIVE = 0

type Role = "base" | "token"
type LiquidityCopy = ReturnType<typeof useT>["liquidity"]

interface PairSides {
  base: Token
  token: Token
}

interface ButtonState {
  label: string
  onClick?: () => void
}

interface SendSettings {
  slippageBps: number
  gasPrice: bigint | undefined
  isMevProtected: boolean
}

function deadline() {
  return BigInt(Math.floor(Date.now() / 1000) + DEADLINE_SECONDS)
}

function withSlippage(amount: bigint, slippageBps: number) {
  return (amount * (BPS - BigInt(slippageBps))) / BPS
}

function poolAddress(token: Token) {
  return isNativeToken(token) ? WBNB_ADDRESS : token.address
}

function isBnbSide(token: Token) {
  return isAddressEqual(poolAddress(token), WBNB_ADDRESS)
}

// The liquidity contract takes native BNB as the zero address.
function contractBaseAddress(base: Token) {
  return isNativeToken(base) ? zeroAddress : base.address
}

function baseRank(token: Token) {
  return BASE_TOKENS.findIndex((base) => isSameToken(base, token))
}

function isSamePool(first: Token, second: Token) {
  return isAddressEqual(poolAddress(first), poolAddress(second))
}

function splitPair(first: Token | undefined, second: Token | undefined): PairSides | undefined {
  if (!first || !second || isSamePool(first, second)) return undefined
  const firstRank = baseRank(first)
  const secondRank = baseRank(second)
  if (firstRank === NOT_A_BASE && secondRank === NOT_A_BASE) return undefined
  const isFirstBase = firstRank !== NOT_A_BASE && (secondRank === NOT_A_BASE || firstRank < secondRank)
  return isFirstBase ? { base: first, token: second } : { base: second, token: first }
}

function pairProblem(first: Token | undefined, second: Token | undefined, copy: LiquidityCopy) {
  if (!first || !second) return copy.pickTokens
  if (isSamePool(first, second)) return copy.samePool
  return copy.needBase
}

function percentOfBalance(balance: bigint, percent: number) {
  return (balance * BigInt(percent)) / PERCENT
}

function usePool(sides: PairSides | undefined, account: Address | undefined) {
  const liquidityAddress = liquidityContractAddress()
  const settings = useReadContracts({
    allowFailure: false,
    contracts: [
      { address: liquidityAddress, abi: ratsLiquidityAbi, functionName: "pancakeFactory", chainId: bsc.id },
      { address: liquidityAddress, abi: ratsLiquidityAbi, functionName: "feeBps", chainId: bsc.id },
      { address: liquidityAddress, abi: ratsLiquidityAbi, functionName: "status", chainId: bsc.id },
    ],
  })
  const factory = settings.data?.[0]
  const pairQuery = useReadContract({
    address: factory,
    abi: pancakeV2FactoryAbi,
    functionName: "getPair",
    args: sides ? [poolAddress(sides.token), poolAddress(sides.base)] : undefined,
    chainId: bsc.id,
    query: { enabled: factory !== undefined && sides !== undefined },
  })
  const pair = pairQuery.data
  const hasPair = pair !== undefined && pair !== zeroAddress
  const pairState = useReadContracts({
    allowFailure: false,
    contracts: [
      { address: pair, abi: pancakeV2PairAbi, functionName: "getReserves", chainId: bsc.id },
      { address: pair, abi: pancakeV2PairAbi, functionName: "token0", chainId: bsc.id },
      { address: pair, abi: pancakeV2PairAbi, functionName: "totalSupply", chainId: bsc.id },
    ],
    query: { enabled: hasPair },
  })
  const lpBalance = useReadContract({
    address: pair,
    abi: pancakeV2PairAbi,
    functionName: "balanceOf",
    args: account ? [account] : undefined,
    chainId: bsc.id,
    query: { enabled: hasPair && account !== undefined },
  })

  const reserves = pairState.data?.[0]
  const isTokenFirst = pairState.data && sides ? isAddressEqual(pairState.data[1], poolAddress(sides.token)) : undefined
  const tokenReserve = reserves && (isTokenFirst ? reserves[0] : reserves[1])
  const baseReserve = reserves && (isTokenFirst ? reserves[1] : reserves[0])
  return {
    liquidityAddress,
    pair: hasPair ? pair : undefined,
    feeBps: settings.data === undefined ? undefined : BigInt(settings.data[1]),
    isLive: settings.data === undefined ? undefined : settings.data[2] === LIQUIDITY_STATUS_LIVE,
    isLoaded: pairQuery.data !== undefined && (!hasPair || pairState.data !== undefined),
    hasLiquidity: tokenReserve !== undefined && baseReserve !== undefined && tokenReserve > BigInt(0) && baseReserve > BigInt(0),
    tokenReserve: tokenReserve ?? BigInt(0),
    baseReserve: baseReserve ?? BigInt(0),
    totalSupply: pairState.data?.[2] ?? BigInt(0),
    lpBalance: lpBalance.data,
  }
}

type Pool = ReturnType<typeof usePool>

function useAllowance(token: Address | undefined, owner: Address | undefined, spender: Address) {
  return useReadContract({
    address: token,
    abi: erc20Abi,
    functionName: "allowance",
    args: owner ? [owner, spender] : undefined,
    chainId: bsc.id,
    query: { enabled: token !== undefined && owner !== undefined },
  }).data
}

// USD per whole base coin, in USDT units: USDT itself is one dollar, the others are quoted against USDT on PancakeSwap.
function useMarketData(sides: PairSides | undefined) {
  const isUsdtBase = sides !== undefined && isSameToken(sides.base, USDT_TOKEN)
  const totalSupply = useReadContract({
    address: sides?.token.address,
    abi: erc20Abi,
    functionName: "totalSupply",
    chainId: bsc.id,
    query: { enabled: sides !== undefined },
  }).data
  const quote = useReadContract({
    address: PANCAKE_V2_ROUTER,
    abi: pancakeV2RouterAbi,
    functionName: "getAmountsOut",
    args: sides ? [parseUnits("1", sides.base.decimals), [poolAddress(sides.base), USDT_TOKEN.address]] : undefined,
    chainId: bsc.id,
    query: { enabled: sides !== undefined && !isUsdtBase },
  }).data
  const usdPerBase = isUsdtBase ? parseUnits("1", USDT_TOKEN.decimals) : quote?.[1]
  return { totalSupply, usdPerBase }
}

// A USDT, USDC or USD1 fee is swapped to BNB inside the contract; this is what that swap should give.
function useFeeSwapQuote(base: Token | undefined, fee: bigint) {
  const needsSwap = base !== undefined && !isBnbSide(base) && fee > BigInt(0)
  return useReadContract({
    address: PANCAKE_V2_ROUTER,
    abi: pancakeV2RouterAbi,
    functionName: "getAmountsOut",
    args: needsSwap ? [fee, [base.address, WBNB_ADDRESS]] : undefined,
    chainId: bsc.id,
    query: { enabled: needsSwap },
  }).data?.[1]
}

// Every liquidity transaction goes out at the chosen gas price, through the protected RPC when MEV protection is on.
function useLiquidityAction(send: SendSettings) {
  const action = useContractAction()
  const wagmiConfig = useConfig()
  const { address } = useAccount()

  const write: typeof action.write = async (request) => {
    if (send.isMevProtected && address) await requestProtectedRpcOnce(wagmiConfig, address)
    return action.write({ ...request, gasPrice: send.gasPrice } as Parameters<typeof action.write>[0])
  }
  return { ...action, write }
}

function BnbSideToggle({ useWbnb, onToggle }: { useWbnb: boolean; onToggle: () => void }) {
  const copy = useT().liquidity
  const sideToken = useWbnb ? WBNB_TOKEN : BNB_TOKEN
  return (
    <Button variant="outline" aria-label={copy.switchBnbSide} onClick={onToggle} className="h-11 shrink-0 gap-2 px-2 pr-3 text-foreground normal-case hover:text-foreground">
      <TokenLogo token={sideToken} className="size-7" />
      {sideToken.symbol}
      <Icon icon={ArrowDataTransferHorizontalIcon} className="text-muted-foreground" />
    </Button>
  )
}

function ActionButton({ resolveState }: { resolveState: () => ButtonState }) {
  const t = useT()
  const { isConnected, chainId } = useAccount()
  const { switchChain } = useSwitchChain()
  if (!isConnected) return <ConnectWalletButton size="lg" className="w-full" />
  const { label, onClick } = chainId === bsc.id ? resolveState() : { label: t.wallet.wrongNetwork, onClick: () => switchChain({ chainId: bsc.id }) }
  return (
    <Button size="lg" className="w-full" disabled={!onClick} onClick={onClick}>
      {label}
    </Button>
  )
}

function TrustLine() {
  const copy = useT().liquidity
  return (
    <p className="flex items-center justify-center gap-1.5 text-center text-xs font-semibold text-muted-foreground">
      <Icon icon={SecurityCheckIcon} className="size-4 shrink-0 text-primary" />
      {copy.trustLine}
    </p>
  )
}

function formatPriceUsd(value: number) {
  return value.toLocaleString("en-US", { style: "currency", currency: "USD", maximumSignificantDigits: 4 })
}

interface DepositFormProps {
  top: Token | undefined
  bottom: Token | undefined
  onTopChange: (token: Token) => void
  onBottomChange: (token: Token) => void
  onSwitchOrder: () => void
  send: SendSettings
  inviter: Address | undefined
}

function DepositForm({ top, bottom, onTopChange, onBottomChange, onSwitchOrder, send, inviter }: DepositFormProps) {
  const t = useT()
  const copy = t.liquidity
  const { address } = useAccount()
  const sides = splitPair(top, bottom)
  const pool = usePool(sides, address)
  const market = useMarketData(sides)
  const action = useLiquidityAction(send)
  const [baseInput, setBaseInput] = useState("")
  const [tokenInput, setTokenInput] = useState("")
  const [editedRole, setEditedRole] = useState<Role>("base")
  const topBalance = useTokenBalance(top, address)
  const bottomBalance = useTokenBalance(bottom, address)
  const isBaseOnTop = sides === undefined || sides.base === top
  const baseBalance = isBaseOnTop ? topBalance : bottomBalance
  const tokenBalance = isBaseOnTop ? bottomBalance : topBalance
  const tokenAllowance = useAllowance(sides?.token.address, address, pool.liquidityAddress)
  const baseAllowance = useAllowance(sides && !isNativeToken(sides.base) ? sides.base.address : undefined, address, pool.liquidityAddress)

  const amounts = depositAmounts()
  const fee = pool.feeBps === undefined ? undefined : (amounts.base * POOL_VALUE_PER_BASE_SIDE * pool.feeBps) / BPS
  const amountBaseMin = withSlippage(amounts.base, send.slippageBps)
  // The contract charges the fee on the base coin the pool really takes, which is at least the minimum.
  const feeOnMinimum = pool.feeBps === undefined ? BigInt(0) : (amountBaseMin * POOL_VALUE_PER_BASE_SIDE * pool.feeBps) / BPS
  const feeSwapQuote = useFeeSwapQuote(sides?.base, feeOnMinimum)
  const needsFeeSwap = sides !== undefined && !isBnbSide(sides.base) && feeOnMinimum > BigInt(0)

  const priceBaseSide = sides === undefined ? 0 : Number(formatUnits(pool.baseReserve, sides.base.decimals))
  const priceTokenSide = sides === undefined ? 0 : Number(formatUnits(pool.tokenReserve, sides.token.decimals))
  const priceInBase = priceBaseSide > 0 && priceTokenSide > 0 ? priceBaseSide / priceTokenSide : undefined
  const usdPerBase = market.usdPerBase === undefined ? undefined : Number(formatUnits(market.usdPerBase, USDT_TOKEN.decimals))
  const supply = market.totalSupply === undefined || sides === undefined ? undefined : Number(formatUnits(market.totalSupply, sides.token.decimals))
  const priceInUsd = priceInBase !== undefined && usdPerBase !== undefined ? priceInBase * usdPerBase : undefined
  const marketCapInUsd = priceInUsd !== undefined && supply !== undefined ? priceInUsd * supply : undefined

  function depositAmounts() {
    if (sides === undefined || !pool.hasLiquidity) return { base: BigInt(0), token: BigInt(0) }
    const typedBase = parseAmountInput(baseInput, sides.base.decimals)
    const typedToken = parseAmountInput(tokenInput, sides.token.decimals)
    if (editedRole === "base") return { base: typedBase, token: (typedBase * pool.tokenReserve) / pool.baseReserve }
    return { base: (typedToken * pool.baseReserve) / pool.tokenReserve, token: typedToken }
  }

  function shownAmount(role: Role) {
    const typed = role === "base" ? baseInput : tokenInput
    if (role === editedRole || sides === undefined) return typed
    const computed = role === "base" ? amounts.base : amounts.token
    const decimals = role === "base" ? sides.base.decimals : sides.token.decimals
    return computed > BigInt(0) ? formatTokenAmount(computed, decimals) : ""
  }

  function changeAmount(role: Role, value: string) {
    if (role === "base") setBaseInput(value)
    else setTokenInput(value)
    setEditedRole(role)
  }

  function fill(role: Role, token: Token, balance: bigint | undefined, percent: number) {
    if (balance === undefined) return
    const gasReserve = isNativeToken(token) ? BNB_GAS_RESERVE : BigInt(0)
    const spendable = balance > gasReserve ? balance - gasReserve : BigInt(0)
    const isFeeSide = sides !== undefined && role === "base"
    if (!isFeeSide) {
      changeAmount(role, formatUnits(percentOfBalance(spendable, percent), token.decimals))
      return
    }
    if (pool.feeBps === undefined) return
    const withoutFee = (spendable * BPS) / (BPS + POOL_VALUE_PER_BASE_SIDE * pool.feeBps)
    changeAmount(role, formatUnits(percentOfBalance(withoutFee, percent), token.decimals))
  }

  function clearAmounts() {
    setBaseInput("")
    setTokenInput("")
  }

  function approve(approvedToken: Token, amount: bigint) {
    void action.run(
      "approve",
      () => action.write({ address: approvedToken.address, abi: erc20Abi, functionName: "approve", args: [pool.liquidityAddress, amount] }),
      copy.approved(approvedToken.symbol)
    )
  }

  function deposit(pairSides: PairSides, feeAmount: bigint, feeBnbMin: bigint) {
    const poolDeposit = {
      token: pairSides.token.address,
      base: contractBaseAddress(pairSides.base),
      amountTokenDesired: amounts.token,
      amountBaseDesired: amounts.base,
      amountTokenMin: withSlippage(amounts.token, send.slippageBps),
      amountBaseMin,
      feeBnbMin,
      deadline: deadline(),
      baseFirst: isBaseOnTop,
    }
    void action
      .run(
        "deposit",
        () =>
          action.write({
            address: pool.liquidityAddress,
            abi: ratsLiquidityAbi,
            functionName: "addLiquidityWithBase",
            args: [poolDeposit, inviter ?? zeroAddress],
            value: isNativeToken(pairSides.base) ? amounts.base + feeAmount : BigInt(0),
          }),
        copy.added
      )
      .then((block) => {
        if (block !== undefined) clearAmounts()
      })
  }

  function resolveState(): ButtonState {
    if (action.busyAction === "approve") return { label: copy.approving }
    if (action.busyAction === "deposit") return { label: copy.confirming }
    if (sides === undefined) return { label: pairProblem(top, bottom, copy) }
    if (!pool.isLoaded || fee === undefined || pool.isLive === undefined) return { label: copy.loading }
    if (!pool.isLive) return { label: copy.paused }
    if (!pool.hasLiquidity) return { label: copy.noPairPool }
    if (amounts.base === BigInt(0) || amounts.token === BigInt(0)) return { label: t.swap.action.enterAmount }
    if (baseBalance.balance !== undefined && baseBalance.balance < amounts.base + fee) return { label: t.swap.action.insufficient(sides.base.symbol) }
    if (tokenBalance.balance !== undefined && tokenBalance.balance < amounts.token) return { label: t.swap.action.insufficient(sides.token.symbol) }
    if (tokenAllowance === undefined || (!isNativeToken(sides.base) && baseAllowance === undefined)) return { label: copy.loading }
    if (tokenAllowance < amounts.token) return { label: t.swap.action.approve(sides.token.symbol), onClick: () => approve(sides.token, amounts.token) }
    if (baseAllowance !== undefined && baseAllowance < amounts.base + fee) {
      return { label: t.swap.action.approve(sides.base.symbol), onClick: () => approve(sides.base, amounts.base + fee) }
    }
    if (needsFeeSwap && feeSwapQuote === undefined) return { label: copy.loading }
    const feeBnbMin = needsFeeSwap && feeSwapQuote !== undefined ? withSlippage(feeSwapQuote, send.slippageBps) : BigInt(0)
    return { label: copy.addAction, onClick: () => deposit(sides, fee, feeBnbMin) }
  }

  function renderPanel(token: Token | undefined, onTokenChange: (token: Token) => void, balance: bigint | undefined, role: Role) {
    return (
      <TokenAmountPanel
        label={copy.youAdd}
        amount={shownAmount(role)}
        onAmountChange={(value) => changeAmount(role, value)}
        tokenSelect={
          <TokenSelectDialog
            selected={token}
            pinnedTokens={BASE_TOKENS}
            onSelect={(nextToken) => {
              clearAmounts()
              onTokenChange(nextToken)
            }}
          />
        }
        balanceLabel={balance === undefined || token === undefined ? undefined : t.swap.balance(formatTokenAmount(balance, token.decimals))}
        onFillPercent={token === undefined ? undefined : (percent) => fill(role, token, balance, percent)}
        fillPercents={FILL_PERCENTS}
        maxLabel={t.swap.max}
      />
    )
  }

  const topRole: Role = isBaseOnTop ? "base" : "token"
  const bottomRole: Role = isBaseOnTop ? "token" : "base"
  const marketCapText = marketCapInUsd === undefined ? t.common.notAvailable : formatUsd(marketCapInUsd)
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="relative space-y-2">
          {renderPanel(top, onTopChange, topBalance.balance, topRole)}
          <Button variant="outline" size="icon-sm" aria-label={copy.switchOrder} onClick={onSwitchOrder} className="absolute inset-0 z-10 m-auto rounded-xl bg-card">
            <Icon icon={ArrowUpDownIcon} className="size-5" />
          </Button>
          {renderPanel(bottom, onBottomChange, bottomBalance.balance, bottomRole)}
        </div>
        <p className="flex flex-wrap items-center justify-center gap-x-1.5 text-xs font-semibold text-muted-foreground">
          {copy.orderNote}
          <span aria-hidden>·</span>
          <button type="button" onClick={onSwitchOrder} className="font-extrabold text-primary hover:underline">
            {copy.switchOrder}
          </button>
        </p>
      </div>
      <div className="space-y-2.5 rounded-2xl border-2 border-dashed p-4 text-sm">
        <InfoRow label={copy.price}>{priceInUsd === undefined ? t.common.notAvailable : formatPriceUsd(priceInUsd)}</InfoRow>
        <InfoRow label={copy.marketCap}>{marketCapText}</InfoRow>
      </div>
      <TrustLine />
      <ActionButton resolveState={resolveState} />
    </div>
  )
}

function PoolSummary({ sides, pool }: { sides: PairSides; pool: Pool }) {
  const copy = useT().liquidity
  const lpBalance = pool.lpBalance ?? BigInt(0)
  const hasSupply = pool.totalSupply > BigInt(0)
  const pooledBase = hasSupply ? (lpBalance * pool.baseReserve) / pool.totalSupply : BigInt(0)
  const pooledToken = hasSupply ? (lpBalance * pool.tokenReserve) / pool.totalSupply : BigInt(0)
  const shareBps = hasSupply ? Number((lpBalance * BPS) / pool.totalSupply) : 0
  return (
    <div className="space-y-2.5 rounded-2xl border-2 p-4 text-sm">
      <div className="flex items-center gap-2 pb-1">
        <span className="flex -space-x-2">
          <TokenLogo token={sides.token} className="size-7 ring-2 ring-card" />
          <TokenLogo token={sides.base} className="size-7 ring-2 ring-card" />
        </span>
        <span className="font-extrabold">
          {sides.token.symbol}/{sides.base.symbol}
        </span>
      </div>
      <InfoRow label={copy.yourLp}>{formatTokenAmount(lpBalance, LP_DECIMALS)}</InfoRow>
      <InfoRow label={copy.pooled(sides.base.symbol)}>{formatTokenAmount(pooledBase, sides.base.decimals)}</InfoRow>
      <InfoRow label={copy.pooled(sides.token.symbol)}>{formatTokenAmount(pooledToken, sides.token.decimals)}</InfoRow>
      <InfoRow label={copy.poolShare}>{formatBps(shareBps)}</InfoRow>
    </div>
  )
}

function RemoveForm({ send }: { send: SendSettings }) {
  const t = useT()
  const copy = t.liquidity
  const { address } = useAccount()
  const [first, setFirst] = useState<Token | undefined>(BNB_TOKEN)
  const [second, setSecond] = useState<Token>()
  const [checked, setChecked] = useState<{ first: Token | undefined; second: Token | undefined }>()
  const checkedSides = checked && splitPair(checked.first, checked.second)
  const pool = usePool(checkedSides, address)
  const action = useLiquidityAction(send)
  const [lpInput, setLpInput] = useState("")
  const [receiveWbnb, setReceiveWbnb] = useState(false)
  const allowance = useAllowance(pool.pair, address, pool.liquidityAddress)

  const liquidity = parseAmountInput(lpInput, LP_DECIMALS)
  const baseOut = pool.totalSupply > BigInt(0) ? (liquidity * pool.baseReserve) / pool.totalSupply : BigInt(0)
  const tokenOut = pool.totalSupply > BigInt(0) ? (liquidity * pool.tokenReserve) / pool.totalSupply : BigInt(0)

  function pickFirst(token: Token) {
    setFirst(token)
    setChecked(undefined)
    setLpInput("")
  }

  function pickSecond(token: Token) {
    setSecond(token)
    setChecked(undefined)
    setLpInput("")
  }

  function check() {
    const nextSides = splitPair(first, second)
    setChecked({ first, second })
    setReceiveWbnb(nextSides !== undefined && isSameToken(nextSides.base, WBNB_TOKEN))
    setLpInput("")
  }

  function fillLp(percent: number) {
    if (pool.lpBalance === undefined) return
    setLpInput(formatUnits(percentOfBalance(pool.lpBalance, percent), LP_DECIMALS))
  }

  function approve(pair: Address) {
    void action.run("approve", () => action.write({ address: pair, abi: erc20Abi, functionName: "approve", args: [pool.liquidityAddress, liquidity] }), copy.approved(copy.lpSymbol))
  }

  function remove(pairSides: PairSides, receivedBase: Token) {
    const withdrawal = {
      token: pairSides.token.address,
      base: contractBaseAddress(receivedBase),
      liquidity,
      amountTokenMin: withSlippage(tokenOut, send.slippageBps),
      amountBaseMin: withSlippage(baseOut, send.slippageBps),
      deadline: deadline(),
    }
    void action
      .run(
        "remove",
        () => action.write({ address: pool.liquidityAddress, abi: ratsLiquidityAbi, functionName: "removeLiquidityWithBase", args: [withdrawal] }),
        copy.removed
      )
      .then((block) => {
        if (block !== undefined) setLpInput("")
      })
  }

  function resolveState(pairSides: PairSides, receivedBase: Token, pair: Address, lpBalance: bigint): ButtonState {
    if (action.busyAction === "approve") return { label: t.swap.action.approving(copy.lpSymbol) }
    if (action.busyAction === "remove") return { label: copy.confirming }
    if (liquidity === BigInt(0)) return { label: t.swap.action.enterAmount }
    if (lpBalance < liquidity) return { label: t.swap.action.insufficient(copy.lpSymbol) }
    if (allowance === undefined) return { label: copy.loading }
    if (allowance < liquidity) return { label: t.swap.action.approve(copy.lpSymbol), onClick: () => approve(pair) }
    return { label: copy.removeAction, onClick: () => remove(pairSides, receivedBase) }
  }

  function renderCheckResult() {
    if (checked === undefined) return undefined
    if (checkedSides === undefined) return <p className="text-center text-sm font-bold text-destructive">{pairProblem(checked.first, checked.second, copy)}</p>
    if (!pool.isLoaded || (pool.pair && pool.lpBalance === undefined && address)) return <p className="text-center text-sm font-semibold text-muted-foreground">{copy.loading}</p>
    if (!pool.pair) return <p className="text-center text-sm font-bold text-muted-foreground">{copy.noPairPool}</p>
    const pair = pool.pair
    const lpBalance = pool.lpBalance ?? BigInt(0)
    const receivedBase = isBnbSide(checkedSides.base) ? (receiveWbnb ? WBNB_TOKEN : BNB_TOKEN) : checkedSides.base
    return (
      <>
        <PoolSummary sides={checkedSides} pool={pool} />
        {lpBalance === BigInt(0) ? (
          <p className="text-center text-sm font-bold text-muted-foreground">{copy.noLiquidity}</p>
        ) : (
          <>
            <TokenAmountPanel
              label={copy.youRemove}
              amount={lpInput}
              onAmountChange={setLpInput}
              tokenSelect={<span className="shrink-0 rounded-xl border-2 px-3 py-2 font-extrabold">{copy.lpSymbol}</span>}
              balanceLabel={copy.lpBalance(formatTokenAmount(lpBalance, LP_DECIMALS))}
              onFillPercent={fillLp}
              fillPercents={FILL_PERCENTS}
              maxLabel={t.swap.max}
            />
            <div className="space-y-2.5 rounded-2xl border-2 border-dashed p-4 text-sm">
              <InfoRow label={copy.youReceive}>
                {`${formatTokenAmount(baseOut, checkedSides.base.decimals)} ${receivedBase.symbol} + ${formatTokenAmount(tokenOut, checkedSides.token.decimals)} ${checkedSides.token.symbol}`}
              </InfoRow>
              {isBnbSide(checkedSides.base) && (
                <InfoRow label={copy.receiveAs}>
                  <BnbSideToggle useWbnb={receiveWbnb} onToggle={() => setReceiveWbnb(!receiveWbnb)} />
                </InfoRow>
              )}
            </div>
            <ActionButton resolveState={() => resolveState(checkedSides, receivedBase, pair, lpBalance)} />
          </>
        )}
      </>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <div className="flex flex-1 justify-center rounded-2xl border-2 bg-muted/60 p-3">
          <TokenSelectDialog selected={first} pinnedTokens={BASE_TOKENS} onSelect={pickFirst} />
        </div>
        <span className="text-lg font-black text-muted-foreground">+</span>
        <div className="flex flex-1 justify-center rounded-2xl border-2 bg-muted/60 p-3">
          <TokenSelectDialog selected={second} pinnedTokens={BASE_TOKENS} onSelect={pickSecond} />
        </div>
      </div>
      <Button variant="outline" size="lg" className="w-full" disabled={!first || !second} onClick={check}>
        {copy.check}
      </Button>
      {renderCheckResult()}
      <TrustLine />
    </div>
  )
}

export function LiquidityCard() {
  const copy = useT().liquidity
  const inviter = useAcceptedInvite()
  const mevProtection = useMevProtection()
  const gasPrices = useGasPrices()
  const [mode, setMode] = useState<Mode>("add")
  const [top, setTop] = useState<Token | undefined>(BNB_TOKEN)
  const [bottom, setBottom] = useState<Token>()
  const [gasSpeed, setGasSpeed] = useState<GasSpeed>("default")
  const [slippage, setSlippage] = useState<Slippage>("auto")

  const settings: LiquiditySettings = { gasSpeed, slippage, isMevProtected: mevProtection.isOn }
  const send: SendSettings = { slippageBps: slippageBpsOf(slippage), gasPrice: gasPrices[gasSpeed], isMevProtected: mevProtection.isOn }

  function changeSettings(next: LiquiditySettings) {
    setGasSpeed(next.gasSpeed)
    setSlippage(next.slippage)
    if (next.isMevProtected !== mevProtection.isOn) mevProtection.setIsOn(next.isMevProtected)
  }

  function switchOrder() {
    setTop(bottom)
    setBottom(top)
  }

  return (
    <div className="mx-auto w-full max-w-md">
      <Card>
        <CardHeader>
          <CardTitle>{copy.title}</CardTitle>
          <CardAction>
            <Tabs value={LIVE_POOL_VERSION}>
              <TabsList>
                {POOL_VERSIONS.map((version) => (
                  <TabsTrigger key={version} value={version} disabled={version !== LIVE_POOL_VERSION}>
                    {version}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </CardAction>
        </CardHeader>
        <CardContent className="space-y-4">
          <Tabs value={mode} onValueChange={(value) => setMode(value as Mode)}>
            <TabsList className="w-full">
              {MODES.map((tabMode) => (
                <TabsTrigger key={tabMode} value={tabMode} className="flex-1">
                  {copy.tabs[tabMode]}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <div className="flex items-center justify-between gap-2">
            <Select value={DEX}>
              <SelectTrigger aria-label={copy.dex} className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={DEX}>{DEX}</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex items-center gap-1">
              <LiquidityHistoryDialog />
              <LiquiditySettingsDialog settings={settings} gasPrices={gasPrices} onChange={changeSettings} />
            </div>
          </div>
          {mode === "remove" ? (
            <RemoveForm send={send} />
          ) : (
            <DepositForm
              top={top}
              bottom={bottom}
              onTopChange={setTop}
              onBottomChange={setBottom}
              onSwitchOrder={switchOrder}
              send={send}
              inviter={inviter}
            />
          )}
        </CardContent>
      </Card>
    </div>
  )
}
