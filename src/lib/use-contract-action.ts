"use client"

import { useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { toast } from "sonner"
import type { Hash } from "viem"
import { bsc } from "viem/chains"
import { useConfig, useWriteContract } from "wagmi"
import { waitForTransactionReceipt } from "wagmi/actions"

import { useT } from "@/i18n/i18n-provider"
import { isUserRejection, shortErrorMessage } from "@/lib/wallet-errors"

// Sends one contract transaction, waits for it, tells the user how it went and refreshes every contract read.
// Returns the block it landed in, so a page can ask the server for data through that block.
export function useContractAction() {
  const t = useT().common
  const wagmiConfig = useConfig()
  const queryClient = useQueryClient()
  const { writeContractAsync } = useWriteContract()
  const [busyAction, setBusyAction] = useState<string>()

  async function run(action: string, send: () => Promise<Hash>, doneMessage: string) {
    setBusyAction(action)
    try {
      const receipt = await waitForTransactionReceipt(wagmiConfig, { hash: await send(), chainId: bsc.id })
      toast.success(doneMessage)
      await queryClient.invalidateQueries()
      return receipt.blockNumber
    } catch (error) {
      if (isUserRejection(error)) toast(t.rejected)
      else toast.error(t.transactionFailed, { description: shortErrorMessage(error) })
      return undefined
    } finally {
      setBusyAction(undefined)
    }
  }

  const write: typeof writeContractAsync = (request) => writeContractAsync({ ...request, chainId: bsc.id } as Parameters<typeof writeContractAsync>[0])
  return { run, write, busyAction, isBusy: busyAction !== undefined }
}
