"use client"

import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { useT } from "@/i18n/i18n-provider"
import { formatBps, formatUsd } from "@/lib/format"
import type { PriceImpact } from "@/lib/price-impact"

interface ImpactConfirmDialogProps {
  isOpen: boolean
  priceImpact: PriceImpact
  onClose: () => void
  onConfirm: () => void
}

// The last step before a swap that loses most of its value: the trader has to type a word, so it cannot be done by
// tapping through.
export function ImpactConfirmDialog({ isOpen, priceImpact, onClose, onConfirm }: ImpactConfirmDialogProps) {
  const t = useT().swap
  const [typed, setTyped] = useState("")
  const isConfirmed = typed.trim().toLowerCase() === t.impactConfirm.word

  function close() {
    setTyped("")
    onClose()
  }

  function confirm() {
    close()
    onConfirm()
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && close()}>
      <DialogContent className="gap-4">
        <DialogHeader>
          <DialogTitle className="text-destructive">{t.impactConfirm.title(formatBps(priceImpact.lossBps))}</DialogTitle>
          <DialogDescription>
            {priceImpact.lossUsd !== undefined && `${t.impactConfirm.lossUsd(formatUsd(priceImpact.lossUsd))} `}
            {t.impactConfirm.prompt(t.impactConfirm.word)}
          </DialogDescription>
        </DialogHeader>
        <Input
          autoFocus
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="done"
          aria-label={t.impactConfirm.prompt(t.impactConfirm.word)}
          placeholder={t.impactConfirm.word}
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
        />
        <Button size="lg" variant="destructive" className="w-full" disabled={!isConfirmed} onClick={confirm}>
          {t.action.swapAnyway}
        </Button>
      </DialogContent>
    </Dialog>
  )
}
