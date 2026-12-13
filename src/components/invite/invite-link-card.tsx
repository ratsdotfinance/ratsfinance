"use client"

import { ArrowRight01Icon, Copy01Icon, Link01Icon, Tick02Icon } from "@hugeicons/core-free-icons"
import Link from "next/link"
import { useState } from "react"
import { toast } from "sonner"
import { zeroAddress, type Address } from "viem"
import { bsc } from "viem/chains"
import { useConfig, useReadContract, useWriteContract } from "wagmi"
import { waitForTransactionReceipt } from "wagmi/actions"

import { Icon } from "@/components/icon"
import { profilePath } from "@/components/profile-link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { CONTRACTS } from "@/config/contracts"
import { ARE_PROFILES_PUBLIC } from "@/config/features"
import { REFERRAL_QUERY_PARAM } from "@/config/protocol"
import { localizePath } from "@/i18n/config"
import { useLocale, useT } from "@/i18n/i18n-provider"
import { ratsReferralAbi } from "@/lib/rats-router"
import { buildInviteLink, decodeShortCode, isValidShortCode, normalizeShortCode } from "@/lib/referral"
import { isUserRejection, shortErrorMessage } from "@/lib/wallet-errors"

const referral = { address: CONTRACTS.referral, abi: ratsReferralAbi } as const
// Shown without it so the code fits on a phone; the copied link keeps it.
const LINK_SCHEME = /^https?:\/\//
const NOT_CODE_CHARACTERS = /[^a-z0-9]/g

function CopyLinkField({ id, link }: { id: string; link: string }) {
  const t = useT().invite.link
  const [isCopied, setIsCopied] = useState(false)

  async function copyLink() {
    await navigator.clipboard.writeText(link)
    setIsCopied(true)
    toast.success(t.copiedToast)
  }

  return (
    <InputGroup>
      <InputGroupAddon>
        <Icon icon={Link01Icon} />
      </InputGroupAddon>
      <InputGroupInput id={id} readOnly value={link.replace(LINK_SCHEME, "")} className="font-bold" />
      <InputGroupAddon align="inline-end">
        <InputGroupButton onClick={copyLink}>
          <Icon icon={isCopied ? Tick02Icon : Copy01Icon} />
          {isCopied ? t.copied : t.copy}
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  )
}

function LinkRow({ id, label, link }: { id: string; label: string; link: string }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <CopyLinkField id={id} link={link} />
    </div>
  )
}

function useCodeAvailability(code: string) {
  const isValid = isValidShortCode(code)
  const { data: holder } = useReadContract({
    ...referral,
    functionName: "inviterForCode",
    args: [code],
    query: { enabled: isValid },
  })
  return { isValid, isTaken: holder !== undefined && holder !== zeroAddress, isChecked: holder !== undefined }
}

function CreateCodeField({ onCreated }: { onCreated: () => void }) {
  const t = useT().invite.link
  const wagmiConfig = useConfig()
  const { writeContractAsync } = useWriteContract()
  const [code, setCode] = useState("")
  const [isCreating, setIsCreating] = useState(false)
  const { isValid, isTaken, isChecked } = useCodeAvailability(code)

  const problem = code === "" ? undefined : !isValid ? t.invalidCode : isTaken ? t.codeTaken : undefined
  const canCreate = isValid && isChecked && !isTaken && !isCreating

  async function createCode() {
    setIsCreating(true)
    try {
      const hash = await writeContractAsync({ ...referral, chainId: bsc.id, functionName: "claimCode", args: [code] })
      await waitForTransactionReceipt(wagmiConfig, { hash, chainId: bsc.id })
      toast.success(t.codeCreated)
      onCreated()
    } catch (error) {
      if (isUserRejection(error)) toast(t.rejected)
      else toast.error(t.createFailed, { description: shortErrorMessage(error) })
    } finally {
      setIsCreating(false)
    }
  }

  return (
    <div className="space-y-2">
      <Label htmlFor="short-code">{t.shortCode}</Label>
      <InputGroup>
        <InputGroupAddon className="font-bold">?{REFERRAL_QUERY_PARAM}=</InputGroupAddon>
        <InputGroupInput
          id="short-code"
          value={code}
          onChange={(event) => setCode(normalizeShortCode(event.target.value).replace(NOT_CODE_CHARACTERS, ""))}
          maxLength={16}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="done"
          aria-invalid={problem !== undefined}
          className="font-bold"
        />
        <InputGroupAddon align="inline-end">
          <InputGroupButton variant="default" disabled={!canCreate} onClick={createCode}>
            {isCreating ? t.creating : t.create}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      {/* Reserves the line so a message appearing does not push the card's content down. */}
      <p className="min-h-5 text-sm font-semibold text-destructive">{problem}</p>
    </div>
  )
}

export function InviteLinkCard({ address }: { address: Address }) {
  const { invite, profile } = useT()
  const t = invite.link
  const locale = useLocale()
  const { data: storedCode, isPending, refetch } = useReadContract({ ...referral, functionName: "codeOf", args: [address] })
  const code = storedCode ? decodeShortCode(storedCode) : undefined

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-3">
        <CardTitle className="text-xl">{t.title}</CardTitle>
        {ARE_PROFILES_PUBLIC && (
          <Link href={localizePath(locale, profilePath(address, code))} className="inline-flex items-center gap-1 text-sm font-extrabold text-primary">
            {profile.viewProfile}
            <Icon icon={ArrowRight01Icon} className="size-4" />
          </Link>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {isPending ? (
          <Skeleton className="h-24 w-full" />
        ) : code ? (
          <LinkRow id="code-link" label={t.codeLink} link={buildInviteLink(code)} />
        ) : (
          <CreateCodeField onCreated={() => refetch()} />
        )}
        <LinkRow id="wallet-link" label={t.walletLink} link={buildInviteLink(address)} />
      </CardContent>
    </Card>
  )
}
