"use client"

import { useRouterStatus } from "@/lib/use-protocol-settings"
import { useSwapsLive } from "@/lib/use-swap-quote"

export type SwapsBlockedReason = "swapsPaused" | "swapsStopped" | "swapsUnavailable"

// Why a swap cannot be sent right now: the owner paused or shut down the router, or the server cannot quote.
// undefined while unknown or when swaps work.
export function useSwapsBlockedReason(): SwapsBlockedReason | undefined {
  const status = useRouterStatus()
  const isLive = useSwapsLive()
  if (status === "paused") return "swapsPaused"
  if (status === "shutdown") return "swapsStopped"
  if (isLive === false) return "swapsUnavailable"
  return undefined
}
