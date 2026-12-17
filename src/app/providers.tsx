"use client"

import "@rainbow-me/rainbowkit/styles.css"

import { cssStringFromTheme, darkTheme, lightTheme, RainbowKitProvider } from "@rainbow-me/rainbowkit"
import type { Adapter } from "@solana/wallet-adapter-base"
import { ConnectionProvider, WalletProvider } from "@solana/wallet-adapter-react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { ThemeProvider, useTheme } from "next-themes"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { useAccount, useConnect, useSwitchChain, WagmiProvider } from "wagmi"
import { bsc } from "wagmi/chains"

import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { PAGE_BACKGROUND, WALLET_MODAL_ACCENT } from "@/config/brand"
import { PAY_CHAINS, SOLANA_RPC_URL } from "@/config/cross-chain"
import { getWagmiConfig } from "@/config/wagmi"
import { localeTag, type Locale } from "@/i18n/config"

const SOLANA_STANDARD_WALLETS_ONLY: Adapter[] = []
const BINANCE_WALLET_ID = "binance"

const WALLET_MODAL_THEME_OPTIONS = { borderRadius: "large", fontStack: "system" } as const
const walletModalLightTheme = lightTheme({ ...WALLET_MODAL_THEME_OPTIONS, ...WALLET_MODAL_ACCENT.light })
const walletModalDarkTheme = darkTheme({ ...WALLET_MODAL_THEME_OPTIONS, ...WALLET_MODAL_ACCENT.dark })

// Static CSS keyed on next-themes' `.dark` class, so server and client render the same markup.
const WALLET_MODAL_THEME_CSS = `
  :root [data-rk] { ${cssStringFromTheme(walletModalLightTheme)} }
  html.dark [data-rk] { ${cssStringFromTheme(walletModalDarkTheme, { extends: walletModalLightTheme })} }
`

// The theme is a class on <html>, not the phone's own setting, so the status bar colour is kept in step from here.
function StatusBarColor() {
  const { resolvedTheme } = useTheme()
  useEffect(() => {
    const color = resolvedTheme === "dark" ? PAGE_BACKGROUND.dark : PAGE_BACKGROUND.light
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", color)
  }, [resolvedTheme])
  return null
}

function isInBinanceApp() {
  return (window as { ethereum?: { isBinance?: boolean } }).ethereum?.isBinance === true
}

function BinanceAppAutoConnect() {
  const { status } = useAccount()
  const { connect, connectors } = useConnect()
  const hasTried = useRef(false)
  useEffect(() => {
    if (hasTried.current || status !== "disconnected" || !isInBinanceApp()) return
    const binance = connectors.find((connector) => connector.id === BINANCE_WALLET_ID)
    if (!binance) return
    hasTried.current = true
    connect({ connector: binance })
  }, [status, connectors, connect])
  return null
}

function SwitchToBnbChain() {
  const { status, chainId } = useAccount()
  const { switchChain } = useSwitchChain()
  const askedChainId = useRef<number>(undefined)
  useEffect(() => {
    if (status !== "connected" || chainId === undefined || chainId === bsc.id) return
    if (PAY_CHAINS.some((chain) => chain.id === chainId) || askedChainId.current === chainId) return
    askedChainId.current = chainId
    switchChain({ chainId: bsc.id })
  }, [status, chainId, switchChain])
  return null
}

export function Providers({ locale, children }: { locale: Locale; children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient())

  return (
    <ThemeProvider attribute="class" defaultTheme="light" disableTransitionOnChange>
      <StatusBarColor />
      <WagmiProvider config={getWagmiConfig(locale)}>
        <QueryClientProvider client={queryClient}>
          <RainbowKitProvider theme={null} locale={localeTag(locale)}>
            <style>{WALLET_MODAL_THEME_CSS}</style>
            <BinanceAppAutoConnect />
            <SwitchToBnbChain />
            <ConnectionProvider endpoint={SOLANA_RPC_URL}>
              <WalletProvider wallets={SOLANA_STANDARD_WALLETS_ONLY} autoConnect>
                <TooltipProvider>
                  {children}
                  <Toaster position="bottom-center" />
                </TooltipProvider>
              </WalletProvider>
            </ConnectionProvider>
          </RainbowKitProvider>
        </QueryClientProvider>
      </WagmiProvider>
    </ThemeProvider>
  )
}
