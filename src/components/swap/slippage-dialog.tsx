"use client"

import { Settings02Icon } from "@hugeicons/core-free-icons"

import { Icon } from "@/components/icon"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Switch } from "@/components/ui/switch"
import { MAX_SLIPPAGE_BPS, SLIPPAGE_PRESETS_BPS } from "@/config/protocol"
import { bpsToPercent, percentToBps } from "@/lib/fees"
import { useT } from "@/i18n/i18n-provider"
import { formatBps } from "@/lib/format"

interface SlippageDialogProps {
  slippageBps: number
  onSlippageChange: (bps: number) => void
  mevProtection: { isOn: boolean; onChange: (isOn: boolean) => void }
}

function parseSlippagePercent(input: string) {
  const bps = percentToBps(Number(input))
  return Number.isFinite(bps) && bps > 0 && bps <= MAX_SLIPPAGE_BPS ? bps : undefined
}

export function SlippageDialog({ slippageBps, onSlippageChange, mevProtection }: SlippageDialogProps) {
  const { slippage: t, mevProtection: mevLabel } = useT().swap
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground" />}>
        <Icon icon={Settings02Icon} className="size-5" />
        {formatBps(slippageBps)}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.title}</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-3 gap-2">
          {SLIPPAGE_PRESETS_BPS.map((presetBps) => (
            <Button
              key={presetBps}
              variant={presetBps === slippageBps ? "default" : "outline"}
              onClick={() => onSlippageChange(presetBps)}
            >
              {formatBps(presetBps)}
            </Button>
          ))}
        </div>
        <InputGroup>
          <InputGroupInput
            inputMode="decimal"
            placeholder={t.custom}
            defaultValue={bpsToPercent(slippageBps)}
            onChange={(event) => {
              const bps = parseSlippagePercent(event.target.value)
              if (bps) onSlippageChange(bps)
            }}
          />
          <InputGroupAddon align="inline-end">%</InputGroupAddon>
        </InputGroup>
        <label className="flex items-center justify-between gap-4 border-t-2 pt-5 text-base font-extrabold">
          {mevLabel}
          <Switch checked={mevProtection.isOn} onCheckedChange={mevProtection.onChange} />
        </label>
      </DialogContent>
    </Dialog>
  )
}
