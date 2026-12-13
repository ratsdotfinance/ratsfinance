"use client"

import { createClient, getClient, type Execute, type ProgressData } from "@relayprotocol/relay-sdk"
import { configureDynamicChains } from "@relayprotocol/relay-sdk/chain-utils"
import { adaptSolanaWallet } from "@relayprotocol/relay-svm-wallet-adapter"
import { PublicKey, type Connection } from "@solana/web3.js"
import { useConnection, useWallet } from "@solana/wallet-adapter-react"
import { useQuery } from "@tanstack/react-query"
import { useState } from "react"
import { toast } from "sonner"
import { createPublicClient, createWalletClient, custom, erc20Abi, http, type Address, type EIP1193Provider } from "viem"
import { bsc } from "viem/chains"
import { useAccount } from "wagmi"

import { SITE_NAME } from "@/config/brand"
import { EVM_NATIVE_CURRENCY, isEvmCurrency, payChainOf, SOLANA_CHAIN_ID, SOLANA_NATIVE_CURRENCY, type PayCoin } from "@/config/cross-chain"
import { useT } from "@/i18n/i18n-provider"
import { fetchCrossChainQuote, type CrossChainQuote, type CrossChainQuoteRequest } from "@/lib/swap-api"
import { isUserRejection, shortErrorMessage } from "@/lib/wallet-errors"

const QUOTE_REFRESH_MS = 30_000
const SOLSCAN_TX_URL = "https://solscan.io/tx/"
const PREVIEW_EVM_PAYER: Address = "0x000000000000000000000000000000000000dEaD"
const PREVIEW_SOLANA_PAYER = "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM"
const SOLANA_CONFIRM_POLL_MS = 2_000
const SOLANA_CONFIRM_TIMEOUT_MS = 180_000

let isRelayClientCreated = false

async function relayClient() {
  if (!isRelayClientCreated) {
    createClient({ source: SITE_NAME })
    await configureDynamicChains()
    isRelayClientCreated = true
  }
  return getClient()
}

export type CrossChainStep = "idle" | "paying" | "bridging"
export type BridgeStage = "confirm" | "sent" | "arriving" | "done" | "refunded"

export interface BridgeOrder {
  stage: BridgeStage
  startedAt: number
  sourceTxUrl?: string
  destinationTxUrl?: string
}

export function usePayerAddress(coin?: PayCoin) {
  const { address } = useAccount()
  const solana = useWallet()
  if (!coin) return undefined
  if (coin.chainId === SOLANA_CHAIN_ID) return solana.publicKey?.toBase58()
  return address
}

export interface CrossChainQuoteParams {
  coin?: PayCoin
  amountIn: bigint
  payer?: string
  trader?: Address
  tokenOut: Address
  slippageBps: number
}

function crossChainQuoteRequest({ coin, amountIn, payer, trader, tokenOut, slippageBps }: CrossChainQuoteParams, preview: boolean): CrossChainQuoteRequest {
  if (!coin) throw new Error("No pay coin")
  const previewPayer = coin.chainId === SOLANA_CHAIN_ID ? PREVIEW_SOLANA_PAYER : PREVIEW_EVM_PAYER
  return {
    originChainId: coin.chainId,
    originCurrency: coin.currency,
    user: payer ?? previewPayer,
    trader: trader ?? PREVIEW_EVM_PAYER,
    tokenOut,
    amountIn,
    slippageBps,
    preview,
  }
}

export function useCrossChainQuote({ enabled, ...params }: CrossChainQuoteParams & { enabled: boolean }) {
  const { coin, amountIn, payer, trader, tokenOut, slippageBps } = params
  return useQuery({
    queryKey: ["cross-chain-quote", coin?.chainId, coin?.currency, amountIn.toString(), payer, trader, tokenOut, slippageBps],
    queryFn: ({ signal }) => fetchCrossChainQuote(crossChainQuoteRequest(params, true), signal),
    enabled: enabled && coin !== undefined && amountIn > BigInt(0),
    refetchInterval: QUOTE_REFRESH_MS,
    retry: false,
  })
}

export function fetchExecutableCrossChainQuote(params: CrossChainQuoteParams & { payer: string; trader: Address }) {
  return fetchCrossChainQuote(crossChainQuoteRequest(params, false))
}

async function waitForSolanaPayment(connection: Connection, signature: string) {
  const deadline = Date.now() + SOLANA_CONFIRM_TIMEOUT_MS
  while (Date.now() < deadline) {
    const {
      value: [status],
    } = await connection.getSignatureStatuses([signature], { searchTransactionHistory: true })
    if (status?.err) throw new Error(`Solana payment failed: ${JSON.stringify(status.err)}`)
    if (status?.confirmationStatus === "confirmed" || status?.confirmationStatus === "finalized") {
      return { blockHash: status.slot.toString(), blockNumber: status.slot, txHash: signature }
    }
    await new Promise((resolve) => setTimeout(resolve, SOLANA_CONFIRM_POLL_MS))
  }
  throw new Error(`Solana payment ${signature} not confirmed after ${SOLANA_CONFIRM_TIMEOUT_MS / 1000}s`)
}

async function readSolanaBalance(connection: Connection, owner: string, coin: PayCoin) {
  const ownerKey = new PublicKey(owner)
  if (coin.currency === SOLANA_NATIVE_CURRENCY) return BigInt(await connection.getBalance(ownerKey))
  const accounts = await connection.getParsedTokenAccountsByOwner(ownerKey, { mint: new PublicKey(coin.currency) })
  return accounts.value.reduce((sum, account) => sum + BigInt(account.account.data.parsed.info.tokenAmount.amount), BigInt(0))
}

