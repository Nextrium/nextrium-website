'use client'

import { isTeamMemberList } from '@nextrium/applications-core/participation'
import { safeHref } from '@/lib/dashboard/safeHref'

interface Props {
  fieldKey?: string
  value: unknown
}

export default function AnswerValueDisplay({ fieldKey, value }: Props) {
  if (isTeamMemberList(value)) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4 }}>
        {value.map((member, idx) => {
          const link = /^https?:\/\//i.test(member.handle) ? safeHref(member.handle) : null
          return (
            <div
              key={`${member.name}-${idx}`}
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                gap: 8,
                padding: '8px 10px',
                background: 'var(--navy-mid)',
                border: '1px solid rgba(255,255,255,0.06)',
              }}
            >
              <span className="detail-text" style={{ fontWeight: 500 }}>{member.name}</span>
              {link ? (
                <a className="detail-email" href={link} target="_blank" rel="noopener noreferrer">{member.handle}</a>
              ) : (
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--orange)' }}>{member.handle}</span>
              )}
            </div>
          )
        })}
      </div>
    )
  }

  if (Array.isArray(value)) {
    const items = value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    if (items.length === 0) return null
    return (
      <ul style={{ margin: '4px 0 0', paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 4 }}>
        {items.map((item, idx) => {
          const link = /^https?:\/\//i.test(item) ? safeHref(item) : null
          return (
            <li key={idx} className="detail-text">
              {link ? (
                <a className="detail-email" href={link} target="_blank" rel="noopener noreferrer">{item}</a>
              ) : (
                item
              )}
            </li>
          )
        })}
      </ul>
    )
  }

  const text = typeof value === 'string' ? value : String(value ?? '')
  if (!text) return null

  if (fieldKey === 'applicant_type') {
    return <div className="detail-text">{text === 'team' ? 'Team / Studio' : 'Individual'}</div>
  }

  const url = /^https?:\/\//i.test(text) ? safeHref(text) : null
  if (url) {
    return <a className="detail-email" href={url} target="_blank" rel="noopener noreferrer">{text}</a>
  }

  return <div className="detail-text" style={{ whiteSpace: 'pre-wrap' }}>{text}</div>
}
