'use client'

import { useMemo, useState } from 'react'
import type { UsdRatesMap } from '@nextrium/applications-core/budget'
import { MODULE_PRESETS, type ApplicationModuleRecord, type IntakeModuleKey } from '@nextrium/applications-core/modules'
import type { CustomQuestion } from '@nextrium/applications-core/opportunity'
import type { IntakeApplication } from '@nextrium/supabase/database'
import { brand } from '@nextrium/brand'
import { buildIntakeCsv } from '@/lib/applications/intakeCsv'
import type { IntakeEmailLogEntry } from '@/lib/applications/store'
import IntakeDetailPanel from './IntakeDetailPanel'
import { deleteIntakeApplication, saveIntakeNotes, setIntakeArchived, updateIntakeStatus } from './actions'

interface OppOption {
  slug: string
  title: string
  customQuestions: CustomQuestion[]
}

interface Props {
  moduleConfig: ApplicationModuleRecord
  initialRows: IntakeApplication[]
  initialEmailHistory: Record<string, IntakeEmailLogEntry[]>
  opportunities: OppOption[]
  initialOpportunity: string
  rates: UsdRatesMap
  tableReady: boolean
  canDelete: boolean
}

export default function IntakeInboxClient({
  moduleConfig,
  initialRows,
  initialEmailHistory,
  opportunities,
  initialOpportunity,
  rates,
  tableReady,
  canDelete,
}: Props) {
  const moduleKey = moduleConfig.key as IntakeModuleKey
  const fieldLabels = useMemo(() => new Map(MODULE_PRESETS[moduleKey].fields.map((f) => [f.key, f.label])), [moduleKey])
  const [rows, setRows] = useState<IntakeApplication[]>(initialRows)
  const [emailHistoryByEmail, setEmailHistoryByEmail] = useState<Record<string, IntakeEmailLogEntry[]>>(initialEmailHistory)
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

  async function onStatus(status: string, options?: { notifyApplicant?: boolean; note?: string }) {
    if (!selected) return
    setBusy('status'); setFeedback(null)
    const res = await updateIntakeStatus(selected.id, status, options)
    setBusy(null)
    if (!res.ok) { setFeedback({ kind: 'error', text: res.error }); return }
    setRows((prev) => prev.map((r) => (r.id === selected.id ? { ...r, status: res.status, last_reviewed_by_email: res.reviewedBy } : r)))
    if (res.emailSent && res.sentSubject) {
      const addr = selected.applicant_email.trim().toLowerCase()
      const entry: IntakeEmailLogEntry = {
        id: `local-${Date.now()}`,
        subject: res.sentSubject,
        senderEmail: brand.emails.operations,
        sentBy: 'intake-decision',
        createdAt: new Date().toISOString(),
      }
      setEmailHistoryByEmail((prev) => ({ ...prev, [addr]: [entry, ...(prev[addr] ?? [])] }))
      setFeedback({ kind: 'ok', text: `Updated stage to ${status} and emailed applicant.` })
    } else if (res.emailError) {
      setFeedback({ kind: 'error', text: `Stage saved as ${status}, but email failed: ${res.emailError}` })
    } else {
      setFeedback({ kind: 'ok', text: `Updated stage to ${status}.` })
    }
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
    setNotesDraft(next[0]?.internal_notes ?? '')
  }

  function onExportCsv() {
    const csv = buildIntakeCsv(filtered, moduleConfig)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${moduleConfig.key}-applications.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  if (!tableReady) {
    return (
      <div style={{ padding: 20, background: 'var(--navy)', border: '1px solid color-mix(in srgb, var(--gold) 30%, transparent)', color: 'var(--warning)', fontSize: 13 }}>
        Run the additive Applications SQL script on the main database to enable the {moduleConfig.plural_label.toLowerCase()} inbox.
      </div>
    )
  }

  return (
    <>
      <style>{`
        .ii-layout { display: grid; grid-template-columns: minmax(0, 1fr) 420px; gap: 20px; align-items: start; }
        .ii-card { background: var(--navy); border: 1px solid rgba(255,255,255,0.06); }
        .ii-controls { display: flex; flex-wrap: wrap; gap: 8px; padding: 14px; border-bottom: 1px solid rgba(255,255,255,0.06); }
        .editor-input, .editor-select, .editor-textarea { background: var(--navy-mid); border: 1px solid rgba(255,255,255,0.1); color: var(--white); font-family: var(--font-dm); font-size: 14px; padding: 8px 12px; }
        .editor-input:focus-visible, .editor-select:focus-visible, .editor-textarea:focus-visible, .dash-edit-link:focus-visible, .dash-new-btn:focus-visible, .status-select-btn:focus-visible, .app-row:focus-visible { outline: 2px solid var(--orange); outline-offset: 1px; }
        .editor-textarea { width: 100%; min-height: 88px; resize: vertical; }
        .app-row { width: 100%; text-align: left; background: none; border: none; border-bottom: 1px solid rgba(255,255,255,0.04); padding: 14px 16px; cursor: pointer; display: flex; justify-content: space-between; align-items: center; gap: 12px; color: var(--off-white); }
        .app-row.sel { background: color-mix(in srgb, var(--orange) 8%, transparent); border-left: 2px solid var(--orange); }
        .app-row:hover { background: rgba(255,255,255,0.03); }
        .dash-badge { font-family: var(--font-mono); font-size: 10px; letter-spacing: 0.08em; text-transform: uppercase; padding: 3px 8px; border: 1px solid rgba(255,255,255,0.14); color: var(--grey-mid); white-space: nowrap; }
        .ii-detail { padding: 20px; display: flex; flex-direction: column; gap: 18px; position: sticky; top: 24px; }
        .detail-section-title { font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: var(--grey-mid); margin-bottom: 6px; }
        .dash-edit-link { font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; padding: 8px 12px; min-height: 36px; border: 1px solid rgba(255,255,255,0.14); background: none; color: var(--grey-mid); cursor: pointer; }
        .dash-edit-link.danger { border-color: color-mix(in srgb, var(--error) 35%, transparent); color: var(--error); }
        .dash-new-btn { font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; padding: 8px 14px; min-height: 36px; border: 1px solid var(--orange); background: var(--orange); color: var(--white); cursor: pointer; }
        .status-select-btn { font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; padding: 8px 12px; min-height: 36px; border: 1px solid rgba(255,255,255,0.14); background: none; color: var(--grey-mid); cursor: pointer; }
        .status-select-btn.active { border-color: var(--orange); color: var(--white); }
        .ii-msg { padding: 10px 12px; font-family: var(--font-dm); font-size: 13px; border: 1px solid; }
        .ii-msg.ok { color: var(--success); border-color: color-mix(in srgb, var(--success) 30%, transparent); }
        .ii-msg.error { color: var(--error); border-color: color-mix(in srgb, var(--error) 30%, transparent); }
        .detail-email { color: var(--orange); word-break: break-all; font-family: var(--font-dm); font-size: 14px; }
        @media (max-width: 1100px) { .ii-layout { grid-template-columns: 1fr; } .ii-detail { position: static; } }
      `}</style>
      <div className="ii-layout">
        <div className="ii-card">
          <div className="ii-controls">
            <input aria-label="Search submissions" className="editor-input" style={{ flex: 1, minWidth: 160 }} placeholder="Search name, email, listing…" value={search} onChange={(e) => setSearch(e.target.value)} />
            <select aria-label="Filter by stage" className="editor-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All active</option>
              {moduleConfig.statuses.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              <option value="archived">Archived</option>
            </select>
            <select aria-label="Filter by listing" className="editor-select" value={oppFilter} onChange={(e) => setOppFilter(e.target.value)}>
              <option value="">All listings</option>
              {opportunities.map((o) => <option key={o.slug} value={o.slug}>{o.title}</option>)}
            </select>
            {filtered.length > 0 && (
              <button type="button" className="dash-edit-link" onClick={onExportCsv}>Export CSV</button>
            )}
          </div>
          {filtered.length === 0 ? (
            <div className="detail-empty" style={{ padding: 48, textAlign: 'center' }}>No submissions match these filters.</div>
          ) : (
            filtered.map((row) => (
              <button key={row.id} type="button" className={`app-row${row.id === selectedId ? ' sel' : ''}`} onClick={() => selectRow(row)}>
                <div style={{ minWidth: 0 }}>
                  <div className="app-name" style={{ fontWeight: 600 }}>{row.applicant_name}</div>
                  <div className="app-role">{row.opportunity_title}</div>
                </div>
                <span className="dash-badge">{row.archived ? 'Archived' : row.status}</span>
              </button>
            ))
          )}
        </div>

        <IntakeDetailPanel
          moduleConfig={moduleConfig}
          selected={selected}
          fieldLabels={fieldLabels}
          questionLabel={questionLabel}
          emailHistory={selected ? (emailHistoryByEmail[selected.applicant_email.trim().toLowerCase()] ?? []) : []}
          rates={rates}
          notesDraft={notesDraft}
          onNotesChange={setNotesDraft}
          busy={busy}
          feedback={feedback}
          canDelete={canDelete}
          onStatus={onStatus}
          onSaveNotes={onSaveNotes}
          onArchive={onArchive}
          onDelete={onDelete}
        />
      </div>
    </>
  )
}
