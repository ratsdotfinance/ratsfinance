"use client"

import { Alert02Icon, Wallet01Icon } from "@hugeicons/core-free-icons"
import { ConnectButton } from "@rainbow-me/rainbowkit"
import { WalletReadyState } from "@solana/wallet-adapter-base"
import { useWallet } from "@solana/wallet-adapter-react"
import { useState } from "react"

import { Icon } from "@/components/icon"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { BNB_PAY_CHAIN, PAY_CHAINS, payChainOf, SOLANA_CHAIN_ID } from "@/config/cross-chain"
import { useT } from "@/i18n/i18n-provider"
import { shortAddress } from "@/lib/format"
import { cn } from "@/lib/utils"

interface ConnectWalletButtonProps {
  size?: "sm" | "default" | "lg"
  className?: string
  offersSolana?: boolean
}

// The widest a shortened address gets, in the shape RainbowKit shows it.
const WIDEST_ADDRESS_LABEL = "0xDD…DDDD"
const DETECTED_WALLET_STATES = [WalletReadyState.Installed, WalletReadyState.Loadable]
const SOLANA_LOGO_URL = payChainOf(SOLANA_CHAIN_ID).logoUrl
const EVM_WALLET_CHAINS = [BNB_PAY_CHAIN, ...PAY_CHAINS.filter((payChain) => payChain.evmChain)]

const walletRowClassName =
  "flex w-full items-center gap-3 rounded-2xl border-2 border-transparent px-3 py-2.5 text-left font-extrabold select-none hover:bg-muted active:bg-muted"

export function SolanaWalletList({ onPicked }: { onPicked: () => void }) {
  const t = useT().swap.tokenSelect
  const { wallets, select } = useWallet()
  const detected = wallets.filter((wallet) => DETECTED_WALLET_STATES.includes(wallet.readyState))

  if (detected.length === 0) return <p className="py-8 text-center font-semibold text-muted-foreground">{t.noSolanaWallet}</p>

  return (
    <div className="-mx-2 space-y-1 px-2">
      {detected.map((wallet) => (
        <button
          key={wallet.adapter.name}
          type="button"
          onClick={() => {
            select(wallet.adapter.name)
            onPicked()
          }}
          className={walletRowClassName}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={wallet.adapter.icon} alt="" aria-hidden className="size-10 rounded-xl" />
          {wallet.adapter.name}
        </button>
      ))}
    </div>
  )
}

interface WalletChooserProps {
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  evmAddress?: string
  evmChainId?: number
  onPickEvm: () => void
}

