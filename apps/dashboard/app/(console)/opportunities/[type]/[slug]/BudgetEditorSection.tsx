'use client'

import {
  CURRENCY_META,
  SUPPORTED_CURRENCIES,
  currencyDisplayTag,
  type BudgetConfig,
  type BudgetMode,
  type CurrencyCode,
} from '@nextrium/applications-core/budget'

const MODES: { value: BudgetMode; label: string }[] = [
  { value: 'none', label: 'No budget shown' },
  { value: 'fixed', label: 'Fixed price' },
  { value: 'range', label: 'Price range' },
  { value: 'negotiable', label: 'Negotiable / Open quote' },
  { value: 'custom', label: 'Custom label' },
]

interface Props {
  value: BudgetConfig
  onChange: (next: BudgetConfig) => void
}

export default function BudgetEditorSection({ value, onChange }: Props) {
  const showCurrency = value.mode !== 'none'
  const showMin = value.mode === 'fixed' || value.mode === 'range' || value.mode === 'custom'
  const showMax = value.mode === 'range' || value.mode === 'custom'

  return (
    <div className="editor-panel">
      <div className="editor-panel-title">Budget &amp; currency</div>

      <div className="editor-field">
        <label className="editor-label" htmlFor="oe-budget-mode">Pricing option</label>
        <select
          id="oe-budget-mode"
          className="editor-select"
          value={value.mode}
          onChange={(e) => onChange({ ...value, mode: e.target.value as BudgetMode })}
        >
          {MODES.map((m) => (
            <option key={m.value} value={m.value}>{m.label}</option>
          ))}
        </select>
      </div>

      {value.mode !== 'none' && (
        <div className="editor-field">
          <label className="editor-label" htmlFor="oe-budget-label">
            Label {value.mode === 'custom' ? '(required)' : '(optional)'}
          </label>
          <input
            id="oe-budget-label"
            className="editor-input"
            maxLength={80}
            value={value.label ?? ''}
            onChange={(e) => onChange({ ...value, label: e.target.value || null })}
            placeholder={value.mode === 'custom' ? 'e.g. Milestone stipend or Equity + Grant' : 'e.g. Fixed fee or Prize pool'}
          />
        </div>
      )}

      {showCurrency && (
        <div className="editor-field">
          <label className="editor-label" htmlFor="oe-budget-currency">Base currency</label>
          <select
            id="oe-budget-currency"
            className="editor-select"
            value={value.currency}
            onChange={(e) => onChange({ ...value, currency: e.target.value as CurrencyCode })}
          >
            {SUPPORTED_CURRENCIES.map((code) => (
              <option key={code} value={code}>
                {currencyDisplayTag(code)} ({CURRENCY_META[code].label})
              </option>
            ))}
          </select>
          <span className="editor-hint">Visitors can convert this live between ₦ NGN, $USD, $USDT, $USDC, $ADA, $BTC, $ETH, and $SOL.</span>
        </div>
      )}

      {showMin && (
        <div className="editor-field">
          <label className="editor-label" htmlFor="oe-budget-min">
            {value.mode === 'fixed' ? 'Amount' : 'Minimum amount'}
          </label>
          <input
            id="oe-budget-min"
            className="editor-input"
            type="number"
            min="0"
            step="any"
            value={value.amountMin ?? ''}
            onChange={(e) => onChange({ ...value, amountMin: e.target.value ? Number(e.target.value) : null })}
            placeholder="e.g. 1500"
          />
        </div>
      )}

      {showMax && (
        <div className="editor-field">
          <label className="editor-label" htmlFor="oe-budget-max">
            Maximum amount {value.mode === 'custom' ? '(optional)' : ''}
          </label>
          <input
            id="oe-budget-max"
            className="editor-input"
            type="number"
            min="0"
            step="any"
            value={value.amountMax ?? ''}
            onChange={(e) => onChange({ ...value, amountMax: e.target.value ? Number(e.target.value) : null })}
            placeholder="e.g. 3000"
          />
        </div>
      )}

      {value.mode !== 'none' && (
        <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={value.allowApplicantQuote}
            onChange={(e) => onChange({ ...value, allowApplicantQuote: e.target.checked })}
            style={{ marginTop: 3, accentColor: 'var(--orange)' }}
          />
          <span className="editor-hint" style={{ color: 'var(--off-white)' }}>
            Allow applicants to propose their own quote and currency
          </span>
        </label>
      )}
    </div>
  )
}
