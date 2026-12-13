"use client"

import { useQuery } from "@tanstack/react-query"
import { isAddressEqual, type Address } from "viem"

import { type Token } from "@/config/tokens"
import { fetchSwapRoutes, fetchSwapsLive, type SwapQuoteRequest, type SwapRoutes } from "@/lib/swap-api"

const QUOTE_REFRESH_MS = 30_000
// Lets visitors see prices before connecting. The quote is signed for this address, so it can never be executed.
const PREVIEW_TRADER: Address = "0x000000000000000000000000000000000000dEaD"

export function useSwapsLive() {
  return useQuery({ queryKey: ["swaps-live"], queryFn: fetchSwapsLive, staleTime: Infinity }).data
}

export interface SwapRoutesParams {
  fromToken: Token
  toToken: Token
  amountIn: bigint
  trader?: Address
  slippageBps: number
  inviteRef?: string
}

function swapRoutesRequest(
  { fromToken, toToken, amountIn, trader = PREVIEW_TRADER, slippageBps, inviteRef }: SwapRoutesParams,
  preview: boolean
): SwapQuoteRequest {
  return { trader, tokenIn: fromToken.address, tokenOut: toToken.address, amountIn, slippageBps, ref: inviteRef, preview }
}

function isSamePair({ routes: [{ quote }] }: SwapRoutes, fromToken: Token, toToken: Token) {
  return isAddressEqual(quote.tokenIn, fromToken.address) && isAddressEqual(quote.tokenOut, toToken.address)
}

export function useSwapRoutes({ enabled, ...params }: SwapRoutesParams & { enabled: boolean }) {
  const { fromToken, toToken, amountIn, trader = PREVIEW_TRADER, slippageBps, inviteRef } = params
  return useQuery({
    queryKey: ["swap-routes", fromToken.address, toToken.address, amountIn.toString(), trader, slippageBps, inviteRef],
    queryFn: ({ signal }) => fetchSwapRoutes(swapRoutesRequest(params, true), signal),
    enabled: enabled && amountIn > BigInt(0),
    refetchInterval: QUOTE_REFRESH_MS,
    retry: false,
    // Keep the last price on screen while a new amount loads, but never show a price for a different pair.
    placeholderData: (previous) => (previous && isSamePair(previous, fromToken, toToken) ? previous : undefined),
  })
}

export function fetchExecutableSwapRoutes(params: SwapRoutesParams & { trader: Address }) {
  return fetchSwapRoutes(swapRoutesRequest(params, false))
}