function WalletChooser({ isOpen, onOpenChange, evmAddress, evmChainId, onPickEvm }: WalletChooserProps) {
  const t = useT()
  const solana = useWallet()
  const [isPickingSolana, setIsPickingSolana] = useState(false)
  const solanaAddress = solana.publicKey?.toBase58()

  function close() {
    onOpenChange(false)
    setIsPickingSolana(false)
  }

  function pickEvm() {
    close()
    onPickEvm()
  }

  function chainLogo(logoUrl: string) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={logoUrl} alt="" aria-hidden className="size-10 rounded-full" />
  }

  return (
    <Dialog open={isOpen} onOpenChange={(nextIsOpen) => (nextIsOpen ? onOpenChange(true) : close())}>
      <DialogContent className="gap-4">
        <DialogHeader>
          <DialogTitle>{isPickingSolana ? t.swap.tokenSelect.solanaWalletTitle : t.wallet.connect}</DialogTitle>
        </DialogHeader>
        {isPickingSolana ? (
          <SolanaWalletList onPicked={close} />
        ) : (
          <div className="-mx-2 space-y-1 px-2">
            {EVM_WALLET_CHAINS.map((walletChain) => (
              <button key={walletChain.id} type="button" onClick={pickEvm} className={walletRowClassName}>
                {chainLogo(walletChain.logoUrl)}
                <span className="min-w-0 flex-1 truncate">{walletChain.name}</span>
                {evmAddress && evmChainId === walletChain.id && <span className="shrink-0 text-sm text-muted-foreground">{evmAddress}</span>}
              </button>
            ))}
            {solanaAddress ? (
              <div className={cn(walletRowClassName, "hover:bg-transparent active:bg-transparent")}>
                {chainLogo(SOLANA_LOGO_URL)}
                <span className="min-w-0 flex-1 truncate">
                  Solana
                  <span className="block text-sm text-muted-foreground">{shortAddress(solanaAddress)}</span>
                </span>
                <Button size="sm" variant="outline" className="shrink-0" onClick={() => void solana.disconnect()}>
                  {t.wallet.disconnect}
                </Button>
              </div>
            ) : (
              <button type="button" onClick={() => setIsPickingSolana(true)} className={walletRowClassName}>
                {chainLogo(SOLANA_LOGO_URL)}
                <span className="min-w-0 flex-1 truncate">Solana</span>
              </button>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

// "Connect wallet" and the connected address are different widths, and the wallet reconnects a moment after the page
// loads. An invisible copy of each is laid out in the same grid cell as the real button, so the button is as wide as
// the wider of the two from the first paint and nothing beside it moves.
export function ConnectWalletButton({ size = "sm", className, offersSolana = false }: ConnectWalletButtonProps) {
  const t = useT().wallet
  const solana = useWallet()
  const [isChooserOpen, setIsChooserOpen] = useState(false)
  const solanaAddress = offersSolana ? solana.publicKey?.toBase58() : undefined
  const solanaLogo = (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={SOLANA_LOGO_URL} alt="" aria-hidden className="size-4 rounded-full" />
  )
  const connectLabel = (
    <>
      <Icon icon={Wallet01Icon} data-icon="inline-start" />
      {t.connect}
    </>
  )
  const addressLabel = (address: string) => (
    <>
      <span className="size-2 rounded-full bg-primary" aria-hidden />
      {address}
      {solanaAddress && solanaLogo}
    </>
  )

  return (
    <ConnectButton.Custom>
      {({ account, chain, mounted, openAccountModal, openChainModal, openConnectModal }) => {
        const isConnected = mounted && account !== undefined && chain !== undefined
        const isOnPayChain = isConnected && PAY_CHAINS.some((payChain) => payChain.evmChain?.id === chain.id)
        const openEvm = isConnected ? openAccountModal : openConnectModal
        const openWallets = offersSolana ? () => setIsChooserOpen(true) : openEvm
        return (
          <>
            <span className={cn("inline-grid *:[grid-area:1/1]", className)}>
              <Button size={size} className="invisible" tabIndex={-1} aria-hidden>
                {connectLabel}
              </Button>
              <Button size={size} variant="outline" className="invisible normal-case" tabIndex={-1} aria-hidden>
                {addressLabel(WIDEST_ADDRESS_LABEL)}
              </Button>
              {isConnected && chain.unsupported && !(offersSolana && isOnPayChain) ? (
                <Button size={size} variant="destructive" onClick={openChainModal}>
                  <Icon icon={Alert02Icon} data-icon="inline-start" />
                  {t.wrongNetwork}
                </Button>
              ) : isConnected ? (
                <Button size={size} variant="outline" className="normal-case" onClick={openWallets}>
                  {addressLabel(account.displayName)}
                </Button>
              ) : solanaAddress ? (
                <Button size={size} variant="outline" className="normal-case" onClick={openWallets}>
                  {solanaLogo}
                  {shortAddress(solanaAddress)}
                </Button>
              ) : (
                <Button size={size} className={cn(!mounted && "invisible")} onClick={openWallets}>
                  {connectLabel}
                </Button>
              )}
            </span>
            {offersSolana && (
              <WalletChooser
                isOpen={isChooserOpen}
                onOpenChange={setIsChooserOpen}
                evmAddress={isConnected ? account.displayName : undefined}
                evmChainId={isConnected ? chain.id : undefined}
                onPickEvm={openEvm}
              />
            )}
          </>
        )
      }}
    </ConnectButton.Custom>
  )
}
