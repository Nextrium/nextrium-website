'use client'

import { useState } from 'react'
import { CURRENCY_META, SUPPORTED_CURRENCIES, type CurrencyCode } from '@nextrium/applications-core/budget'
import { MODULE_PRESETS, type ApplicationModuleRecord, type IntakeModuleKey } from '@nextrium/applications-core/modules'
import type { OpportunityRecord } from '@nextrium/applications-core/opportunity'

interface Props {
  moduleConfig: ApplicationModuleRecord
  opportunity: OpportunityRecord
}

export default function IntakeApplicationForm({ moduleConfig, opportunity }: Props) {
  const moduleKey = moduleConfig.key as IntakeModuleKey
  const fields = MODULE_PRESETS[moduleKey].fields
  const customQuestions = opportunity.custom_questions ?? []
  const terms = opportunity.terms_points ?? []
  const allowQuote = opportunity.budget_json?.allowApplicantQuote === true

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [location, setLocation] = useState('')
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [customAnswers, setCustomAnswers] = useState<Record<string, string>>({})
  const [quoteAmount, setQuoteAmount] = useState('')
  const [quoteCurrency, setQuoteCurrency] = useState<CurrencyCode>(opportunity.budget_json?.currency ?? 'USD')
  const [file, setFile] = useState<File | null>(null)
  const [checkedTerms, setCheckedTerms] = useState<boolean[]>(() => terms.map(() => false))
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle')
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setStatus('submitting')
    setError('')

    const fd = new FormData()
    fd.append('opportunity_slug', opportunity.slug)
    fd.append('name', name)
    fd.append('email', email)
    fd.append('phone', phone)
    fd.append('location', location)
    fd.append('answers_json', JSON.stringify(answers))
    fd.append('custom_answers_json', JSON.stringify(customAnswers))
    fd.append('terms_accepted_json', JSON.stringify(checkedTerms))
    if (allowQuote && quoteAmount.trim()) {
      fd.append('quote_amount', quoteAmount)
      fd.append('quote_currency', quoteCurrency)
    }
    if (file) fd.append('attachment', file)

    try {
      const res = await fetch(`/api/intake/${moduleKey}`, { method: 'POST', body: fd })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(json.error ?? 'Could not submit your application. Please try again.')
        setStatus('error')
        return
      }
      setStatus('success')
    } catch {
      setError('Could not submit your application. Please try again.')
      setStatus('error')
    }
  }

  if (status === 'success') {
    return (
      <div style={{ background: 'var(--navy)', border: '1px solid rgba(255,255,255,0.08)', padding: 40, textAlign: 'center' }}>
        <div style={{ fontSize: 28, color: 'var(--success)', marginBottom: 12 }}>✓</div>
        <h3 style={{ fontFamily: 'var(--font-exo2)', fontSize: 28, fontWeight: 800, color: 'var(--white)', letterSpacing: '-0.5px', marginBottom: 12 }}>
          Application received.
        </h3>
        <p style={{ fontFamily: 'var(--font-dm)', fontSize: 15, color: 'var(--grey-mid)', lineHeight: 1.75 }}>
          Thank you for applying to {opportunity.title}. We will review your submission and follow up by email.
        </p>
      </div>
    )
  }

  return (
    <form className="if-form" onSubmit={handleSubmit}>
      <style>{`
        .if-form { display: flex; flex-direction: column; gap: 20px; background: var(--navy); border: 1px solid rgba(255,255,255,0.06); padding: 36px; }
        .if-row { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
        .if-group { display: flex; flex-direction: column; gap: 8px; }
        .if-label { font-family: var(--font-mono); font-size: 9px; letter-spacing: 0.18em; text-transform: uppercase; color: var(--grey-mid); }
        .if-input, .if-select, .if-textarea { background: var(--navy-mid); border: 1px solid rgba(255,255,255,0.1); color: var(--white); font-family: var(--font-dm); font-size: 14px; padding: 12px 16px; width: 100%; min-height: 44px; }
        .if-input:focus-visible, .if-select:focus-visible, .if-textarea:focus-visible, .if-submit:focus-visible { outline: 2px solid var(--orange); outline-offset: 2px; }
        .if-textarea { resize: vertical; min-height: 120px; }
        .if-submit { background: var(--orange); border: 1px solid var(--orange); color: var(--white); font-family: var(--font-dm); font-size: 14px; font-weight: 400; padding: 16px 24px; min-height: 48px; cursor: pointer; display: flex; justify-content: space-between; align-items: center; transition: background var(--transition-base); }
        .if-submit:hover:not(:disabled) { background: var(--orange-f); }
        .if-submit:disabled { opacity: 0.6; cursor: not-allowed; }
        .if-err { padding: 12px 16px; font-family: var(--font-dm); font-size: 14px; color: var(--error); border: 1px solid color-mix(in srgb, var(--error) 35%, transparent); background: color-mix(in srgb, var(--error) 8%, transparent); }
        @media (max-width: 640px) { .if-row { grid-template-columns: 1fr; } .if-form { padding: 20px; } }
      `}</style>
      {status === 'error' && <div className="if-err" role="alert">{error}</div>}
      <div className="if-row">
        <div className="if-group"><label className="if-label" htmlFor="if-name">Full name</label><input id="if-name" name="name" autoComplete="name" className="if-input" required value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div className="if-group"><label className="if-label" htmlFor="if-email">Email address</label><input id="if-email" name="email" type="email" autoComplete="email" spellCheck={false} className="if-input" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
      </div>
      <div className="if-row">
        <div className="if-group"><label className="if-label" htmlFor="if-phone">Phone (optional)</label><input id="if-phone" name="phone" type="tel" autoComplete="tel" className="if-input" value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
        <div className="if-group"><label className="if-label" htmlFor="if-loc">Location</label><input id="if-loc" name="location" className="if-input" placeholder="City, Country" value={location} onChange={(e) => setLocation(e.target.value)} /></div>
      </div>

      {fields.map((f) => (
        <div key={f.key} className="if-group">
          <label className="if-label" htmlFor={`if-${f.key}`}>{f.label}{!f.required ? ' (optional)' : ''}</label>
          {f.kind === 'textarea' ? (
            <textarea id={`if-${f.key}`} className="if-textarea" required={f.required} maxLength={f.maxLength} value={answers[f.key] ?? ''} onChange={(e) => setAnswers({ ...answers, [f.key]: e.target.value })} placeholder={f.placeholder} />
          ) : f.kind === 'select' ? (
            <select id={`if-${f.key}`} className="if-select" required={f.required} value={answers[f.key] ?? ''} onChange={(e) => setAnswers({ ...answers, [f.key]: e.target.value })}>
              <option value="">Select…</option>
              {(f.options ?? []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          ) : (
            <input id={`if-${f.key}`} className="if-input" type={f.kind === 'number' ? 'number' : f.kind === 'url' ? 'url' : 'text'} required={f.required} maxLength={f.maxLength} value={answers[f.key] ?? ''} onChange={(e) => setAnswers({ ...answers, [f.key]: e.target.value })} placeholder={f.placeholder} />
          )}
        </div>
      ))}

      {allowQuote && (
        <div className="if-row">
          <div className="if-group">
            <label className="if-label" htmlFor="if-quote">Your proposed quote (optional)</label>
            <input id="if-quote" type="number" min="0" step="any" className="if-input" value={quoteAmount} onChange={(e) => setQuoteAmount(e.target.value)} placeholder="e.g. 1500" />
          </div>
          <div className="if-group">
            <label className="if-label" htmlFor="if-qcur">Currency</label>
            <select id="if-qcur" className="if-select" value={quoteCurrency} onChange={(e) => setQuoteCurrency(e.target.value as CurrencyCode)}>
              {SUPPORTED_CURRENCIES.map((c) => <option key={c} value={c}>{c} ({CURRENCY_META[c].label})</option>)}
            </select>
          </div>
        </div>
      )}

      {customQuestions.map((q) => (
        <div key={q.id} className="if-group">
          <label className="if-label" htmlFor={`if-q-${q.id}`}>{q.label}{!q.required ? ' (optional)' : ''}</label>
          {q.kind === 'long' ? (
            <textarea id={`if-q-${q.id}`} className="if-textarea" required={q.required} value={customAnswers[q.id] ?? ''} onChange={(e) => setCustomAnswers({ ...customAnswers, [q.id]: e.target.value })} />
          ) : (
            <input id={`if-q-${q.id}`} className="if-input" required={q.required} value={customAnswers[q.id] ?? ''} onChange={(e) => setCustomAnswers({ ...customAnswers, [q.id]: e.target.value })} />
          )}
        </div>
      ))}

      {moduleConfig.features.uploads && (
        <div className="if-group">
          <label className="if-label" htmlFor="if-file">Supporting file (optional, PDF/DOC/DOCX/PNG/JPG/WEBP, max 10 MB)</label>
          <input id="if-file" type="file" className="if-input" accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.webp" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </div>
      )}

      {terms.map((point, i) => (
        <label key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', cursor: 'pointer', fontFamily: 'var(--font-dm)', fontSize: 14, color: 'var(--off-white)', lineHeight: 1.6 }}>
          <input type="checkbox" required checked={checkedTerms[i] ?? false} onChange={(e) => setCheckedTerms(checkedTerms.map((v, j) => (j === i ? e.target.checked : v)))} style={{ marginTop: 3, accentColor: 'var(--orange)' }} />
          <span>{point}</span>
        </label>
      ))}

      <button type="submit" className="if-submit" disabled={status === 'submitting'}>
        <span>{status === 'submitting' ? 'Submitting…' : `Submit ${moduleConfig.label.toLowerCase()} application`}</span>
        <span>→</span>
      </button>
    </form>
  )
}
