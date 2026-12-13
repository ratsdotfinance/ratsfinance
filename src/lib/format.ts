import { formatUnits, parseUnits } from "viem"

import { localeTag, type Locale } from "@/i18n/config"
import { bpsToPercent } from "@/lib/fees"

const SMALL_AMOUNT_THRESHOLD = 0.0001

export function formatAmount(value: number, maxDecimals = 4) {
  if (value === 0) return "0"
  if (Math.abs(value) < SMALL_AMOUNT_THRESHOLD) return `<${SMALL_AMOUNT_THRESHOLD}`
  return value.toLocaleString("en-US", { maximumFractionDigits: maxDecimals })
}

export function formatBnb(value: number, maxDecimals = 4) {
  return `${formatAmount(value, maxDecimals)} BNB`
}

export function formatCompact(value: number) {
  return value.toLocaleString("en-US", { notation: "compact", maximumFractionDigits: 1 })
}

export function formatBps(bps: number) {
  return `${bpsToPercent(bps).toLocaleString("en-US", { maximumFractionDigits: 2 })}%`
}

// A loss is shown as a negative percentage, like "-12.5%".
export function formatLoss(lossBps: number) {
  return lossBps === 0 ? formatBps(0) : `-${formatBps(lossBps)}`
}

const WHOLE_DOLLARS_FROM = 100

export function formatUsd(value: number) {
  const fractionDigits = value >= WHOLE_DOLLARS_FROM ? 0 : 2
  return value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  })
}

export function shortAddress(address: string) {
  return `${address.slice(0, 6)}…${address.slice(-4)}`
}

export function formatDate(isoDate: string, locale: Locale) {
  return new Date(isoDate).toLocaleDateString(localeTag(locale), { month: "short", day: "numeric", timeZone: "UTC" })
}

const LARGE_AMOUNT = 1_000
const WHOLE_AMOUNT = 1

// Fewer decimals as amounts grow, so big meme-token amounts still fit the amount field.
function displayDecimals(value: number) {
  if (value >= LARGE_AMOUNT) return 2
  if (value >= WHOLE_AMOUNT) return 4
  return 6
}

export function formatDisplayAmount(amount: number) {
  return formatAmount(amount, displayDecimals(amount))
}

export function formatTokenAmount(value: bigint, decimals: number) {
  return formatDisplayAmount(Number(formatUnits(value, decimals)))
}

export function parseAmountInput(input: string, decimals: number) {
  try {
    return input ? parseUnits(input, decimals) : BigInt(0)
  } catch {
    return BigInt(0)
  }
}
