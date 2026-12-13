import { getDefaultConfig } from "@rainbow-me/rainbowkit"
import {
  binanceWallet,
  bitgetWallet,
  imTokenWallet,
  injectedWallet,
  metaMaskWallet,
  okxWallet,
  safepalWallet,
  tokenPocketWallet,
  trustWallet,
  walletConnectWallet,
} from "@rainbow-me/rainbowkit/wallets"
import { http, type Config } from "wagmi"
import { bsc } from "wagmi/chains"

import { SITE_NAME } from "@/config/brand"
import type { Locale } from "@/i18n/config"
import { getDictionary } from "@/i18n/dictionaries"

// Browser-extension wallets work without this; WalletConnect (mobile QR) needs a real ID from cloud.reown.com.
const WALLETCONNECT_PROJECT_ID = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID ?? "rats-swap-dev"

// Ordered for Chinese BNB Chain traders, who mostly use OKX, Binance and Bitget wallets rather than MetaMask.
const RECOMMENDED_WALLETS = [okxWallet, binanceWallet, bitgetWallet, tokenPocketWallet, imTokenWallet, trustWallet]
const MORE_WALLETS = [metaMaskWallet, safepalWallet, walletConnectWallet, injectedWallet]

// Optional: a private RPC in production, or a local fork (anvil) for testing. Falls back to the public BNB Chain RPC.
const BSC_RPC_URL = process.env.NEXT_PUBLIC_BSC_RPC_URL

const configsByLocale = new Map<Locale, Config>()

function createWagmiConfig(locale: Locale) {
  const labels = getDictionary(locale).wallet
  return getDefaultConfig({
    appName: SITE_NAME,
    projectId: WALLETCONNECT_PROJECT_ID,
    chains: [bsc],
    transports: { [bsc.id]: http(BSC_RPC_URL) },
    ssr: true,
    wallets: [
      { groupName: labels.recommendedGroup, wallets: RECOMMENDED_WALLETS },
      { groupName: labels.moreGroup, wallets: MORE_WALLETS },
    ],
  })
}

// One config per page load: switching language changes the root layout, which reloads the page.
export function getWagmiConfig(locale: Locale) {
  const existing = configsByLocale.get(locale)
  if (existing) return existing
  const config = createWagmiConfig(locale)
  configsByLocale.set(locale, config)
  return config
}
