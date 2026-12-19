import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  convertAmount,
  currencyDisplayTag,
  formatBudgetSummary,
  formatMoney,
  isValidRatesMap,
  parseBudgetInput,
  type UsdRatesMap,
} from './budget'

const RATES: UsdRatesMap = {
  USD: 1,
  NGN: 1 / 1600,
  USDT: 1,
  USDC: 1,
  ADA: 0.5,
  BTC: 100000,
  ETH: 3500,
  SOL: 200,
}

test('parseBudgetInput handles fixed, range, custom, negotiable, and rejects invalid ranges', () => {
  const fixed = parseBudgetInput({ mode: 'fixed', currency: 'ADA', amountMin: 2000 })
  assert.ok('budget' in fixed)
  assert.equal(fixed.budget.amountMin, 2000)

  const custom = parseBudgetInput({ mode: 'custom', label: 'Milestone Retainer', currency: 'NGN', amountMin: 500000, amountMax: 1200000 })
  assert.ok('budget' in custom)
  assert.equal(custom.budget.label, 'Milestone Retainer')

  const badCustom = parseBudgetInput({ mode: 'custom', label: '', currency: 'USD' })
  assert.ok('error' in badCustom)

  const badRange = parseBudgetInput({ mode: 'range', currency: 'USD', amountMin: 500, amountMax: 100 })
  assert.ok('error' in badRange)

  const neg = parseBudgetInput({ mode: 'fixed', currency: 'USD', amountMin: -5 })
  assert.ok('error' in neg)
})

test('convertAmount converts cleanly across fiat and crypto and fails safely when rate missing', () => {
  assert.equal(convertAmount(1000, 'USD', 'USD', RATES), 1000)
  assert.equal(convertAmount(1000, 'USD', 'ADA', RATES), 2000)
  assert.equal(convertAmount(2000, 'ADA', 'NGN', RATES), 1_600_000)
  assert.equal(convertAmount(100, 'USD', 'ADA', { USD: 1 }), null)
  assert.equal(convertAmount(100, 'USD', 'ADA', { USD: 1, ADA: 0 }), null)
  assert.equal(isValidRatesMap({ USD: 1, ADA: -1 }), false)
  assert.equal(isValidRatesMap(RATES), true)
})

test('formatBudgetSummary marks converted estimates and falls back cleanly on missing rates', () => {
  const budget = { mode: 'fixed' as const, label: 'Fixed Fee', currency: 'USD' as const, amountMin: 1000, amountMax: null, allowApplicantQuote: true }
  const converted = formatBudgetSummary(budget, 'ADA', RATES)
  assert.equal(converted.isEstimate, true)
  assert.match(converted.text, /\$ADA/)
  assert.match(converted.text, /2,000/)
  assert.equal(formatMoney(50000, 'NGN'), '₦50,000')
  assert.equal(formatMoney(1500, 'USDT'), '$USDT 1,500')
  assert.equal(currencyDisplayTag('NGN'), '₦ NGN')
  assert.equal(currencyDisplayTag('ADA'), '$ADA')
  assert.equal(currencyDisplayTag('USD'), '$USD')

  const fallback = formatBudgetSummary(budget, 'SOL', {})
  assert.equal(fallback.isEstimate, false)
  assert.equal(fallback.convertedUnavailable, true)
  assert.match(fallback.text, /\$1,000/)
})
