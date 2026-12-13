import type { Address } from "viem"

// What a wallet signs to accept an invite, so the invite can be kept on the server and follow the wallet to another
// browser or device. The server rebuilds this exact text to check the signature, so it is not translated.
export function inviteAcceptanceMessage(wallet: Address, inviter: Address) {
  return `RATS Swap: accept invite from ${inviter}\nWallet: ${wallet}`
}

// The server's answer about a wallet: the inviter it has on record, whether the contract has already locked the
// wallet's inviter (after its first swap with an invite only the contract owner can change it), and that inviter.
export interface SavedInvite {
  ref?: Address
  isLocked: boolean
  lockedInviter?: Address
}

export const INVITE_ENDPOINT = "/api/invite"
