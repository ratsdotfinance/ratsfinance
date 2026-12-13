"use client"

import { useReadContract, useReadContracts } from "wagmi"

import { CONTRACTS } from "@/config/contracts"
import { FEE_SETTINGS_CONTRACTS, feeSettingsFromContract, STARTING_FEE_SETTINGS } from "@/lib/protocol-settings"
import { ratsRouterAbi, ROUTER_STATUSES } from "@/lib/rats-router"

const SETTINGS_FRESH_MS = 60_000

export function useFeeSettings() {
  const { data } = useReadContracts({ allowFailure: false, contracts: FEE_SETTINGS_CONTRACTS, query: { staleTime: SETTINGS_FRESH_MS } })
  return data ? feeSettingsFromContract(data) : STARTING_FEE_SETTINGS
}

export function useRouterStatus() {
  const { data } = useReadContract({ address: CONTRACTS.router, abi: ratsRouterAbi, functionName: "status", query: { staleTime: SETTINGS_FRESH_MS } })
  return data === undefined ? undefined : ROUTER_STATUSES[data]
}
