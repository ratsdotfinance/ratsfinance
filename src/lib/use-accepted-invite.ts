"use client"

import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useEffect, useRef } from "react"
import { isAddressEqual, type Address } from "viem"
import { bsc } from "viem/chains"
import { useAccount, usePublicClient, useSignMessage } from "wagmi"

import { INVITE_ENDPOINT, inviteAcceptanceMessage, type SavedInvite } from "@/lib/invite-acceptance"
import { inviterChainIncludes } from "@/lib/referral"
import { useInvitedBy } from "@/lib/use-inviter"

export function savedInviteKey(wallet?: Address) {
  return ["saved-invite", wallet]
}

async function fetchSavedInvite(wallet: Address): Promise<SavedInvite> {
  const response = await fetch(`${INVITE_ENDPOINT}?wallet=${wallet}`)
  if (!response.ok) throw new Error(`Saved invite request failed (${response.status})`)
  return response.json()
}

export async function saveInvite(wallet: Address, inviter: Address, signature: string): Promise<Address> {
  const response = await fetch(INVITE_ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ wallet, ref: inviter, signature }),
  })
  if (!response.ok) throw new Error(`Saving the invite failed (${response.status})`)
  return ((await response.json()) as { ref: Address }).ref
}

export function useSavedInvite(wallet?: Address) {
  return useQuery({
    queryKey: savedInviteKey(wallet),
    queryFn: () => fetchSavedInvite(wallet as Address),
    enabled: wallet !== undefined,
    staleTime: Infinity,
    retry: false,
  })
}

// Who invited the connected wallet: the invite the server has on record for it, else the invite link this browser
// remembers. A wallet that arrives with a link and no record is asked, once per page load, to sign the invite so the
// server can keep it; then it follows the wallet to any browser or device. Declining is fine: the invite still works
// in this browser. Call this from one component only, or the wallet is asked once per caller.
export function useAcceptedInvite() {
  const { address } = useAccount()
  const browserRef = useInvitedBy()
  const queryClient = useQueryClient()
  const { signMessageAsync } = useSignMessage()
  const askedWallets = useRef(new Set<Address>())
  const { data: saved } = useSavedInvite(address)
  const publicClient = usePublicClient({ chainId: bsc.id })
  const { data: isLoopLink } = useQuery({
    queryKey: ["invite-link-loop", address, browserRef],
    queryFn: () => inviterChainIncludes(publicClient as NonNullable<typeof publicClient>, browserRef as Address, address as Address),
    enabled: publicClient !== undefined && address !== undefined && browserRef !== undefined,
    staleTime: Infinity,
  })

  useEffect(() => {
    if (!address || !browserRef || !saved || saved.ref || saved.isLocked || isLoopLink !== false) return
    if (isAddressEqual(address, browserRef) || askedWallets.current.has(address)) return
    askedWallets.current.add(address)

    signMessageAsync({ message: inviteAcceptanceMessage(address, browserRef) })
      .then((signature) => saveInvite(address, browserRef, signature))
      .then((ref) => queryClient.setQueryData<SavedInvite>(savedInviteKey(address), { ref, isLocked: false }))
      .catch(() => undefined)
  }, [address, browserRef, saved, isLoopLink, signMessageAsync, queryClient])

  // A locked wallet shows its contract inviter, or none, whatever this browser holds.
  const isLinkUsable = !address || (browserRef !== undefined && !isAddressEqual(browserRef, address) && isLoopLink === false)
  const linkInviter = isLinkUsable ? browserRef : undefined
  return saved?.isLocked ? saved.lockedInviter : (saved?.ref ?? linkInviter)
}
