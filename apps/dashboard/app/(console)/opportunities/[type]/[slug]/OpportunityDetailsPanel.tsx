'use client'

import CoverImageUpload from '@/components/dashboard/CoverImageUpload'
import PublishSwitch from '@/components/applications/PublishSwitch'
import type { IntakeModuleKey } from '@nextrium/applications-core/modules'
import { slugifyOpportunity } from '@nextrium/applications-core/opportunity'

export interface LinkOption {
  slug: string
  label: string
}

interface Props {
  moduleKey: IntakeModuleKey
  isPublished: boolean
  savedPublished: boolean | null
  busy: boolean
  slug: string
  location: string
  timeline: string
  closesAt: string
  capacity: string
  linkedSlug: string
  coverImageUrl: string
  linkOptions: LinkOption[]
  onChangePublished: (next: boolean) => void
  onChangeSlug: (next: string) => void
  onChangeLocation: (next: string) => void
  onChangeTimeline: (next: string) => void
  onChangeClosesAt: (next: string) => void
  onChangeCapacity: (next: string) => void
  onChangeLinkedSlug: (next: string) => void
  onChangeCoverImageUrl: (next: string) => void
}

export default function OpportunityDetailsPanel({
  moduleKey,
  isPublished,
  savedPublished,
  busy,
  slug,
  location,
  timeline,
  closesAt,
  capacity,
  linkedSlug,
  coverImageUrl,
  linkOptions,
  onChangePublished,
  onChangeSlug,
  onChangeLocation,
  onChangeTimeline,
  onChangeClosesAt,
  onChangeCapacity,
  onChangeLinkedSlug,
  onChangeCoverImageUrl,
}: Props) {
  const dirtyStatus = savedPublished !== null && savedPublished !== isPublished

  return (
    <div className="editor-panel">
      <div className="editor-panel-title">Listing details</div>
      <div className="editor-field">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <span className="editor-label">{isPublished ? 'Published' : 'Unpublished'}</span>
          <PublishSwitch
            checked={isPublished}
            disabled={busy}
            ariaLabel="Toggle published status"
            onChange={onChangePublished}
          />
        </div>
        <span className="editor-hint">
          {dirtyStatus
            ? 'Unsaved status change. Click Save changes to apply.'
            : isPublished
              ? 'Live on public pages and accepting applications through the API.'
              : 'Hidden from public pages and blocked from API submissions. Update scope or dates and republish anytime.'}
        </span>
      </div>

      <div className="editor-field">
        <label className="editor-label" htmlFor="oe-slug">URL slug</label>
        <input
          id="oe-slug"
          className="editor-input"
          spellCheck={false}
          value={slug}
          onChange={(e) =>
            onChangeSlug(
              e.target.value
                .toLowerCase()
                .replace(/[^a-z0-9-\s]/g, '')
                .replace(/\s+/g, '-')
                .replace(/-+/g, '-')
                .slice(0, 80),
            )
          }
          onBlur={() => onChangeSlug(slugifyOpportunity(slug))}
        />
        <span className="editor-hint">/apply/{moduleKey}/{slug || 'your-slug'}</span>
      </div>

      <div className="editor-field">
        <label className="editor-label" htmlFor="oe-loc">Location or format</label>
        <input id="oe-loc" className="editor-input" value={location} onChange={(e) => onChangeLocation(e.target.value)} placeholder="e.g. Remote or Lagos" />
      </div>
      <div className="editor-field">
        <label className="editor-label" htmlFor="oe-time">Timeline / duration</label>
        <input id="oe-time" className="editor-input" value={timeline} onChange={(e) => onChangeTimeline(e.target.value)} placeholder="e.g. 6 weeks, Q1 Cohort" />
      </div>
      <div className="editor-field">
        <label className="editor-label" htmlFor="oe-close">Closing date (optional)</label>
        <input id="oe-close" className="editor-input" type="date" value={closesAt} onChange={(e) => onChangeClosesAt(e.target.value)} />
      </div>
      <div className="editor-field">
        <label className="editor-label" htmlFor="oe-cap">Slot limit (optional)</label>
        <input id="oe-cap" className="editor-input" type="number" min={1} value={capacity} onChange={(e) => onChangeCapacity(e.target.value)} placeholder="No limit" />
      </div>

      {linkOptions.length > 0 && (
        <div className="editor-field">
          <label className="editor-label" htmlFor="oe-link">Link to {moduleKey === 'events' ? 'event' : 'product'} page</label>
          <select id="oe-link" className="editor-select" value={linkedSlug} onChange={(e) => onChangeLinkedSlug(e.target.value)}>
            <option value="">Standalone listing</option>
            {linkOptions.map((opt) => <option key={opt.slug} value={opt.slug}>{opt.label}</option>)}
          </select>
        </div>
      )}
      <CoverImageUpload value={coverImageUrl} onChange={onChangeCoverImageUrl} folder="events" />
    </div>
  )
}
