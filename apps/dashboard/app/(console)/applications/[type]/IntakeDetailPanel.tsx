'use client'

import { isCurrencyCode, type UsdRatesMap } from '@nextrium/applications-core/budget'
import type { ApplicationModuleRecord } from '@nextrium/applications-core/modules'
import type { IntakeApplication } from '@nextrium/supabase/database'
import { safeHref } from '@/lib/dashboard/safeHref'
import CompactCurrencyConverter from '@/components/applications/CompactCurrencyConverter'

interface Props {
  moduleConfig: ApplicationModuleRecord
  selected: IntakeApplication | null
  fieldLabels: Map<string, string>
  questionLabel: (id: string) => string
  rates: UsdRatesMap
  notesDraft: string
  onNotesChange: (next: string) => void
  busy: string | null
  feedback: { kind: 'ok' | 'error'; text: string } | null
  canDelete: boolean
  onStatus: (status: string) => void
  onSaveNotes: () => void
  onArchive: (archived: boolean) => void
  onDelete: () => void
}

export default function IntakeDetailPanel({
  moduleConfig,
  selected,
  fieldLabels,
  questionLabel,
  rates,
  notesDraft,
  onNotesChange,
  busy,
  feedback,
  canDelete,
  onStatus,
  onSaveNotes,
  onArchive,
  onDelete,
}: Props) {
  if (!selected) {
    return (
      <div className="ii-card ii-detail">
        <div className="detail-empty" style={{ textAlign: 'center', padding: 24 }}>
          Select a submission to review.
        </div>
      </div>
    )
  }

  const answers = (selected.answers ?? {}) as Record<string, string>
  const customAnswers = (selected.custom_answers ?? {}) as Record<string, string>
  const attachments = (Array.isArray(selected.attachments) ? selected.attachments : []) as { name: string; path: string }[]

  return (
    <div className="ii-card ii-detail">
      <div>
        <div className="detail-name" style={{ fontFamily: 'var(--font-exo2)', fontWeight: 700 }}>
          {selected.applicant_name}
        </div>
        <a className="detail-email" href={`mailto:${selected.applicant_email}`}>{selected.applicant_email}</a>
        <div className="app-role" style={{ marginTop: 4 }}>{selected.opportunity_title}</div>
      </div>

      {feedback && (
        <div className={`ii-msg ${feedback.kind}`} role="status" aria-live="polite">
          {feedback.text}
        </div>
      )}

      {selected.quote_amount !== null && selected.quote_currency && isCurrencyCode(selected.quote_currency) && (
        <div>
          <div className="detail-section-title">Applicant quote</div>
          <CompactCurrencyConverter
            budget={{
              mode: 'fixed',
              label: null,
              currency: selected.quote_currency,
              amountMin: Number(selected.quote_amount),
              amountMax: null,
              allowApplicantQuote: false,
            }}
            rates={rates}
          />
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="detail-section-title">Submitted answers</div>
        {Object.entries(answers).map(([k, v]) => {
          const url = /^https?:\/\//i.test(v) ? safeHref(v) : null
          return (
            <div key={k}>
              <div className="dash-row-meta">{fieldLabels.get(k) ?? k}</div>
              {url ? (
                <a className="detail-email" href={url} target="_blank" rel="noopener noreferrer">{v}</a>
              ) : (
                <div className="detail-text" style={{ whiteSpace: 'pre-wrap' }}>{v}</div>
              )}
            </div>
          )
        })}
        {Object.entries(customAnswers).map(([k, v]) => (
          <div key={k}>
            <div className="dash-row-meta">{questionLabel(k)}</div>
            <div className="detail-text" style={{ whiteSpace: 'pre-wrap' }}>{v}</div>
          </div>
        ))}
      </div>

      {attachments.length > 0 && (
        <div>
          <div className="detail-section-title">Attachments</div>
          {attachments.map((att, i) => (
            <a
              key={i}
              className="detail-email"
              style={{ display: 'block', marginBottom: 4 }}
              href={`/api/intake-file?path=${encodeURIComponent(att.path)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Download {att.name} ↗
            </a>
          ))}
        </div>
      )}

      <div>
        <div className="detail-section-title">Stage</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {moduleConfig.statuses.map((st) => (
            <button
              key={st.value}
              type="button"
              disabled={!!busy || selected.status === st.value}
              className={`status-select-btn${selected.status === st.value ? ' active' : ''}`}
              onClick={() => onStatus(st.value)}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="detail-section-title" htmlFor="ii-notes" style={{ display: 'block' }}>Internal notes</label>
        <textarea
          id="ii-notes"
          className="editor-textarea"
          value={notesDraft}
          onChange={(e) => onNotesChange(e.target.value)}
          placeholder="Private notes for the team…"
        />
        <button type="button" className="dash-new-btn" style={{ marginTop: 8 }} disabled={!!busy} onClick={onSaveNotes}>
          {busy === 'notes' ? 'Saving…' : 'Save notes'}
        </button>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, paddingTop: 10, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
        <button type="button" className="dash-edit-link" disabled={!!busy} onClick={() => onArchive(!selected.archived)}>
          {selected.archived ? 'Unarchive' : 'Archive'}
        </button>
        {canDelete && (
          <button type="button" className="dash-edit-link danger" disabled={!!busy} onClick={onDelete}>Delete</button>
        )}
      </div>
    </div>
  )
}
