'use client'

import { isCurrencyCode, type UsdRatesMap } from '@nextrium/applications-core/budget'
import type { ApplicationModuleRecord } from '@nextrium/applications-core/modules'
import { PARTICIPATION_FIELD_LABELS } from '@nextrium/applications-core/participation'
import type { IntakeApplication } from '@nextrium/supabase/database'
import type { IntakeEmailLogEntry } from '@/lib/applications/store'
import AnswerValueDisplay from '@/components/applications/AnswerValueDisplay'
import CompactCurrencyConverter from '@/components/applications/CompactCurrencyConverter'
import IntakeStageControls from './IntakeStageControls'

interface Props {
  moduleConfig: ApplicationModuleRecord
  selected: IntakeApplication | null
  fieldLabels: Map<string, string>
  questionLabel: (id: string) => string
  emailHistory: IntakeEmailLogEntry[]
  rates: UsdRatesMap
  notesDraft: string
  onNotesChange: (next: string) => void
  busy: string | null
  feedback: { kind: 'ok' | 'error'; text: string } | null
  canDelete: boolean
  onStatus: (status: string, options?: { notifyApplicant?: boolean; note?: string }) => Promise<void>
  onSaveNotes: () => void
  onArchive: (archived: boolean) => void
  onDelete: () => void
}

export default function IntakeDetailPanel({
  moduleConfig,
  selected,
  fieldLabels,
  questionLabel,
  emailHistory,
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

  const answers = (selected.answers ?? {}) as Record<string, unknown>
  const customAnswers = (selected.custom_answers ?? {}) as Record<string, unknown>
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
        {Object.entries(answers).map(([k, v]) => (
          <div key={k}>
            <div className="dash-row-meta">{fieldLabels.get(k) ?? PARTICIPATION_FIELD_LABELS[k] ?? k}</div>
            <AnswerValueDisplay fieldKey={k} value={v} />
          </div>
        ))}
        {Object.entries(customAnswers).map(([k, v]) => (
          <div key={k}>
            <div className="dash-row-meta">{questionLabel(k)}</div>
            <AnswerValueDisplay value={v} />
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

      <IntakeStageControls
        key={selected.id}
        statuses={moduleConfig.statuses}
        currentStatus={selected.status}
        archived={selected.archived}
        busy={busy}
        onCommitStatus={onStatus}
      />

      {emailHistory.length > 0 && (
        <div>
          <div className="detail-section-title">Emails sent ({emailHistory.length})</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {emailHistory.map((log) => (
              <div
                key={log.id}
                style={{
                  padding: '8px 10px',
                  background: 'var(--navy-mid)',
                  border: '1px solid rgba(255,255,255,0.06)',
                  fontFamily: 'var(--font-dm)',
                  fontSize: 12,
                  color: 'var(--off-white)',
                }}
              >
                <div style={{ fontWeight: 500 }}>{log.subject}</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--grey-mid)', marginTop: 2 }}>
                  From {log.senderEmail || 'system'} · {log.createdAt ? new Date(log.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : ''}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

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
