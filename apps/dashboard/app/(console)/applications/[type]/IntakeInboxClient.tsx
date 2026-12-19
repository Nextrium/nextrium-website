'use client'

import { useMemo, useState } from 'react'
import { isCurrencyCode, type UsdRatesMap } from '@nextrium/applications-core/budget'
import { MODULE_PRESETS, type ApplicationModuleRecord, type IntakeModuleKey } from '@nextrium/applications-core/modules'
import type { CustomQuestion } from '@nextrium/applications-core/opportunity'
import type { IntakeApplication } from '@nextrium/supabase/database'
import { safeHref } from '@/lib/dashboard/safeHref'
import CompactCurrencyConverter from '@/components/applications/CompactCurrencyConverter'
import { deleteIntakeApplication, saveIntakeNotes, setIntakeArchived, updateIntakeStatus } from './actions'

interface OppOption {
  slug: string
  title: string
  customQuestions: CustomQuestion[]
}

interface Props {
  moduleConfig: ApplicationModuleRecord
  initialRows: IntakeApplication[]
  opportunities: OppOption[]
  initialOpportunity: string
  rates: UsdRatesMap
  tableReady: boolean
  canDelete: boolean
}

export default function IntakeInboxClient({
  moduleConfig,
  initialRows,
  opportunities,
  initialOpportunity,
  rates,
  tableReady,
  canDelete,
}: Props) {
  const moduleKey = moduleConfig.key as IntakeModuleKey
  const fieldLabels = useMemo(() => new Map(MODULE_PRESETS[moduleKey].fields.map((f) => [f.key, f.label])), [moduleKey])
  const [rows, setRows] = useState<IntakeApplication[]>(initialRows)
  const [selectedId, setSelectedId] = useState<string | null>(initialRows[0]?.id ?? null)
  const [statusFilter, setStatusFilter] = useState('all')
  const [oppFilter, setOppFilter] = useState(initialOpportunity)
  const [search, setSearch] = useState('')
  const [notesDraft, setNotesDraft] = useState(initialRows[0]?.internal_notes ?? '')
  const [busy, setBusy] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return rows.filter((r) => {
      if (statusFilter === 'archived' ? !r.archived : r.archived) return false
      if (statusFilter !== 'all' && statusFilter !== 'archived' && r.status !== statusFilter) return false
      if (oppFilter && r.opportunity_slug !== oppFilter) return false
      if (q && ![r.applicant_name, r.applicant_email, r.opportunity_title, r.organisation ?? ''].some((v) => v.toLowerCase().includes(q))) return false
      return true
    })
  }, [rows, statusFilter, oppFilter, search])

  const selected = rows.find((r) => r.id === selectedId) ?? null
  const oppMeta = selected ? opportunities.find((o) => o.slug === selected.opportunity_slug) : null
  const questionLabel = (id: string) => oppMeta?.customQuestions.find((q) => q.id === id)?.label ?? id

  function selectRow(row: IntakeApplication) {
    setSelectedId(row.id)
    setNotesDraft(row.internal_notes ?? '')
    setFeedback(null)
  }

  async function onStatus(status: string) {
    if (!selected) return
    setBusy('status'); setFeedback(null)
    const res = await updateIntakeStatus(selected.id, status)
    setBusy(null)
    if (!res.ok) { setFeedback({ kind: 'error', text: res.error }); return }
    setRows((prev) => prev.map((r) => (r.id === selected.id ? { ...r, status: res.status, last_reviewed_by_email: res.reviewedBy } : r)))
    setFeedback({ kind: 'ok', text: `Updated status to ${status}.` })
  }

  async function onSaveNotes() {
    if (!selected) return
    setBusy('notes'); setFeedback(null)
    const res = await saveIntakeNotes(selected.id, notesDraft)
    setBusy(null)
    if (!res.ok) { setFeedback({ kind: 'error', text: res.error }); return }
    setRows((prev) => prev.map((r) => (r.id === selected.id ? { ...r, internal_notes: notesDraft } : r)))
    setFeedback({ kind: 'ok', text: 'Notes saved.' })
  }

  async function onArchive(archived: boolean) {
    if (!selected) return
    setBusy('archive'); setFeedback(null)
    const res = await setIntakeArchived(selected.id, archived)
    setBusy(null)
    if (!res.ok) { setFeedback({ kind: 'error', text: res.error }); return }
    setRows((prev) => prev.map((r) => (r.id === selected.id ? { ...r, archived: res.archived } : r)))
    setFeedback({ kind: 'ok', text: archived ? 'Archived submission.' : 'Restored from archive.' })
  }

  async function onDelete() {
    if (!selected || !confirm(`Delete submission from ${selected.applicant_name}?`)) return
    setBusy('delete'); setFeedback(null)
    const res = await deleteIntakeApplication(selected.id)
    setBusy(null)
    if (!res.ok) { setFeedback({ kind: 'error', text: res.error }); return }
    const next = rows.filter((r) => r.id !== selected.id)
    setRows(next)
    setSelectedId(next[0]?.id ?? null)
  }

  if (!tableReady) {
    return (
      <div style={{ padding: 20, background: 'var(--navy)', border: '1px solid color-mix(in srgb, var(--gold) 30%, transparent)', color: 'var(--warning)', fontSize: 13 }}>
        Run the additive Applications SQL script on the main database to enable the {moduleConfig.plural_label.toLowerCase()} inbox.
      </div>
    )
  }

  const answers = (selected?.answers ?? {}) as Record<string, string>
  const customAnswers = (selected?.custom_answers ?? {}) as Record<string, string>
  const attachments = (Array.isArray(selected?.attachments) ? selected.attachments : []) as { name: string; path: string }[]

  return (
    <>
      <style>{`
        .ii-layout { display: grid; grid-template-columns: minmax(0, 1fr) 400px; gap: 20px; align-items: start; }
        .ii-card { background: var(--navy); border: 1px solid rgba(255,255,255,0.06); }
        .ii-controls { display: flex; flex-wrap: wrap; gap: 8px; padding: 14px; border-bottom: 1px solid rgba(255,255,255,0.06); }
        .ii-input, .ii-select, .ii-textarea { background: var(--navy-mid); border: 1px solid rgba(255,255,255,0.1); color: var(--white); font-size: 13px; padding: 8px 10px; outline: none; }
        .ii-textarea { width: 100%; min-height: 82px; resize: vertical; }
        .ii-row { width: 100%; text-align: left; background: none; border: none; border-bottom: 1px solid rgba(255,255,255,0.04); padding: 14px 16px; cursor: pointer; display: flex; justify-content: space-between; gap: 12px; color: var(--off-white); }
        .ii-row.sel { background: color-mix(in srgb, var(--orange) 8%, transparent); border-left: 2px solid var(--orange); }
        .ii-row:hover { background: rgba(255,255,255,0.03); }
        .ii-badge { font-family: var(--font-mono); font-size: 8px; letter-spacing: 0.1em; text-transform: uppercase; padding: 3px 7px; border: 1px solid rgba(255,255,255,0.14); color: var(--grey-mid); white-space: nowrap; }
        .ii-detail { padding: 18px; display: flex; flex-direction: column; gap: 16px; position: sticky; top: 24px; }
        .ii-sec { font-family: var(--font-mono); font-size: 8.5px; letter-spacing: 0.15em; text-transform: uppercase; color: var(--grey-mid); margin-bottom: 6px; }
        .ii-btn { font-family: var(--font-mono); font-size: 8px; letter-spacing: 0.12em; text-transform: uppercase; padding: 8px 12px; min-height: 36px; border: 1px solid rgba(255,255,255,0.14); background: none; color: var(--grey-mid); cursor: pointer; }
        .ii-btn.primary { background: var(--orange); border-color: var(--orange); color: var(--white); }
        .ii-btn.danger { border-color: color-mix(in srgb, var(--error) 35%, transparent); color: var(--error); }
        .ii-msg { padding: 8px 12px; font-size: 12px; border: 1px solid; }
        .ii-msg.ok { color: var(--success); border-color: color-mix(in srgb, var(--success) 30%, transparent); }
        .ii-msg.error { color: var(--error); border-color: color-mix(in srgb, var(--error) 30%, transparent); }
        .ii-link { color: var(--orange); word-break: break-all; font-size: 12.5px; }
        @media (max-width: 1100px) { .ii-layout { grid-template-columns: 1fr; } .ii-detail { position: static; } }
      `}</style>
      <div className="ii-layout">
        <div className="ii-card">
          <div className="ii-controls">
            <input className="ii-input" style={{ flex: 1, minWidth: 160 }} placeholder="Search name, email, listing…" value={search} onChange={(e) => setSearch(e.target.value)} />
            <select className="ii-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All active</option>
              {moduleConfig.statuses.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              <option value="archived">Archived</option>
            </select>
            <select className="ii-select" value={oppFilter} onChange={(e) => setOppFilter(e.target.value)}>
              <option value="">All listings</option>
              {opportunities.map((o) => <option key={o.slug} value={o.slug}>{o.title}</option>)}
            </select>
          </div>
          {filtered.length === 0 ? (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--grey-mid)', fontSize: 13 }}>No submissions match these filters.</div>
          ) : (
            filtered.map((row) => (
              <button key={row.id} type="button" className={`ii-row${row.id === selectedId ? ' sel' : ''}`} onClick={() => selectRow(row)}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600, color: 'var(--white)', fontSize: 13.5 }}>{row.applicant_name}</div>
                  <div style={{ fontSize: 12, color: 'var(--grey-mid)' }}>{row.opportunity_title}</div>
                </div>
                <span className="ii-badge">{row.archived ? 'Archived' : row.status}</span>
              </button>
            ))
          )}
        </div>

        <div className="ii-card ii-detail">
          {!selected ? (
            <div style={{ color: 'var(--grey-mid)', fontSize: 13, textAlign: 'center', padding: 24 }}>Select a submission to review.</div>
          ) : (
            <>
              <div>
                <div style={{ fontFamily: 'var(--font-exo2)', fontSize: 18, fontWeight: 700, color: 'var(--white)' }}>{selected.applicant_name}</div>
                <a className="ii-link" href={`mailto:${selected.applicant_email}`}>{selected.applicant_email}</a>
                <div style={{ fontSize: 12, color: 'var(--grey-mid)', marginTop: 4 }}>{selected.opportunity_title}</div>
              </div>
              {feedback && <div className={`ii-msg ${feedback.kind}`}>{feedback.text}</div>}
              {selected.quote_amount !== null && selected.quote_currency && isCurrencyCode(selected.quote_currency) && (
                <div>
                  <div className="ii-sec">Applicant quote</div>
                  <CompactCurrencyConverter
                    budget={{ mode: 'fixed', label: null, currency: selected.quote_currency, amountMin: Number(selected.quote_amount), amountMax: null, allowApplicantQuote: false }}
                    rates={rates}
                  />
                </div>
              )}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="ii-sec">Submitted answers</div>
                {Object.entries(answers).map(([k, v]) => {
                  const url = /^https?:\/\//i.test(v) ? safeHref(v) : null
                  return (
                    <div key={k} style={{ fontSize: 13 }}>
                      <div style={{ fontSize: 11, color: 'var(--grey-mid)' }}>{fieldLabels.get(k) ?? k}</div>
                      {url ? <a className="ii-link" href={url} target="_blank" rel="noopener noreferrer">{v}</a> : <div style={{ color: 'var(--off-white)', whiteSpace: 'pre-wrap' }}>{v}</div>}
                    </div>
                  )
                })}
                {Object.entries(customAnswers).map(([k, v]) => (
                  <div key={k} style={{ fontSize: 13 }}>
                    <div style={{ fontSize: 11, color: 'var(--grey-mid)' }}>{questionLabel(k)}</div>
                    <div style={{ color: 'var(--off-white)', whiteSpace: 'pre-wrap' }}>{v}</div>
                  </div>
                ))}
              </div>
              {attachments.length > 0 && (
                <div>
                  <div className="ii-sec">Attachments</div>
                  {attachments.map((att, i) => (
                    <a key={i} className="ii-link" style={{ display: 'block', marginBottom: 4 }} href={`/api/intake-file?path=${encodeURIComponent(att.path)}`} target="_blank" rel="noopener noreferrer">
                      Download {att.name} ↗
                    </a>
                  ))}
                </div>
              )}
              <div>
                <div className="ii-sec">Stage</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {moduleConfig.statuses.map((st) => (
                    <button key={st.value} type="button" disabled={!!busy || selected.status === st.value} className={`ii-btn${selected.status === st.value ? ' primary' : ''}`} onClick={() => onStatus(st.value)}>
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="ii-sec">Internal notes</div>
                <textarea className="ii-textarea" value={notesDraft} onChange={(e) => setNotesDraft(e.target.value)} placeholder="Private notes for the team…" />
                <button type="button" className="ii-btn primary" style={{ marginTop: 8 }} disabled={!!busy} onClick={onSaveNotes}>
                  {busy === 'notes' ? 'Saving…' : 'Save notes'}
                </button>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, paddingTop: 10, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                <button type="button" className="ii-btn" disabled={!!busy} onClick={() => onArchive(!selected.archived)}>
                  {selected.archived ? 'Unarchive' : 'Archive'}
                </button>
                {canDelete && (
                  <button type="button" className="ii-btn danger" disabled={!!busy} onClick={onDelete}>Delete</button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </>
  )
}
