'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import PublishSwitch from '@/components/applications/PublishSwitch'
import { setOpportunityPublished } from '../actions'

interface Props {
  id: string
  title: string
  initialPublished: boolean
  isExpired: boolean
}

export default function OpportunityPublishToggle({ id, title, initialPublished, isExpired }: Props) {
  const router = useRouter()
  const [published, setPublished] = useState(initialPublished)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleToggle(next: boolean) {
    setBusy(true)
    setError(null)
    const res = await setOpportunityPublished(id, next)
    setBusy(false)
    if (!res.ok) {
      setError(res.error)
      return
    }
    setPublished(res.isPublished)
    router.refresh()
  }

  const label = !published ? 'Unpublished' : isExpired ? 'Closed' : 'Published'
  const badgeClass = !published ? '' : isExpired ? 'badge-closed' : 'badge-open'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
        <PublishSwitch
          checked={published}
          disabled={busy}
          ariaLabel={`${published ? 'Unpublish' : 'Publish'} ${title}`}
          onChange={handleToggle}
        />
        <span className={`dash-badge ${badgeClass}`}>
          {busy ? 'Saving…' : label}
        </span>
      </div>
      {error && (
        <span role="alert" style={{ fontFamily: 'var(--font-dm)', fontSize: 11, color: 'var(--error)' }}>
          {error}
        </span>
      )}
    </div>
  )
}
