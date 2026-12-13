"use client"

import { useSyncExternalStore } from "react"

import { forgetProtectedRpcRequests } from "@/lib/protected-rpc"

// The trader's choice to have swaps sent through a protected RPC. On unless they turn it off; remembered in this
// browser.
const STORAGE_KEY = "rats-swap:mev-protection"
const OFF = "off"
const CHANGE_EVENT = "rats-swap:mev-protection-change"

function readIsOn() {
  try {
    return localStorage.getItem(STORAGE_KEY) !== OFF
  } catch {
    return true
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange)
  window.addEventListener(CHANGE_EVENT, onChange)
  return () => {
    window.removeEventListener("storage", onChange)
    window.removeEventListener(CHANGE_EVENT, onChange)
  }
}

function saveIsOn(isOn: boolean) {
  try {
    if (isOn) localStorage.removeItem(STORAGE_KEY)
    else localStorage.setItem(STORAGE_KEY, OFF)
  } catch {
    // Storage blocked: the choice lasts until the page reloads.
  }
  if (isOn) forgetProtectedRpcRequests()
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

export function useMevProtection() {
  const isOn = useSyncExternalStore(subscribe, readIsOn, () => true)
  return { isOn, setIsOn: saveIsOn }
}
