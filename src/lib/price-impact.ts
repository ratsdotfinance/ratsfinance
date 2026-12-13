import { CONFIRM_PRICE_IMPACT_BPS, HIGH_PRICE_IMPACT_BPS } from "@/config/protocol"

// Value a swap loses because its own size moves the price.
export interface PriceImpact {
  lossBps: number
  // Missing when Relay has no USD price for either token.
  lossUsd?: number
}

// Sent by /api/quote when every aggregator refused the amount because of its price impact.
export const IMPACT_TOO_HIGH_ERROR_CODE = "PRICE_IMPACT_TOO_HIGH"

export function isHighPriceImpact(priceImpact?: PriceImpact): priceImpact is PriceImpact {
  return priceImpact !== undefined && priceImpact.lossBps > HIGH_PRICE_IMPACT_BPS
}

export function needsTypedConfirmation(priceImpact?: PriceImpact): priceImpact is PriceImpact {
  return priceImpact !== undefined && priceImpact.lossBps > CONFIRM_PRICE_IMPACT_BPS
}
