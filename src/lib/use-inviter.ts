"use client"

import { useSearchParams } from "next/navigation"
import { useEffect, useSyncExternalStore } from "react"
import { getAddress, isAddress, zeroAddress, type Address } from "viem"
import { useReadContract } from "wagmi"

import { CONTRACTS } from "@/config/contracts"
import { REFERRAL_QUERY_PARAM } from "@/config/protocol"
import { ratsReferralAbi } from "@/lib/rats-router"
import { isValidInviteRef, normalizeShortCode } from "@/lib/referral"

// The inviter is kept as a wallet address. A short code in a link is looked up once, when the link is opened, so a
// code that changes hands later cannot move this browser's invite to someone else.
// The invite link opened last wins and is saved, so the inviter stays after the link leaves the URL. Browser storage
// can be cleared or blocked (private mode); the link in the URL still works for that visit.
const STORED_INVITER_KEY = "rats-swap:invite-ref-v2"
// The browser's storage event only reaches other tabs, so this tab announces its own changes.
const INVITER_CHANGED_EVENT = "rats-swap:invite-ref-changed"

function readStoredInviter() {
  try {
    const stored = localStorage.getItem(STORED_INVITER_KEY)
    // Earlier versions stored short codes. They are ignored, not looked up again: the code may have changed hands.
    return stored && isAddress(stored, { strict: false }) ? getAddress(stored) : undefined
  } catch {
    return undefined
  }
}

function storeInviter(inviter: Address) {
  try {
    localStorage.setItem(STORED_INVITER_KEY, inviter)
    window.dispatchEvent(new Event(INVITER_CHANGED_EVENT))
  } catch {
    // Storage blocked: the link in the URL, or the wallet's own record, still applies.
  }
}

function subscribeToInviterChanges(onChange: () => void) {
  window.addEventListener("storage", onChange)
  window.addEventListener(INVITER_CHANGED_EVENT, onChange)
  return () => {
    window.removeEventListener("storage", onChange)
    window.removeEventListener(INVITER_CHANGED_EVENT, onChange)
  }
}

function useLinkInviter(): Address | undefined {
  const refParam = useSearchParams().get(REFERRAL_QUERY_PARAM)
  const ref = refParam ? normalizeShortCode(refParam) : undefined
  const isLinkAddress = ref !== undefined && isAddress(ref, { strict: false })
  const isLinkCode = ref !== undefined && !isLinkAddress && isValidInviteRef(ref)
  const { data: codeOwner } = useReadContract({
    address: CONTRACTS.referral,
    abi: ratsReferralAbi,
    functionName: "inviterForCode",
    args: [ref ?? ""],
    query: { enabled: isLinkCode, staleTime: Infinity },
  })

  if (isLinkAddress) return getAddress(ref)
  return isLinkCode && codeOwner && codeOwner !== zeroAddress ? codeOwner : undefined
}

export function useInvitedBy() {
  const linkInviter = useLinkInviter()
  const storedInviter = useSyncExternalStore(subscribeToInviterChanges, readStoredInviter, () => undefined)

  useEffect(() => {
    if (linkInviter && linkInviter !== readStoredInviter()) storeInviter(linkInviter)
  }, [linkInviter])

  return linkInviter ?? storedInviter
}
