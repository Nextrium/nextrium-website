export const SUPPORTED_CURRENCIES = [
  'USD',
  'NGN',
  'USDT',
  'USDC',
  'ADA',
  'BTC',
  'ETH',
  'SOL',
] as const

export type CurrencyCode = (typeof SUPPORTED_CURRENCIES)[number]
export type BudgetMode = 'none' | 'fixed' | 'range' | 'negotiable' | 'custom'

export interface CurrencyMeta {
  code: CurrencyCode
  label: string
  symbol: string
  decimals: number
  isCrypto: boolean
  coingeckoId: string | null
}

export const CURRENCY_META: Record<CurrencyCode, CurrencyMeta> = {
  USD:  { code: 'USD',  label: 'US Dollar',      symbol: '$',      decimals: 2, isCrypto: false, coingeckoId: null },
  NGN:  { code: 'NGN',  label: 'Nigerian Naira', symbol: '₦',      decimals: 0, isCrypto: false, coingeckoId: null },
  USDT: { code: 'USDT', label: 'Tether',         symbol: '$USDT ', decimals: 2, isCrypto: true,  coingeckoId: 'tether' },
  USDC: { code: 'USDC', label: 'USD Coin',       symbol: '$USDC ', decimals: 2, isCrypto: true,  coingeckoId: 'usd-coin' },
  ADA:  { code: 'ADA',  label: 'Cardano',        symbol: '$ADA ',  decimals: 2, isCrypto: true,  coingeckoId: 'cardano' },
  BTC:  { code: 'BTC',  label: 'Bitcoin',        symbol: '$BTC ',  decimals: 6, isCrypto: true,  coingeckoId: 'bitcoin' },
  ETH:  { code: 'ETH',  label: 'Ethereum',       symbol: '$ETH ',  decimals: 4, isCrypto: true,  coingeckoId: 'ethereum' },
  SOL:  { code: 'SOL',  label: 'Solana',         symbol: '$SOL ',  decimals: 3, isCrypto: true,  coingeckoId: 'solana' },
}

/** Compact dropdown display label: ₦ NGN for Naira and $CODE for all other currencies. */
export function currencyDisplayTag(code: CurrencyCode): string {
  return code === 'NGN' ? '₦ NGN' : `$${code}`
}

export interface BudgetConfig {
  mode: BudgetMode
  label: string | null
  currency: CurrencyCode
  amountMin: number | null
  amountMax: number | null
  allowApplicantQuote: boolean
}

/** USD value of 1 unit of each currency. Example: rates.USD = 1, rates.NGN = 0.00062, rates.ADA = 0.72 */
export type UsdRatesMap = Partial<Record<CurrencyCode, number>>

export interface RatesPayload {
  base: 'USD'
  rates: UsdRatesMap
  updatedAt: string
  source: string
  unavailable?: boolean
}

export const EMPTY_BUDGET: BudgetConfig = {
  mode: 'none',
  label: null,
  currency: 'USD',
  amountMin: null,
  amountMax: null,
  allowApplicantQuote: false,
}

export function isCurrencyCode(raw: unknown): raw is CurrencyCode {
  return typeof raw === 'string' && (SUPPORTED_CURRENCIES as readonly string[]).includes(raw)
}

export function isBudgetMode(raw: unknown): raw is BudgetMode {
  return raw === 'none' || raw === 'fixed' || raw === 'range' || raw === 'negotiable' || raw === 'custom'
}

function parsePositiveAmount(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === '') return null
  const num = typeof raw === 'number' ? raw : Number(String(raw).replace(/,/g, '').trim())
  if (!Number.isFinite(num) || num <= 0 || num > 1_000_000_000_000) return null
  return num
}

export function parseBudgetInput(raw: unknown): { budget: BudgetConfig } | { error: string } {
  if (!raw || typeof raw !== 'object') return { budget: { ...EMPTY_BUDGET } }
  const input = raw as Record<string, unknown>
  const mode = isBudgetMode(input.mode) ? input.mode : 'none'
  const currency: CurrencyCode = isCurrencyCode(input.currency) ? input.currency : 'USD'
  const label = typeof input.label === 'string' ? input.label.replace(/\0/g, '').trim().slice(0, 80) || null : null
  const allowApplicantQuote = input.allowApplicantQuote === true

  if (mode === 'none' || mode === 'negotiable') {
    return { budget: { mode, label, currency, amountMin: null, amountMax: null, allowApplicantQuote } }
  }
  if (mode === 'custom') {
    if (!label) return { error: 'Enter a label for the custom pricing option.' }
    const amountMin = parsePositiveAmount(input.amountMin)
    const amountMax = parsePositiveAmount(input.amountMax)
    if (amountMin !== null && amountMax !== null && amountMax < amountMin) {
      return { error: 'Maximum budget cannot be smaller than minimum budget.' }
    }
    return { budget: { mode, label, currency, amountMin, amountMax, allowApplicantQuote } }
  }

  const amountMin = parsePositiveAmount(input.amountMin)
  if (amountMin === null) return { error: 'Enter a valid positive budget amount.' }

  if (mode === 'fixed') {
    return { budget: { mode, label, currency, amountMin, amountMax: null, allowApplicantQuote } }
  }

  const amountMax = parsePositiveAmount(input.amountMax)
  if (amountMax === null) return { error: 'Enter a valid maximum amount for the price range.' }
  if (amountMax < amountMin) return { error: 'Maximum budget cannot be smaller than minimum budget.' }
  return { budget: { mode, label, currency, amountMin, amountMax, allowApplicantQuote } }
}

