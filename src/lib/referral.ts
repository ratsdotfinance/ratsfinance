import { hexToString, isAddress, isAddressEqual, trim, zeroAddress, zeroHash, type Address, type Hex, type PublicClient } from "viem"

import { CONTRACTS } from "@/config/contracts"
import { REFERRAL_QUERY_PARAM } from "@/config/protocol"
import { ratsReferralAbi } from "@/lib/rats-router"

const MAX_INVITER_CHAIN_STEPS = 10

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

export async function inviterChainIncludes(client: PublicClient, inviter: Address, wallet: Address) {
  let current = inviter
  for (let step = 0; step < MAX_INVITER_CHAIN_STEPS; step++) {
    const above = await client.readContract({ address: CONTRACTS.referral, abi: ratsReferralAbi, functionName: "inviterOf", args: [current] })
    if (above === zeroAddress) return false
    if (isAddressEqual(above, wallet)) return true
    current = above
  }
  return false
}
