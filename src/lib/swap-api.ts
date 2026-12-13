import type { Address } from "viem"

import type { AggregatorId } from "@/lib/aggregators"
import type { PriceImpact } from "@/lib/price-impact"
import type { SwapCall, SwapQuote } from "@/lib/rats-router"
import type { TokenRisk } from "@/lib/token-safety"

// Browser client for /api/quote. The server sends bigints as decimal strings; they are turned back into bigints here.

const QUOTE_ENDPOINT = "/api/quote"
const HTTP_NOT_LIVE = 503

export interface SwapQuoteRequest {
  trader: Address
  tokenIn: Address
  tokenOut: Address
  amountIn: bigint
  slippageBps: number
  ref?: string
  preview: boolean
}

export interface QuotedRoute {
  aggregator: AggregatorId
  quote: SwapQuote
  swapCall: SwapCall
  feeCall: SwapCall
  expectedAmountOut: bigint
  feeBps: number
  router: Address
  // Who the routes were built for: the aggregator calls pay this wallet, so nobody else may send them.
  trader: Address
  proposedInviter: Address
  // Missing when the swap is too small to measure.
  priceImpact?: PriceImpact
  // What the aggregator knows about the token being bought; only OKX reports it.
  outputRisk?: TokenRisk
}

export interface SwapRoutes {
  // Best price first, never empty.
  routes: QuotedRoute[]
  // Aggregators that had no route for this swap.
  unavailable: AggregatorId[]
}

export class SwapsNotLiveError extends Error {}
export class QuoteRequestError extends Error {
  constructor(
    message: string,
    // IMPACT_TOO_HIGH_ERROR_CODE when every aggregator refused the amount for its price impact.
    readonly code?: string
  ) {
    super(message)
  }
}

type Wire<T> = { [K in keyof T]: T[K] extends bigint ? string : T[K] }
type WireQuotedRoute = Omit<Wire<QuotedRoute>, "quote" | "feeBps"> & { quote: Wire<SwapQuote>; feeBps: string }

interface WireSwapRoutes {
  routes: WireQuotedRoute[]
  unavailable: AggregatorId[]
}

function parseQuotedRoute(wire: WireQuotedRoute): QuotedRoute {
  const { quote } = wire
  return {
    ...wire,
    quote: {
      ...quote,
      amountIn: BigInt(quote.amountIn),
      swapAmountIn: BigInt(quote.swapAmountIn),
      feeAmountIn: BigInt(quote.feeAmountIn),
      minAmountOut: BigInt(quote.minAmountOut),
      deadline: BigInt(quote.deadline),
    },
    expectedAmountOut: BigInt(wire.expectedAmountOut),
    feeBps: Number(wire.feeBps),
  }
}

export async function fetchSwapsLive() {
  const response = await fetch(QUOTE_ENDPOINT)
  const { live } = (await response.json()) as { live: boolean }
  return live
}

export async function fetchSwapRoutes(request: SwapQuoteRequest, signal?: AbortSignal): Promise<SwapRoutes> {
  const response = await fetch(QUOTE_ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...request, amountIn: request.amountIn.toString() }),
    signal,
  })
  if (response.status === HTTP_NOT_LIVE) throw new SwapsNotLiveError()
  const body = await response.json()
  if (!response.ok) throw new QuoteRequestError(body.error ?? `Quote failed (${response.status})`, body.code)
  const { routes, unavailable } = body as WireSwapRoutes
  return { routes: routes.map(parseQuotedRoute), unavailable }
}

// The route the trader picked, or the best-priced one when they have not picked or their pick has no route now.
export function chooseRoute({ routes }: SwapRoutes, preferred?: AggregatorId) {
  return routes.find((route) => route.aggregator === preferred) ?? routes[0]
}

export interface CrossChainQuoteRequest {
  originChainId: number
  originCurrency: string
  user: string
  trader: Address
  tokenOut: Address
  amountIn: bigint
  slippageBps: number
  preview: boolean
}

export interface CrossChainQuote {
  relayQuote: unknown
  amountOut: bigint
  minAmountOut: bigint
  valueInUsd: number
  relayFeeUsd: number
  timeEstimateSeconds: number
  feeBps: number
  trader: Address
  tokenOut: Address
  priceImpact?: PriceImpact
  outputRisk?: TokenRisk
}

export async function fetchCrossChainQuote(request: CrossChainQuoteRequest, signal?: AbortSignal): Promise<CrossChainQuote> {
  const response = await fetch(QUOTE_ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...request, amountIn: request.amountIn.toString() }),
    signal,
  })
  if (response.status === HTTP_NOT_LIVE) throw new SwapsNotLiveError()
  const body = await response.json()
  if (!response.ok) throw new QuoteRequestError(body.error ?? `Quote failed (${response.status})`, body.code)
  return { ...body, amountOut: BigInt(body.amountOut), minAmountOut: BigInt(body.minAmountOut), feeBps: Number(body.feeBps) }
}
