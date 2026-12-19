'use client'

import { useState } from 'react'
import {
  SUPPORTED_CURRENCIES,
  currencyDisplayTag,
  formatBudgetSummary,
  isCurrencyCode,
  type BudgetConfig,
  type CurrencyCode,
  type RatesPayload,
} from '@nextrium/applications-core/budget'

interface Props {
  budget: BudgetConfig
  rates: RatesPayload
  surface?: 'dark' | 'light'
  compact?: boolean
}

/** Compact live budget converter supporting fiat and major crypto currencies. */
export default function BudgetConverter({ budget, rates: initialRates, surface = 'dark', compact = false }: Props) {
  const [target, setTarget] = useState<CurrencyCode>(budget.currency)
  const [rates, setRates] = useState<RatesPayload>(initialRates)
  const [refreshing, setRefreshing] = useState(false)

  if (!budget || budget.mode === 'none') return null

  const summary = formatBudgetSummary(budget, target, rates.rates)
  const hasNumeric = budget.amountMin !== null && (budget.mode === 'fixed' || budget.mode === 'range' || budget.mode === 'custom')
  const isDark = surface === 'dark'

  async function ensureRates(next: CurrencyCode) {
    setTarget(next)
    if (next === budget.currency || (!rates.unavailable && Object.keys(rates.rates).length > 1)) return
    setRefreshing(true)
    try {
      const res = await fetch('/api/rates')
      if (res.ok) {
        const json = (await res.json()) as RatesPayload
        if (json?.rates) setRates(json)
      }
    } catch {
      // Fall back gracefully to base currency readout below.
    } finally {
      setRefreshing(false)
    }
  }

  return (
    <div style={{
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: compact ? 8 : 10,
    }}>
      <span style={{
        fontFamily: 'var(--font-exo2)',
        fontWeight: 700,
        fontSize: compact ? 14 : 18,
        fontVariantNumeric: 'tabular-nums',
        color: isDark ? 'var(--white)' : 'var(--navy-deep)',
        letterSpacing: '-0.2px',
      }}>
        {summary.text}
      </span>

      {hasNumeric && (
        <select
          aria-label="Convert currency"
          value={target}
          onChange={(e) => {
            if (isCurrencyCode(e.target.value)) void ensureRates(e.target.value)
          }}
          style={{
            background: isDark ? 'var(--navy-mid)' : 'var(--white)',
            color: isDark ? 'var(--off-white)' : 'var(--navy-deep)',
            border: isDark ? '1px solid rgba(255,255,255,0.18)' : '1px solid var(--grey-light)',
            fontFamily: 'var(--font-mono)',
            fontSize: 10,
            letterSpacing: '0.08em',
            padding: compact ? '4px 6px' : '6px 8px',
            minHeight: compact ? 28 : 34,
            cursor: 'pointer',
          }}
        >
          {SUPPORTED_CURRENCIES.map((code) => (
            <option key={code} value={code}>{currencyDisplayTag(code)}</option>
          ))}
        </select>
      )}

      {!compact && refreshing && (
        <span style={{ flexBasis: '100%', fontFamily: 'var(--font-dm)', fontSize: 12, color: 'var(--grey-mid)' }}>Updating rate…</span>
      )}
      {!compact && !refreshing && summary.isEstimate && (
        <span style={{ flexBasis: '100%', fontFamily: 'var(--font-dm)', fontSize: 12, color: isDark ? 'var(--grey-mid)' : 'var(--grey-dark)' }}>
          Live estimate · base {currencyDisplayTag(budget.currency)}
        </span>
      )}
      {!compact && !refreshing && summary.convertedUnavailable && (
        <span style={{ flexBasis: '100%', fontFamily: 'var(--font-dm)', fontSize: 12, color: 'var(--warning)' }}>
          Live conversion unavailable right now
        </span>
      )}
    </div>
  )
}
