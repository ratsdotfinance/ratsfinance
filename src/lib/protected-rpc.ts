import type { Address } from "viem"
import { bsc } from "viem/chains"
import type { Config } from "wagmi"
import { getWalletClient } from "wagmi/actions"

// MEV protection: a wallet sends its transactions through whichever RPC it is set to use, and a normal one shows
// each swap to the public mempool, where bots trade against it. bloXroute's Protect RPC hands transactions to block
// proposers privately instead. A site cannot choose the RPC; it can only ask the wallet to add this one, which the
// trader approves in the wallet. Once added, every swap from that wallet goes through it.
// Not knowable from here: whether the wallet accepted, or which RPC it uses afterwards. Some wallets refuse to change
// the RPC of a network they ship with; the swap then goes out the wallet's normal way.
const PROTECTED_RPC_URL = "https://bsc.rpc.blxrbdn.com"
const PROTECTED_BNB_CHAIN = { ...bsc, name: "BNB Chain (MEV protected)", rpcUrls: { default: { http: [PROTECTED_RPC_URL] } } } as const
const ASKED_KEY_PREFIX = "rats-swap:protected-rpc-asked:"

function askedKey(wallet: Address) {
  return ASKED_KEY_PREFIX + wallet.toLowerCase()
}

function wasAsked(wallet: Address) {
  try {
    return localStorage.getItem(askedKey(wallet)) !== null
  } catch {
    return false
  }
}

function rememberAsked(wallet: Address) {
  try {
    localStorage.setItem(askedKey(wallet), "1")
  } catch {
    // Storage blocked: the wallet is asked again after a reload.
  }
}

// Turning protection off and on again asks every wallet once more.
export function forgetProtectedRpcRequests() {
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(ASKED_KEY_PREFIX)) localStorage.removeItem(key)
    }
  } catch {
    // Nothing was remembered.
  }
}

// Asks the wallet, once per wallet in this browser, to send BNB Chain transactions through the protected RPC.
// Declined or unsupported is fine: the swap that follows uses the wallet's own RPC.
export async function requestProtectedRpcOnce(wagmiConfig: Config, wallet: Address) {
  if (wasAsked(wallet)) return
  rememberAsked(wallet)
  const walletClient = await getWalletClient(wagmiConfig, { chainId: bsc.id })
  await walletClient.addChain({ chain: PROTECTED_BNB_CHAIN }).catch(() => undefined)
}
