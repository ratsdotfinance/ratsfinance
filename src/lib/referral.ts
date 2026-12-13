import { hexToString, isAddress, trim, zeroHash, type Hex } from "viem"

import { REFERRAL_QUERY_PARAM } from "@/config/protocol"

// Browser-only. The link uses whichever domain the inviter is on, so no domain is fixed in the site.
export function buildInviteLink(codeOrAddress: string) {
  return `${window.location.origin}/?${REFERRAL_QUERY_PARAM}=${codeOrAddress}`
}

export function normalizeShortCode(input: string) {
  return input.trim().toLowerCase()
}

// Same rule as RatsReferral.claimCode: 3–16 characters, a–z and 0–9.
const SHORT_CODE_PATTERN = /^[a-z0-9]{3,16}$/

export function isValidShortCode(code: string) {
  return SHORT_CODE_PATTERN.test(code)
}

export function isValidInviteRef(ref: string) {
  return isValidShortCode(ref) || isAddress(ref, { strict: false })
}

// The contract stores a code as bytes32, padded with zeros; no code is zeroHash.
export function decodeShortCode(stored: Hex) {
  return stored === zeroHash ? undefined : hexToString(trim(stored, { dir: "right" }))
}
