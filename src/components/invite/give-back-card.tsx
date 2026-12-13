"use client"

import { useState } from "react"

import { InfoRow } from "@/components/swap/swap-info"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { CONTRACTS } from "@/config/contracts"
import { BPS_DENOMINATOR, MAX_GIVE_BACK_BPS } from "@/config/protocol"
import { useT } from "@/i18n/i18n-provider"
import { formatBps } from "@/lib/format"
import { ratsReferralAbi } from "@/lib/rats-router"
import { useContractAction } from "@/lib/use-contract-action"

const GIVE_BACK_STEP_BPS = 500

interface GiveBackCardProps {
  savedBps: number
  level1ShareBps: number
}

function ConfirmDialog({
  chosenBps,
  isOn,
  disabled,
  isBusy,
  onConfirm,
}: {
  chosenBps: number
  isOn: boolean
  disabled: boolean
  isBusy: boolean
  onConfirm: () => void
}) {
  const t = useT().invite.giveBack
  const percent = formatBps(chosenBps)
  return (
    <Dialog>
      <DialogTrigger render={<Button className="w-full" disabled={disabled} />}>
        {isBusy ? t.confirming : isOn ? t.raise(percent) : t.turnOn(percent)}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.confirmTitle(percent)}</DialogTitle>
          <DialogDescription>{t.confirmBody}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>{t.cancel}</DialogClose>
          <DialogClose render={<Button onClick={onConfirm} />}>{t.confirm}</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function GiveBackCard({ savedBps, level1ShareBps }: GiveBackCardProps) {
  const t = useT().invite.giveBack
  const { run, write, isBusy } = useContractAction()
  const isOn = savedBps > 0
  const [isSwitchedOn, setIsSwitchedOn] = useState(isOn)
  const lowestBps = Math.max(savedBps, GIVE_BACK_STEP_BPS)
  const [chosenBps, setChosenBps] = useState(lowestBps)
  const friendsShareBps = (level1ShareBps * chosenBps) / BPS_DENOMINATOR
  const isAtMax = savedBps >= MAX_GIVE_BACK_BPS

  function save() {
    void run(
      "giveBack",
      () => write({ address: CONTRACTS.referral, abi: ratsReferralAbi, functionName: "setGiveBack", args: [chosenBps] }),
      t.saved(formatBps(chosenBps))
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">{t.title}</CardTitle>
        <CardAction>
          <Switch checked={isSwitchedOn} disabled={isOn} onCheckedChange={setIsSwitchedOn} aria-label={t.title} />
        </CardAction>
      </CardHeader>
      {isSwitchedOn && (
        <CardContent className="space-y-5">
          <div className="space-y-4">
            <div className="text-right text-3xl font-black tabular-nums">{formatBps(chosenBps)}</div>
            <Slider
              value={[chosenBps]}
              min={0}
              max={MAX_GIVE_BACK_BPS}
              step={GIVE_BACK_STEP_BPS}
              aria-label={t.title}
              disabled={isAtMax || isBusy}
              onValueChange={(value) => setChosenBps(Math.max(lowestBps, Array.isArray(value) ? value[0] : value))}
            />
          </div>
          <div className="space-y-2.5 rounded-2xl border-2 border-dashed p-4 text-sm">
            <InfoRow label={t.friendsEarn}>{t.ofTheirFees(formatBps(friendsShareBps))}</InfoRow>
            <InfoRow label={t.youKeep}>{t.ofTheirFees(formatBps(level1ShareBps - friendsShareBps))}</InfoRow>
          </div>
          {chosenBps > savedBps && <ConfirmDialog chosenBps={chosenBps} isOn={isOn} disabled={isBusy} isBusy={isBusy} onConfirm={save} />}
        </CardContent>
      )}
    </Card>
  )
}
