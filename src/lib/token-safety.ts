// What is known about a token a trader is about to buy.

export interface TokenRisk {
  isHoneypot: boolean
  taxBps: number
}

export type TokenSafety =
  | { verdict: "clear" | "honeypot"; buyTaxBps: number; sellTaxBps: number }
  // Neither honeypot.is nor OKX could check the token.
  | { verdict: "unknown" }

export const UNKNOWN_SAFETY: TokenSafety = { verdict: "unknown" }

export function isHoneypot(safety?: TokenSafety) {
  return safety?.verdict === "honeypot"
}
