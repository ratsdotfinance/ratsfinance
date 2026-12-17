"use client"

import { Settings02Icon } from "@hugeicons/core-free-icons"
import { formatGwei } from "viem"
import { bsc } from "viem/chains"
import { useFeeHistory } from "wagmi"

import { Icon } from "@/components/icon"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Switch } from "@/components/ui/switch"
import { DEFAULT_SLIPPAGE_BPS, MAX_SLIPPAGE_BPS } from "@/config/protocol"
import { useT } from "@/i18n/i18n-provider"
import { bpsToPercent, percentToBps } from "@/lib/fees"
import { formatBps } from "@/lib/format"

export const GAS_SPEEDS = ["default", "slow", "medium", "fast", "instant"] as const
export type GasSpeed = (typeof GAS_SPEEDS)[number]
export const AUTO_SLIPPAGE = "auto"
export type Slippage = typeof AUTO_SLIPPAGE | number

const SLIPPAGE_PRESETS_BPS = [50, 100, 500] as const
const GAS_HISTORY_BLOCKS = 20
const GAS_PERCENTILE_BY_SPEED = { slow: 25, medium: 50, fast: 75, instant: 95 } as const
const PRICED_SPEEDS = ["slow", "medium", "fast", "instant"] as const
const GWEI_SIGNIFICANT_DIGITS = 3

export interface LiquiditySettings {
  gasSpeed: GasSpeed
  slippage: Slippage
  isMevProtected: boolean
}

interface LiquiditySettingsDialogProps {
  settings: LiquiditySettings
  gasPrices: Partial<Record<GasSpeed, bigint>>
  onChange: (settings: LiquiditySettings) => void
  exactApproval?: { isOn: boolean; onChange: (isOn: boolean) => void }
}

export function slippageBpsOf(slippage: Slippage) {
  return slippage === AUTO_SLIPPAGE ? DEFAULT_SLIPPAGE_BPS : slippage
}

// Each speed's gas price is that percentile of the tips paid in the last blocks, averaged, plus the base fee.
// Default leaves the price to the wallet.
export function useGasPrices(): Partial<Record<GasSpeed, bigint>> {
  const { data } = useFeeHistory({
    blockCount: GAS_HISTORY_BLOCKS,
    rewardPercentiles: PRICED_SPEEDS.map((speed) => GAS_PERCENTILE_BY_SPEED[speed]),
    chainId: bsc.id,
  })
  if (!data?.reward || data.reward.length === 0) return {}
  const rewards = data.reward
  const baseFee = data.baseFeePerGas.at(-1) ?? BigInt(0)
  const prices: Partial<Record<GasSpeed, bigint>> = {}
  PRICED_SPEEDS.forEach((speed, column) => {
    const total = rewards.reduce((sum, blockRewards) => sum + blockRewards[column], BigInt(0))
    prices[speed] = baseFee + total / BigInt(rewards.length)
  })
  return prices
}

function formatGasPrice(price: bigint) {
  return Number(formatGwei(price)).toLocaleString("en-US", { maximumSignificantDigits: GWEI_SIGNIFICANT_DIGITS })
}

function parseSlippagePercent(input: string) {
  const bps = percentToBps(Number(input))
  return Number.isFinite(bps) && bps > 0 && bps <= MAX_SLIPPAGE_BPS ? bps : undefined
}

export function LiquiditySettingsDialog({ settings, gasPrices, onChange, exactApproval }: LiquiditySettingsDialogProps) {
  const t = useT()
  const copy = t.liquidity.settings
  const isCustomSlippage = settings.slippage !== AUTO_SLIPPAGE && !SLIPPAGE_PRESETS_BPS.some((preset) => preset === settings.slippage)

  return (
    <Dialog>
      <DialogTrigger render={<Button variant="ghost" size="sm" aria-label={copy.title} className="gap-1.5 text-muted-foreground" />}>
        <Icon icon={Settings02Icon} className="size-5" />
        {settings.slippage === AUTO_SLIPPAGE ? copy.auto : formatBps(settings.slippage)}
      </DialogTrigger>
      <DialogContent className="gap-5">
        <DialogHeader>
          <DialogTitle>{copy.title}</DialogTitle>
        </DialogHeader>
        <section className="space-y-2">
          <h3 className="text-sm font-extrabold text-muted-foreground">{copy.gas}</h3>
          <div className="grid grid-cols-5 gap-1.5">
            {GAS_SPEEDS.map((speed) => {
              const price = gasPrices[speed]
              return (
                <Button
                  key={speed}
                  variant={speed === settings.gasSpeed ? "default" : "outline"}
                  onClick={() => onChange({ ...settings, gasSpeed: speed })}
                  className="h-auto flex-col gap-0.5 px-1 py-2 text-xs"
                >
                  {copy.gasSpeeds[speed]}
                  {speed !== "default" && <span className="text-[11px] font-semibold opacity-80 tabular-nums">{price === undefined ? "…" : formatGasPrice(price)}</span>}
                </Button>
              )
            })}
          </div>
        </section>
        <section className="space-y-2">
          <h3 className="text-sm font-extrabold text-muted-foreground">{copy.slippage}</h3>
          <div className="grid grid-cols-4 gap-1.5">
            <Button variant={settings.slippage === AUTO_SLIPPAGE ? "default" : "outline"} onClick={() => onChange({ ...settings, slippage: AUTO_SLIPPAGE })}>
              {copy.auto}
            </Button>
            {SLIPPAGE_PRESETS_BPS.map((presetBps) => (
              <Button key={presetBps} variant={presetBps === settings.slippage ? "default" : "outline"} onClick={() => onChange({ ...settings, slippage: presetBps })}>
                {formatBps(presetBps)}
              </Button>
            ))}
          </div>
          <InputGroup className={isCustomSlippage ? "border-primary" : undefined}>
            <InputGroupInput
              inputMode="decimal"
              placeholder={copy.custom}
              defaultValue={isCustomSlippage ? bpsToPercent(slippageBpsOf(settings.slippage)) : undefined}
              onChange={(event) => {
                const bps = parseSlippagePercent(event.target.value)
                if (bps) onChange({ ...settings, slippage: bps })
              }}
            />
            <InputGroupAddon align="inline-end">%</InputGroupAddon>
          </InputGroup>
        </section>
        <label className="flex items-center justify-between gap-4 border-t-2 pt-5 text-base font-extrabold">
          {t.swap.mevProtection}
          <Switch checked={settings.isMevProtected} onCheckedChange={(isOn) => onChange({ ...settings, isMevProtected: isOn })} />
        </label>
        {exactApproval && (
          <label className="flex items-center justify-between gap-4 text-base font-extrabold">
            {t.swap.exactApproval}
            <Switch checked={exactApproval.isOn} onCheckedChange={exactApproval.onChange} />
          </label>
        )}
      </DialogContent>
    </Dialog>
  )
}
