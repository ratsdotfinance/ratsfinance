"use client"

import { UserGroupIcon } from "@hugeicons/core-free-icons"
import { useConnectModal } from "@rainbow-me/rainbowkit"
import { useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { toast } from "sonner"
import { getAddress, isAddress, isAddressEqual, zeroAddress, type Address } from "viem"
import { bsc } from "viem/chains"
import { useAccount, useConfig, useSignMessage } from "wagmi"
import { readContract } from "wagmi/actions"

import { Icon } from "@/components/icon"
import { useInviterName } from "@/components/swap/referral-banner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { CONTRACTS } from "@/config/contracts"
import { useT } from "@/i18n/i18n-provider"
import { inviteAcceptanceMessage, type SavedInvite } from "@/lib/invite-acceptance"
import { ratsReferralAbi } from "@/lib/rats-router"
import { isValidInviteRef, normalizeShortCode } from "@/lib/referral"
import { saveInvite, savedInviteKey, useSavedInvite } from "@/lib/use-accepted-invite"
import { useInvitedBy } from "@/lib/use-inviter"
import { cn } from "@/lib/utils"
import { isUserRejection, shortErrorMessage } from "@/lib/wallet-errors"

const referral = { address: CONTRACTS.referral, abi: ratsReferralAbi, chainId: bsc.id } as const
const POPUP_CLOSED_KEY_PREFIX = "rats-swap:invite-code-popup-closed:"

function wasPopupClosed(wallet: Address) {
  try {
    return localStorage.getItem(POPUP_CLOSED_KEY_PREFIX + wallet) !== null
  } catch {
    return false
  }
}

function rememberPopupClosed(wallet: Address) {
  try {
    localStorage.setItem(POPUP_CLOSED_KEY_PREFIX + wallet, "1")
  } catch {
    return
  }
}

function useCurrentInviter() {
  const { address } = useAccount()
  const browserRef = useInvitedBy()
  const { data: saved } = useSavedInvite(address)
  const linkInviter = browserRef && address && isAddressEqual(browserRef, address) ? undefined : browserRef
  const inviter = saved?.isLocked ? saved.lockedInviter : (saved?.ref ?? linkInviter)
  const isKnown = address === undefined || saved !== undefined
  return { address, inviter, isKnown }
}

function useLinkInviter(onLinked: () => void, onNeedsWallet: () => void) {
  const t = useT()
  const text = t.invite.inviteCode
  const { address } = useAccount()
  const wagmiConfig = useConfig()
  const queryClient = useQueryClient()
  const { signMessageAsync } = useSignMessage()
  const [problem, setProblem] = useState<string>()
  const [isLinking, setIsLinking] = useState(false)

  async function findInviter(ref: string): Promise<Address> {
    if (isAddress(ref, { strict: false })) return getAddress(ref)
    return readContract(wagmiConfig, { ...referral, functionName: "inviterForCode", args: [ref] })
  }

  async function link(input: string) {
    if (!address) {
      onNeedsWallet()
      return
    }
    const ref = normalizeShortCode(input)
    if (!isValidInviteRef(ref)) {
      setProblem(t.profile.notFound)
      return
    }
    setIsLinking(true)
    try {
      const inviter = await findInviter(ref)
      if (inviter === zeroAddress) {
        setProblem(t.profile.notFound)
        return
      }
      const inviterOfInviter = await readContract(wagmiConfig, { ...referral, functionName: "inviterOf", args: [inviter] })
      if (isAddressEqual(inviter, address) || isAddressEqual(inviterOfInviter, address)) {
        setProblem(text.cantUse)
        return
      }
      const signature = await signMessageAsync({ message: inviteAcceptanceMessage(address, inviter) })
      const savedRef = await saveInvite(address, inviter, signature)
      queryClient.setQueryData<SavedInvite>(savedInviteKey(address), { ref: savedRef, isLocked: false })
      toast.success(text.linked)
      onLinked()
    } catch (error) {
      if (isUserRejection(error)) toast(t.invite.link.rejected)
      else toast.error(text.failed, { description: shortErrorMessage(error) })
    } finally {
      setIsLinking(false)
    }
  }

  return { link, problem, clearProblem: () => setProblem(undefined), isLinking }
}

interface InviteCodeFormProps {
  isStacked: boolean
  onLinked: () => void
  onNeedsWallet: () => void
}

function InviteCodeForm({ isStacked, onLinked, onNeedsWallet }: InviteCodeFormProps) {
  const t = useT().invite.inviteCode
  const [code, setCode] = useState("")
  const { link, problem, clearProblem, isLinking } = useLinkInviter(onLinked, onNeedsWallet)

  return (
    <div className="space-y-2">
      <div className={isStacked ? "space-y-3" : "flex gap-3"}>
        <Input
          aria-label={t.placeholder}
          placeholder={t.placeholder}
          value={code}
          onChange={(event) => {
            setCode(event.target.value)
            clearProblem()
          }}
          aria-invalid={problem !== undefined}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="go"
          className="font-bold"
        />
        <Button
          size={isStacked ? "lg" : "default"}
          className={cn(isStacked && "w-full")}
          disabled={code.trim() === "" || isLinking}
          onClick={() => void link(code)}
        >
          {isLinking ? t.linking : t.link}
        </Button>
      </div>
      {problem && <p className="text-sm font-semibold text-destructive">{problem}</p>}
      <p className={cn("text-xs font-semibold text-muted-foreground", isStacked && "text-center")}>{t.lockNote}</p>
    </div>
  )
}

function NewBadge() {
  const t = useT().invite.inviteCode
  return (
    <Badge variant="outline" className="border-gold/50 bg-gold/20 text-[oklch(0.55_0.12_80)] uppercase dark:text-gold">
      {t.new}
    </Badge>
  )
}

function InvitedByCard({ inviter }: { inviter: Address }) {
  const t = useT().invite.inviteCode
  const name = useInviterName(inviter)
  return (
    <Card className="gap-5">
      <CardHeader>
        <CardDescription className="text-xs font-extrabold tracking-[0.053em] uppercase">{t.invitedBy}</CardDescription>
        <CardTitle className="flex items-center gap-3 text-3xl">
          <Icon icon={UserGroupIcon} className="size-8 text-accent-foreground" />
          {`@${name}`}
        </CardTitle>
      </CardHeader>
    </Card>
  )
}

export function InviteCodeCard() {
  const t = useT().invite.inviteCode
  const { openConnectModal } = useConnectModal()
  const { inviter, isKnown } = useCurrentInviter()

  if (!isKnown) return <Skeleton className="h-44 w-full rounded-3xl" />
  if (inviter) return <InvitedByCard inviter={inviter} />
  return (
    <Card className="border-primary">
      <CardHeader>
        <CardTitle className="flex items-center justify-between gap-3 text-xl">
          {t.title}
          <NewBadge />
        </CardTitle>
        <CardDescription>{t.intro}</CardDescription>
      </CardHeader>
      <CardContent className="max-w-xl">
        <InviteCodeForm isStacked={false} onLinked={() => undefined} onNeedsWallet={() => openConnectModal?.()} />
      </CardContent>
    </Card>
  )
}

export function InviteCodePrompt() {
  const t = useT().invite.inviteCode
  const { openConnectModal } = useConnectModal()
  const { address, inviter, isKnown } = useCurrentInviter()
  const [isOpen, setIsOpen] = useState(false)
  const [autoOpenCheckedFor, setAutoOpenCheckedFor] = useState<Address>()

  if (address && isKnown && !inviter && autoOpenCheckedFor !== address) {
    setAutoOpenCheckedFor(address)
    if (!wasPopupClosed(address)) setIsOpen(true)
  }

  if (inviter) return null

  function close() {
    setIsOpen(false)
    if (address) rememberPopupClosed(address)
  }

  function connectFirst() {
    setIsOpen(false)
    openConnectModal?.()
  }

  return (
    <>
      <div className="mx-auto mt-4 flex w-full max-w-md items-center justify-center gap-2">
        <button type="button" onClick={() => setIsOpen(true)} className="text-sm font-extrabold text-primary underline underline-offset-4">
          {t.haveCode}
        </button>
        <NewBadge />
      </div>
      <Dialog open={isOpen} onOpenChange={(open) => (open ? setIsOpen(true) : close())}>
        <DialogContent className="gap-4">
          <DialogHeader>
            <DialogTitle>{t.popupTitle}</DialogTitle>
            <DialogDescription>{t.intro}</DialogDescription>
          </DialogHeader>
          <InviteCodeForm isStacked onLinked={close} onNeedsWallet={connectFirst} />
        </DialogContent>
      </Dialog>
    </>
  )
}
