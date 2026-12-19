'use client'

import { useState } from 'react'
import {
  SUPPORTED_CURRENCIES,
  currencyDisplayTag,
  formatBudgetSummary,
  isCurrencyCode,
  type BudgetConfig,
  type CurrencyCode,
  type UsdRatesMap,
} from '@nextrium/applications-core/budget'

interface Props {
  budget: BudgetConfig
  rates: UsdRatesMap
  dark?: boolean
}

/** Compact inline budget readout with live fiat and crypto currency conversion. */
export default function CompactCurrencyConverter({ budget, rates, dark = true }: Props) {
  const [target, setTarget] = useState<CurrencyCode>(budget.currency)
  const summary = formatBudgetSummary(budget, target, rates)
  const hasNumeric = budget.amountMin !== null && (budget.mode === 'fixed' || budget.mode === 'range' || budget.mode === 'custom')

  return (
    <div style={{
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: 8,
      fontFamily: 'var(--font-dm)',
      fontSize: 14,
      color: dark ? 'var(--white)' : 'var(--navy-deep)',
    }}>
      <span style={{ fontWeight: 700, fontFamily: 'var(--font-exo2)', fontSize: 15, fontVariantNumeric: 'tabular-nums' }}>{summary.text}</span>
      {hasNumeric && (
        <select
          aria-label="Convert budget currency"
          value={target}
          onChange={(e) => {
            if (isCurrencyCode(e.target.value)) setTarget(e.target.value)
          }}
          style={{
            background: dark ? 'var(--navy-mid)' : 'var(--off-white)',
            color: dark ? 'var(--off-white)' : 'var(--navy-deep)',
            border: dark ? '1px solid rgba(255,255,255,0.16)' : '1px solid var(--grey-light)',
            fontFamily: 'var(--font-mono)',
            fontSize: 11,
            padding: '4px 8px',
            cursor: 'pointer',
          }}
        >
          {SUPPORTED_CURRENCIES.map((code) => (
            <option key={code} value={code}>{currencyDisplayTag(code)}</option>
          ))}
        </select>
      )}
      {summary.isEstimate && (
        <span style={{ fontSize: 12, color: dark ? 'var(--grey-mid)' : 'var(--grey-dark)' }}>Live estimate</span>
      )}
      {summary.convertedUnavailable && (
        <span style={{ fontSize: 12, color: 'var(--warning)' }}>Live rate unavailable</span>
      )}
    </div>
  )
}
