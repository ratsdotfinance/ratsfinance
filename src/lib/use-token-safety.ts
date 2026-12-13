"use client"

import { useQuery } from "@tanstack/react-query"
import type { Address } from "viem"

import { isNativeToken, type Token } from "@/config/tokens"
import { UNKNOWN_SAFETY, type TokenRisk, type TokenSafety } from "@/lib/token-safety"

const HONEYPOT_API = "https://api.honeypot.is/v2/IsHoneypot"
const BSC_CHAIN_ID = "56"
const BPS_PER_PERCENT = 100
const CHECK_FRESH_MS = 10 * 60 * 1_000

interface HoneypotAnswer {
  honeypotResult?: { isHoneypot: boolean }
  simulationResult?: { buyTax?: number; sellTax?: number }
}

function percentToBps(percent = 0) {
  return Math.round(percent * BPS_PER_PERCENT)
}

// honeypot.is is asked by the browser, so the check costs the server nothing. It answers "pair not found" for some
// tokens, which counts as unknown here.
async function fetchHoneypotCheck(address: Address): Promise<TokenSafety> {
  const response = await fetch(`${HONEYPOT_API}?address=${address}&chainID=${BSC_CHAIN_ID}`)
  if (!response.ok) return UNKNOWN_SAFETY
  const { honeypotResult, simulationResult }: HoneypotAnswer = await response.json()
  if (!honeypotResult) return UNKNOWN_SAFETY
  return {
    verdict: honeypotResult.isHoneypot ? "honeypot" : "clear",
    buyTaxBps: percentToBps(simulationResult?.buyTax),
    sellTaxBps: percentToBps(simulationResult?.sellTax),
  }
}

function fromAggregator({ isHoneypot, taxBps }: TokenRisk): TokenSafety {
  return { verdict: isHoneypot ? "honeypot" : "clear", buyTaxBps: taxBps, sellTaxBps: taxBps }
}

// Safety of the token being bought: honeypot.is first, then what OKX reported with its quote. Undefined for BNB and
// while the check is still running.
export function useTokenSafety(token: Token, aggregatorRisk?: TokenRisk): TokenSafety | undefined {
  const isChecked = !isNativeToken(token)
  const { data } = useQuery({
    queryKey: ["honeypot-check", token.address],
    queryFn: () => fetchHoneypotCheck(token.address).catch(() => UNKNOWN_SAFETY),
    enabled: isChecked,
    staleTime: CHECK_FRESH_MS,
    retry: false,
  })
  if (!isChecked || !data) return undefined
  return data.verdict === "unknown" && aggregatorRisk ? fromAggregator(aggregatorRisk) : data
}
