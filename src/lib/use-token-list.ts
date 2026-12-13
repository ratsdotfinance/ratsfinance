"use client"

import { useQuery } from "@tanstack/react-query"
import type { Address } from "viem"

import { importedToken, TOKENS, type Token } from "@/config/tokens"

const TOKENS_ENDPOINT = "/api/tokens"
const TRENDING_ENDPOINT = "/api/tokens/trending"
const TRENDING_FRESH_MS = 5 * 60 * 1_000
const DEXSCREENER_TOKEN_API = "https://api.dexscreener.com/tokens/v1/bsc"

interface ListedToken {
  symbol: string
  name: string
  address: Address
  decimals: number
  logoUrl: string
}

async function fetchTokens(endpoint: string): Promise<Token[]> {
  const response = await fetch(endpoint)
  if (!response.ok) throw new Error(`Token list request failed (${response.status})`)
  const { tokens } = (await response.json()) as { tokens: ListedToken[] }
  return tokens.map(({ address, ...details }) => importedToken(address, details))
}

function useFetchedTokenList() {
  return useQuery({ queryKey: ["token-list"], queryFn: () => fetchTokens(TOKENS_ENDPOINT), staleTime: Infinity, retry: false }).data
}

// The tokens trading most right now. Undefined until they load, and when they cannot be fetched.
export function useTrendingTokens(): readonly Token[] | undefined {
  return useQuery({ queryKey: ["trending-tokens"], queryFn: () => fetchTokens(TRENDING_ENDPOINT), staleTime: TRENDING_FRESH_MS, retry: false }).data
}

// The fetched list, or the small built-in one until it loads or when it cannot be fetched.
export function useTokenList(): readonly Token[] {
  return useFetchedTokenList() ?? TOKENS
}

export function useListedLogoUrl(address: Address) {
  const lowerAddress = address.toLowerCase()
  return useFetchedTokenList()?.find((token) => token.address.toLowerCase() === lowerAddress)?.logoUrl
}

async function fetchDexScreenerLogo(address: Address): Promise<string | null> {
  const response = await fetch(`${DEXSCREENER_TOKEN_API}/${address}`)
  if (!response.ok) return null
  const pairs = (await response.json()) as { info?: { imageUrl?: string } }[]
  return pairs.find((pair) => pair.info?.imageUrl)?.info?.imageUrl ?? null
}

// For a token added by address that is not in the list: its logo from DexScreener, fetched by the browser for free.
export function useDexScreenerLogo(address?: Address) {
  const { data } = useQuery({
    queryKey: ["dexscreener-logo", address],
    queryFn: () => fetchDexScreenerLogo(address as Address),
    enabled: Boolean(address),
    staleTime: Infinity,
    retry: false,
  })
  return data ?? undefined
}
