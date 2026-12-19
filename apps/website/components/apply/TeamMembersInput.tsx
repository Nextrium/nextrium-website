'use client'

import { MAX_TEAM_MEMBERS, type TeamMember } from '@nextrium/applications-core/participation'

interface Props {
  idPrefix: string
  label: string
  hint?: string
  required?: boolean
  members: TeamMember[]
  onChange: (next: TeamMember[]) => void
}

export default function TeamMembersInput({
  idPrefix,
  label,
  hint,
  required = false,
  members,
  onChange,
}: Props) {
  const rows = members.length > 0 ? members : [{ name: '', handle: '' }]

  function updateRow(index: number, patch: Partial<TeamMember>) {
    const next = rows.map((row, i) => (i === index ? { ...row, ...patch } : row))
    onChange(next)
  }

  function addRow() {
    if (rows.length >= MAX_TEAM_MEMBERS) return
    onChange([...rows, { name: '', handle: '' }])
  }

  function removeRow(index: number) {
    const next = rows.filter((_, i) => i !== index)
    onChange(next.length > 0 ? next : [{ name: '', handle: '' }])
  }

  return (
    <fieldset className="if-fieldset">
      <legend className="if-label">
        {label}
        {!required ? ' (optional)' : ''}
      </legend>
      {hint && <p className="if-hint">{hint}</p>}

      <div className="if-repeat-list">
        {rows.map((member, i) => {
          const rowRequired = required && i === 0
          const hasAny = member.name.trim().length > 0 || member.handle.trim().length > 0
          return (
            <div key={i} className="if-member-row">
              <div className="if-group">
                <label className="if-sub-label" htmlFor={`${idPrefix}-name-${i}`}>
                  Member {i + 1} full name
                </label>
                <input
                  id={`${idPrefix}-name-${i}`}
                  name={`${idPrefix}_name_${i}`}
                  autoComplete="off"
                  className="if-input"
                  maxLength={120}
                  required={rowRequired || hasAny}
                  value={member.name}
                  onChange={(e) => updateRow(i, { name: e.target.value })}
                  placeholder="e.g. Ada Obi…"
                />
              </div>
              <div className="if-group">
                <label className="if-sub-label" htmlFor={`${idPrefix}-handle-${i}`}>
                  Social handle or profile link
                </label>
                <input
                  id={`${idPrefix}-handle-${i}`}
                  name={`${idPrefix}_handle_${i}`}
                  autoComplete="off"
                  spellCheck={false}
                  className="if-input"
                  maxLength={200}
                  required={rowRequired || hasAny}
                  value={member.handle}
                  onChange={(e) => updateRow(i, { handle: e.target.value })}
                  placeholder="e.g. @ada_dev or https://x.com/ada_dev…"
                />
              </div>
              {rows.length > 1 && (
                <button
                  type="button"
                  className="if-ghost-btn"
                  aria-label={`Remove team member ${i + 1}`}
                  onClick={() => removeRow(i)}
                >
                  Remove
                </button>
              )}
            </div>
          )
        })}
      </div>

      {rows.length < MAX_TEAM_MEMBERS && (
        <button type="button" className="if-ghost-btn" style={{ width: 'fit-content' }} onClick={addRow}>
          + Add team member
        </button>
      )}
    </fieldset>
  )
}
