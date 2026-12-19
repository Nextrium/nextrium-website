'use client'

import { useState } from 'react'
import { brand } from '@nextrium/brand'
import { isNotifiableDecisionStatus } from '@nextrium/applications-core/emails'
import type { StatusStage } from '@nextrium/applications-core/modules'

interface Props {
  statuses: StatusStage[]
  currentStatus: string
  archived: boolean
  busy: string | null
  onCommitStatus: (status: string, options?: { notifyApplicant?: boolean; note?: string }) => Promise<void>
}

export default function IntakeStageControls({
  statuses,
  currentStatus,
  archived,
  busy,
  onCommitStatus,
}: Props) {
  const [pendingStage, setPendingStage] = useState<StatusStage | null>(null)
  const [notifyApplicant, setNotifyApplicant] = useState(false)
  const [note, setNote] = useState('')

  function handleStageClick(st: StatusStage) {
    if (st.value === currentStatus) return
    if (isNotifiableDecisionStatus(st.value)) {
      setPendingStage(st)
      setNotifyApplicant(false)
      setNote('')
      return
    }
    setPendingStage(null)
    void onCommitStatus(st.value)
  }

  async function handleConfirm() {
    if (!pendingStage) return
    await onCommitStatus(pendingStage.value, {
      notifyApplicant: !archived && notifyApplicant,
      note: !archived && notifyApplicant ? note : undefined,
    })
    setPendingStage(null)
    setNotifyApplicant(false)
    setNote('')
  }

  return (
    <div>
      <div className="detail-section-title">Stage</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {statuses.map((st) => {
          const isSelected = currentStatus === st.value
          const isPending = pendingStage?.value === st.value
          return (
            <button
              key={st.value}
              type="button"
              disabled={!!busy || isSelected}
              className={`status-select-btn${isSelected || isPending ? ' active' : ''}`}
              onClick={() => handleStageClick(st)}
            >
              {st.label}
            </button>
          )
        })}
      </div>

      {pendingStage && (
        <div
          style={{
            marginTop: 12,
            padding: 14,
            background: 'var(--navy-mid)',
            border: '1px solid color-mix(in srgb, var(--orange) 35%, transparent)',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ fontFamily: 'var(--font-dm)', fontSize: 13, fontWeight: 600, color: 'var(--white)' }}>
            Move submission to {pendingStage.label}
          </div>

          {archived ? (
            <div style={{ fontFamily: 'var(--font-dm)', fontSize: 12, color: 'var(--grey-mid)' }}>
              Archived submissions are never emailed. Restore this submission first to notify the applicant.
            </div>
          ) : (
            <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start', cursor: 'pointer', fontFamily: 'var(--font-dm)', fontSize: 13, color: 'var(--off-white)', lineHeight: 1.5 }}>
              <input
                type="checkbox"
                checked={notifyApplicant}
                onChange={(e) => setNotifyApplicant(e.target.checked)}
                style={{ marginTop: 2, accentColor: 'var(--orange)' }}
              />
              <span>Notify applicant by email from {brand.emails.operations}</span>
            </label>
          )}

          {!archived && notifyApplicant && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label
                htmlFor="ii-decision-note"
                style={{ fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--grey-mid)' }}
              >
                Personal note for applicant (optional)
              </label>
              <textarea
                id="ii-decision-note"
                className="editor-textarea"
                style={{ minHeight: 74 }}
                maxLength={2000}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Share next steps, scheduling link, or Accordiax escrow details…"
              />
            </div>
          )}

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="dash-new-btn" disabled={!!busy} onClick={handleConfirm}>
              {busy === 'status'
                ? 'Saving…'
                : !archived && notifyApplicant
                  ? 'Save stage & send email'
                  : 'Save stage'}
            </button>
            <button type="button" className="dash-edit-link" disabled={!!busy} onClick={() => setPendingStage(null)}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