async function readEvmBalance(owner: Address, coin: PayCoin) {
  const chain = payChainOf(coin.chainId).evmChain
  if (!chain) throw new Error(`${coin.chainId} is not an EVM chain`)
  const client = createPublicClient({ chain, transport: http() })
  if (!isEvmCurrency(coin.currency) || coin.currency === EVM_NATIVE_CURRENCY) return client.getBalance({ address: owner })
  return client.readContract({ address: coin.currency, abi: erc20Abi, functionName: "balanceOf", args: [owner] })
}

export function usePayCoinBalance(coin?: PayCoin, payer?: string) {
  const { connection } = useConnection()
  return useQuery({
    queryKey: ["pay-coin-balance", coin?.chainId, coin?.currency, payer],
    queryFn: () => {
      if (!coin || !payer) throw new Error("No pay coin or payer")
      if (coin.chainId === SOLANA_CHAIN_ID) return readSolanaBalance(connection, payer, coin)
      return readEvmBalance(payer as Address, coin)
    },
    enabled: coin !== undefined && payer !== undefined,
  })
}

function explorerTxUrl(chainId: number, txHash: string) {
  if (chainId === SOLANA_CHAIN_ID) return `${SOLSCAN_TX_URL}${txHash}`
  const chain = chainId === bsc.id ? bsc : payChainOf(chainId).evmChain
  return `${chain?.blockExplorers?.default.url}/tx/${txHash}`
}

function latestTxLink(progress?: ProgressData) {
  const last = progress?.txHashes?.at(-1)
  return last ? explorerTxUrl(last.chainId, last.txHash) : undefined
}

function firstTxLinkOn(progress: ProgressData, chainId: number) {
  const found = progress.txHashes?.find((tx) => tx.chainId === chainId)
  return found ? explorerTxUrl(found.chainId, found.txHash) : undefined
}

function isRefunded(progress?: ProgressData) {
  return progress?.refunded === true || progress?.currentStepItem?.checkStatus === "refund"
}

function orderFromProgress(order: BridgeOrder, progress: ProgressData, originChainId: number): BridgeOrder {
  const sourceTxUrl = firstTxLinkOn(progress, originChainId)
  if (isRefunded(progress)) return { ...order, stage: "refunded", sourceTxUrl, destinationTxUrl: latestTxLink(progress) }
  const destinationTxUrl = firstTxLinkOn(progress, bsc.id)
  const isFilling = progress.currentStepItem?.progressState === "validating"
  const stage = destinationTxUrl || isFilling ? "arriving" : sourceTxUrl ? "sent" : "confirm"
  return { ...order, stage, sourceTxUrl, destinationTxUrl }
}

interface CrossChainBuyParams {
  coin?: PayCoin
  quote?: CrossChainQuote
  refreshQuote: () => Promise<CrossChainQuote>
  onBought: () => void
}

export function useCrossChainBuy({ coin, quote, refreshQuote, onBought }: CrossChainBuyParams) {
  const { toast: t, bridgeStatus } = useT().swap
  const { address, connector } = useAccount()
  const solana = useWallet()
  const { connection } = useConnection()
  const [step, setStep] = useState<CrossChainStep>("idle")
  const [order, setOrder] = useState<BridgeOrder>()

  async function evmWallet() {
    if (!connector || !address) throw new Error("Connect your wallet first")
    const provider = (await connector.getProvider()) as EIP1193Provider
    return createWalletClient({ account: address, transport: custom(provider) })
  }

  function solanaWallet() {
    const { publicKey, sendTransaction } = solana
    if (!publicKey) throw new Error("Connect your Solana wallet first")
    const wallet = adaptSolanaWallet(publicKey.toBase58(), SOLANA_CHAIN_ID, connection, async (transaction, options) => ({
      signature: await sendTransaction(transaction, connection, options),
    }))
    return { ...wallet, handleConfirmTransactionStep: (signature: string) => waitForSolanaPayment(connection, signature) }
  }

  async function buy() {
    if (!coin || !quote) return
    setStep("paying")
    let lastProgress: ProgressData | undefined
    let currentOrder: BridgeOrder = { stage: "confirm", startedAt: Date.now() }
    setOrder(currentOrder)
    const toastId = toast.loading(t.crossChainSent)
    try {
      const freshQuote = await refreshQuote()
      const isSolana = coin.chainId === SOLANA_CHAIN_ID
      const evm = isSolana ? undefined : await evmWallet()
      const client = await relayClient()
      await client.actions.execute({
        quote: freshQuote.relayQuote as Execute,
        wallet: evm ?? solanaWallet(),
        onProgress: (progress) => {
          lastProgress = progress
          if (progress.txHashes && progress.txHashes.length > 0) {
            setStep("bridging")
            toast.loading(bridgeStatus.arriving, { id: toastId })
          }
          currentOrder = orderFromProgress(currentOrder, progress, coin.chainId)
          setOrder(currentOrder)
        },
      })
      setOrder({ ...currentOrder, stage: "done", destinationTxUrl: currentOrder.destinationTxUrl ?? latestTxLink(lastProgress) })
      const link = latestTxLink(lastProgress)
      toast.success(t.crossChainDone, { id: toastId, action: link ? { label: t.viewTx, onClick: () => window.open(link, "_blank", "noopener") } : undefined })
      onBought()
    } catch (error) {
      if (isRefunded(lastProgress)) setOrder({ ...currentOrder, stage: "refunded", destinationTxUrl: latestTxLink(lastProgress) })
      else setOrder(undefined)
      if (isUserRejection(error)) toast(t.rejected, { id: toastId })
      else toast.error(t.crossChainFailed, { id: toastId, description: shortErrorMessage(error) })
    } finally {
      setStep("idle")
    }
  }

  return { step, buy, order }
}
