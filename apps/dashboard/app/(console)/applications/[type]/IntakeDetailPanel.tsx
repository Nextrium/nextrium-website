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
        <div style={{ color: 'var(--grey-mid)', fontSize: 13, textAlign: 'center', padding: 24 }}>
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
        <div style={{ fontFamily: 'var(--font-exo2)', fontSize: 18, fontWeight: 700, color: 'var(--white)' }}>
          {selected.applicant_name}
        </div>
        <a className="ii-link" href={`mailto:${selected.applicant_email}`}>{selected.applicant_email}</a>
        <div style={{ fontSize: 12, color: 'var(--grey-mid)', marginTop: 4 }}>{selected.opportunity_title}</div>
      </div>

      {feedback && (
        <div className={`ii-msg ${feedback.kind}`} role="status" aria-live="polite">
          {feedback.text}
        </div>
      )}

      {selected.quote_amount !== null && selected.quote_currency && isCurrencyCode(selected.quote_currency) && (
        <div>
          <div className="ii-sec">Applicant quote</div>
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

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="ii-sec">Submitted answers</div>
        {Object.entries(answers).map(([k, v]) => {
          const url = /^https?:\/\//i.test(v) ? safeHref(v) : null
          return (
            <div key={k} style={{ fontSize: 13 }}>
              <div style={{ fontSize: 11, color: 'var(--grey-mid)' }}>{fieldLabels.get(k) ?? k}</div>
              {url ? (
                <a className="ii-link" href={url} target="_blank" rel="noopener noreferrer">{v}</a>
              ) : (
                <div style={{ color: 'var(--off-white)', whiteSpace: 'pre-wrap' }}>{v}</div>
              )}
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
            <a
              key={i}
              className="ii-link"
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
        <div className="ii-sec">Stage</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {moduleConfig.statuses.map((st) => (
            <button
              key={st.value}
              type="button"
              disabled={!!busy || selected.status === st.value}
              className={`ii-btn${selected.status === st.value ? ' primary' : ''}`}
              onClick={() => onStatus(st.value)}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="ii-sec" htmlFor="ii-notes" style={{ display: 'block' }}>Internal notes</label>
        <textarea
          id="ii-notes"
          className="ii-textarea"
          value={notesDraft}
          onChange={(e) => onNotesChange(e.target.value)}
          placeholder="Private notes for the team…"
        />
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
    </div>
  )
}