/** Validates an untrusted rate map so NaN, negative, or zero rates never reach the UI. */
export function isValidRatesMap(rates: unknown): rates is UsdRatesMap {
  if (!rates || typeof rates !== 'object') return false
  const entries = Object.entries(rates as Record<string, unknown>)
  if (entries.length === 0) return false
  for (const [key, val] of entries) {
    if (!isCurrencyCode(key)) continue
    if (typeof val !== 'number' || !Number.isFinite(val) || val <= 0) return false
  }
  return true
}

/**
 * Converts an amount from one currency to another using USD-normalized spot rates.
 * Returns null when either currency rate is unavailable so the UI falls back safely.
 */
export function convertAmount(
  amount: number,
  from: CurrencyCode,
  to: CurrencyCode,
  rates: UsdRatesMap | null | undefined,
): number | null {
  if (!Number.isFinite(amount) || amount < 0) return null
  if (from === to) return amount
  if (!rates) return null
  const fromUsd = from === 'USD' ? 1 : rates[from]
  const toUsd = to === 'USD' ? 1 : rates[to]
  if (!fromUsd || !toUsd || fromUsd <= 0 || toUsd <= 0) return null
  const result = (amount * fromUsd) / toUsd
  return Number.isFinite(result) ? result : null
}

/** Formats money compactly with clear currency prefixes for crypto tokens. */
export function formatMoney(amount: number, currency: CurrencyCode): string {
  const meta = CURRENCY_META[currency]
  const useFraction = amount < 1 && meta.isCrypto ? 6 : meta.decimals
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: amount >= 1000 && !meta.isCrypto ? 0 : useFraction > 2 ? Math.min(2, useFraction) : 0,
    maximumFractionDigits: useFraction,
  }).format(amount)
  return `${meta.symbol}${formatted}`
}

export function formatBudgetSummary(
  budget: BudgetConfig,
  displayCurrency: CurrencyCode = budget.currency,
  rates?: UsdRatesMap | null,
): { text: string; isEstimate: boolean; convertedUnavailable: boolean } {
  if (budget.mode === 'none') return { text: 'Not specified', isEstimate: false, convertedUnavailable: false }
  if (budget.mode === 'negotiable') {
    return { text: budget.label || 'Open / Negotiable', isEstimate: false, convertedUnavailable: false }
  }
  if (budget.mode === 'custom' && budget.amountMin === null) {
    return { text: budget.label || 'Custom terms', isEstimate: false, convertedUnavailable: false }
  }

  const wantsConvert = displayCurrency !== budget.currency
  const minConverted = budget.amountMin !== null ? convertAmount(budget.amountMin, budget.currency, displayCurrency, rates) : null
  const maxConverted = budget.amountMax !== null ? convertAmount(budget.amountMax, budget.currency, displayCurrency, rates) : null
  const canConvert = wantsConvert && minConverted !== null && (budget.amountMax === null || maxConverted !== null)
  const targetCurrency = canConvert ? displayCurrency : budget.currency
  const minVal = canConvert ? minConverted : budget.amountMin
  const maxVal = canConvert ? maxConverted : budget.amountMax

  const prefix = budget.label ? `${budget.label}: ` : ''
  if (minVal === null) return { text: budget.label || 'Custom terms', isEstimate: false, convertedUnavailable: false }
  const rangeText = maxVal !== null && maxVal !== minVal
    ? `${formatMoney(minVal, targetCurrency)} – ${formatMoney(maxVal, targetCurrency)}`
    : formatMoney(minVal, targetCurrency)

  return {
    text: `${prefix}${rangeText}`,
    isEstimate: canConvert,
    convertedUnavailable: wantsConvert && !canConvert,
  }
}
