"use client"

import "@rainbow-me/rainbowkit/styles.css"

import { cssStringFromTheme, darkTheme, lightTheme, RainbowKitProvider } from "@rainbow-me/rainbowkit"
import type { Adapter } from "@solana/wallet-adapter-base"
import { ConnectionProvider, WalletProvider } from "@solana/wallet-adapter-react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { ThemeProvider, useTheme } from "next-themes"
import { useEffect, useState, type ReactNode } from "react"
import { WagmiProvider } from "wagmi"

import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { PAGE_BACKGROUND, WALLET_MODAL_ACCENT } from "@/config/brand"
import { SOLANA_RPC_URL } from "@/config/cross-chain"
import { getWagmiConfig } from "@/config/wagmi"
import { localeTag, type Locale } from "@/i18n/config"

const SOLANA_STANDARD_WALLETS_ONLY: Adapter[] = []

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

export function Providers({ locale, children }: { locale: Locale; children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient())

  return (
    <ThemeProvider attribute="class" defaultTheme="light" disableTransitionOnChange>
      <StatusBarColor />
      <WagmiProvider config={getWagmiConfig(locale)}>
        <QueryClientProvider client={queryClient}>
          <RainbowKitProvider theme={null} locale={localeTag(locale)}>
            <style>{WALLET_MODAL_THEME_CSS}</style>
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
