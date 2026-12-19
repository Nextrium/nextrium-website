'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Header from '@/components/dashboard/Header'
import CoverImageUpload from '@/components/dashboard/CoverImageUpload'
import PublishPreviewModal from '@/components/editor/PublishPreviewModal'
import RichTextEditor from '@/components/editor/RichTextEditor'
import { EMPTY_BUDGET, type BudgetConfig } from '@nextrium/applications-core/budget'
import { MODULE_PRESETS, type ApplicationModuleRecord, type IntakeModuleKey } from '@nextrium/applications-core/modules'
import { formatClosingDate, slugifyOpportunity, type CustomQuestion, type OpportunityRecord } from '@nextrium/applications-core/opportunity'
import { deleteOpportunity, saveOpportunity } from '../../actions'
import BudgetEditorSection from './BudgetEditorSection'
import CustomQuestionsEditor from './CustomQuestionsEditor'
import OpportunityPreviewSidebar from './OpportunityPreviewSidebar'

interface LinkOption {
  slug: string
  label: string
}

interface Props {
  moduleConfig: ApplicationModuleRecord
  opportunity: OpportunityRecord | null
  linkOptions: LinkOption[]
}

export default function OpportunityEditor({ moduleConfig, opportunity, linkOptions }: Props) {
  const router = useRouter()
  const isNew = !opportunity
  const moduleKey = moduleConfig.key as IntakeModuleKey
  const supportsBudget = MODULE_PRESETS[moduleKey].supportsBudget

  const [title, setTitle] = useState(opportunity?.title ?? '')
  const [slug, setSlug] = useState(opportunity?.slug ?? '')
  const [summary, setSummary] = useState(opportunity?.summary ?? '')
  const [description, setDescription] = useState(opportunity?.description ?? '')
  const [coverImageUrl, setCoverImageUrl] = useState(opportunity?.cover_image_url ?? '')
  const [location, setLocation] = useState(opportunity?.location ?? '')
  const [timeline, setTimeline] = useState(opportunity?.timeline ?? '')
  const [expectedOutcomes, setExpectedOutcomes] = useState((opportunity?.expected_outcomes ?? []).join('\n'))
  const [termsPoints, setTermsPoints] = useState((opportunity?.terms_points ?? []).join('\n'))
  const [budget, setBudget] = useState<BudgetConfig>(opportunity?.budget_json?.mode ? opportunity.budget_json : { ...EMPTY_BUDGET })
  const [customQuestions, setCustomQuestions] = useState<CustomQuestion[]>(opportunity?.custom_questions ?? [])
  const [capacity, setCapacity] = useState(opportunity?.capacity ? String(opportunity.capacity) : '')
  const [closesAt, setClosesAt] = useState(opportunity?.closes_at ? opportunity.closes_at.slice(0, 10) : '')
  const [linkedSlug, setLinkedSlug] = useState(opportunity?.linked_entity_slug ?? '')

  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [previewOpen, setPreviewOpen] = useState(false)

  async function handleSave(isPublished: boolean) {
    setBusy(isPublished ? 'publish' : 'draft')
    setError(null)
    setSuccess(null)

    const res = await saveOpportunity(
      {
        moduleKey,
        title,
        slug,
        summary,
        description,
        coverImageUrl,
        location,
        timeline,
        expectedOutcomes,
        termsPoints,
        budget,
        customQuestions,
        capacity: capacity.trim() ? Number(capacity) : null,
        closesAt: closesAt ? new Date(`${closesAt}T23:59:59Z`).toISOString() : null,
        linkedEntityType: linkedSlug ? (moduleKey === 'events' ? 'event' : moduleKey === 'pilots' ? 'product' : null) : null,
        linkedEntitySlug: linkedSlug || null,
        isPublished,
      },
      opportunity?.id ?? null,
    )
    setBusy(null)
    if (!res.ok) {
      setError(res.error)
      return
    }
    setSuccess(isPublished ? 'Published and live.' : 'Saved as draft.')
    if (isNew || res.slug !== opportunity?.slug) {
      router.push(`/opportunities/${moduleKey}/${res.slug}`)
    }
    router.refresh()
  }

  async function handleDelete() {
    if (!opportunity || !confirm(`Delete "${opportunity.title}"?`)) return
    setBusy('delete')
    setError(null)
    const res = await deleteOpportunity(opportunity.id)
    setBusy(null)
    if (!res.ok) {
      setError(res.error)
      return
    }
    router.push(`/opportunities/${moduleKey}`)
    router.refresh()
  }

  return (
    <>
      <style>{`
        .oe-layout { display: grid; grid-template-columns: minmax(0, 1fr) 310px; gap: 24px; align-items: start; }
        .oe-main { display: flex; flex-direction: column; gap: 20px; min-width: 0; }
        .oe-side { display: flex; flex-direction: column; gap: 16px; position: sticky; top: 24px; min-width: 0; }
        .editor-panel { background: var(--navy); border: 1px solid rgba(255,255,255,0.06); padding: 20px; display: flex; flex-direction: column; gap: 16px; min-width: 0; }
        .editor-panel-title { font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: var(--grey-mid); padding-bottom: 12px; border-bottom: 1px solid rgba(255,255,255,0.06); }
        .editor-field { display: flex; flex-direction: column; gap: 8px; }
        .editor-label { font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: var(--grey-mid); }
        .editor-hint { font-family: var(--font-dm); font-size: 12px; color: var(--grey-mid); line-height: 1.5; }
        .editor-input, .editor-select, .editor-textarea { background: var(--navy-mid); border: 1px solid rgba(255,255,255,0.08); color: var(--white); font-family: var(--font-dm); font-size: 14px; padding: 10px 14px; width: 100%; }
        .editor-input:focus-visible, .editor-select:focus-visible, .editor-textarea:focus-visible, .dash-new-btn:focus-visible, .dash-edit-link:focus-visible { outline: 2px solid var(--orange); outline-offset: 1px; }
        .editor-textarea { resize: vertical; min-height: 92px; line-height: 1.6; }
        .oe-actions { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
        .dash-new-btn { font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; padding: 9px 16px; background: var(--orange); border: 1px solid var(--orange); color: var(--white); cursor: pointer; text-decoration: none; display: inline-flex; align-items: center; justify-content: center; min-height: 38px; }
        .dash-new-btn:disabled, .dash-edit-link:disabled { opacity: 0.6; cursor: not-allowed; }
        .dash-edit-link { font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; padding: 9px 14px; background: none; border: 1px solid rgba(255,255,255,0.14); color: var(--grey-mid); cursor: pointer; text-decoration: none; display: inline-flex; align-items: center; justify-content: center; min-height: 38px; }
        .dash-edit-link.danger { border-color: color-mix(in srgb, var(--error) 35%, transparent); color: var(--error); }
        .editor-alert { padding: 10px 14px; font-family: var(--font-dm); font-size: 13px; border: 1px solid; margin-bottom: 14px; }
        .editor-alert.error { background: color-mix(in srgb, var(--error) 8%, transparent); border-color: color-mix(in srgb, var(--error) 30%, transparent); color: var(--error); }
        .editor-alert.success { background: color-mix(in srgb, var(--success) 8%, transparent); border-color: color-mix(in srgb, var(--success) 30%, transparent); color: var(--success); }
        @media (max-width: 1100px) { .oe-layout { grid-template-columns: 1fr; } .oe-side { position: static; } }
      `}</style>
      <Header
        title={isNew ? `New ${moduleConfig.label}` : opportunity.title}
        description={isNew ? `Publish to /apply/${moduleKey}` : opportunity.is_published ? 'Published' : 'Draft'}
        action={
          <div className="oe-actions">
            {!isNew && <button type="button" className="dash-edit-link danger" disabled={!!busy} onClick={handleDelete}>Delete</button>}
            <button type="button" className="dash-edit-link" disabled={!!busy} onClick={() => setPreviewOpen(true)}>
              Preview
            </button>
            <button type="button" className="dash-edit-link" disabled={!!busy} onClick={() => handleSave(false)}>
              {busy === 'draft' ? 'Saving…' : 'Save draft'}
            </button>
            <button type="button" className="dash-new-btn" disabled={!!busy} onClick={() => handleSave(true)}>
              {busy === 'publish' ? 'Publishing…' : 'Publish'}
            </button>
          </div>
        }
      />
      <div className="dash-content">
        {error && <div className="editor-alert error" role="alert">{error}</div>}
        {success && <div className="editor-alert success" role="status">{success}</div>}
        <div className="oe-layout">
          <div className="oe-main">
            <div className="editor-panel">
              <div className="editor-field">
                <label className="editor-label" htmlFor="oe-title">Title</label>
                <input id="oe-title" className="editor-input" maxLength={180} value={title}
                  style={{ fontSize: 20, fontFamily: 'var(--font-exo2)', fontWeight: 700 }}
                  onChange={(e) => { setTitle(e.target.value); if (isNew) setSlug(slugifyOpportunity(e.target.value)) }}
                  placeholder={`e.g. ${moduleConfig.label} title`} />
              </div>
              <div className="editor-field">
                <label className="editor-label" htmlFor="oe-summary">Short summary (shown in card and modal)</label>
                <textarea id="oe-summary" className="editor-textarea" maxLength={320} value={summary}
                  onChange={(e) => setSummary(e.target.value)} placeholder="1 to 2 clear sentences describing this call." />
              </div>
              <div className="editor-field">
                <span className="editor-label">Full brief (shown on details page)</span>
                <RichTextEditor content={description} onChange={setDescription} imageFolder="posts" />
              </div>
              <div className="editor-field">
                <label className="editor-label" htmlFor="oe-outcomes">Expected outcomes (one per line)</label>
                <textarea id="oe-outcomes" className="editor-textarea" value={expectedOutcomes}
                  onChange={(e) => setExpectedOutcomes(e.target.value)} placeholder="Deliverable or outcome 1&#10;Deliverable or outcome 2" />
              </div>
              <div className="editor-field">
                <label className="editor-label" htmlFor="oe-terms">Confirmation terms / checklist (optional, one per line)</label>
                <textarea id="oe-terms" className="editor-textarea" value={termsPoints}
                  onChange={(e) => setTermsPoints(e.target.value)} placeholder="Leave blank if no checkbox confirmation is required." />
              </div>
            </div>
            <CustomQuestionsEditor questions={customQuestions} onChange={setCustomQuestions} />
          </div>

          <div className="oe-side">
            <div className="editor-panel">
              <div className="editor-panel-title">Listing details</div>
              <div className="editor-field">
                <label className="editor-label" htmlFor="oe-slug">URL slug</label>
                <input
                  id="oe-slug"
                  className="editor-input"
                  spellCheck={false}
                  value={slug}
                  onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-\s]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').slice(0, 80))}
                  onBlur={() => setSlug((s) => slugifyOpportunity(s))}
                />
                <span className="editor-hint">/apply/{moduleKey}/{slug || 'your-slug'}</span>
              </div>
              <div className="editor-field">
                <label className="editor-label" htmlFor="oe-loc">Location or format</label>
                <input id="oe-loc" className="editor-input" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Remote or Lagos" />
              </div>
              <div className="editor-field">
                <label className="editor-label" htmlFor="oe-time">Timeline / duration</label>
                <input id="oe-time" className="editor-input" value={timeline} onChange={(e) => setTimeline(e.target.value)} placeholder="e.g. 6 weeks, Q1 Cohort" />
              </div>
              <div className="editor-field">
                <label className="editor-label" htmlFor="oe-close">Closing date (optional)</label>
                <input id="oe-close" className="editor-input" type="date" value={closesAt} onChange={(e) => setClosesAt(e.target.value)} />
              </div>
              <div className="editor-field">
                <label className="editor-label" htmlFor="oe-cap">Slot limit (optional)</label>
                <input id="oe-cap" className="editor-input" type="number" min={1} value={capacity} onChange={(e) => setCapacity(e.target.value)} placeholder="No limit" />
              </div>
              {linkOptions.length > 0 && (
                <div className="editor-field">
                  <label className="editor-label" htmlFor="oe-link">Link to {moduleKey === 'events' ? 'event' : 'product'} page</label>
                  <select id="oe-link" className="editor-select" value={linkedSlug} onChange={(e) => setLinkedSlug(e.target.value)}>
                    <option value="">Standalone listing</option>
                    {linkOptions.map((opt) => <option key={opt.slug} value={opt.slug}>{opt.label}</option>)}
                  </select>
                </div>
              )}
              <CoverImageUpload value={coverImageUrl} onChange={setCoverImageUrl} folder="events" />
            </div>
            {supportsBudget && <BudgetEditorSection value={budget} onChange={setBudget} />}
          </div>
        </div>
      </div>

      <PublishPreviewModal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        eyebrow={moduleConfig.label}
        title={title}
        summary={summary}
        publicPath={`/apply/${moduleKey}/${slug || 'your-slug'}`}
        coverImageUrl={coverImageUrl || null}
        bodyHtml={description}
        meta={[
          { label: 'Status', value: opportunity?.is_published ? 'Open' : 'Draft preview' },
          { label: 'Closes', value: closesAt ? formatClosingDate(`${closesAt}T23:59:59Z`) : 'Open until filled' },
          ...(location.trim() ? [{ label: 'Location', value: location.trim() }] : []),
          ...(timeline.trim() ? [{ label: 'Timeline', value: timeline.trim() }] : []),
          ...(capacity.trim() ? [{ label: 'Slots', value: capacity.trim() }] : []),
        ]}
        sidebar={
          <OpportunityPreviewSidebar
            budget={budget}
            outcomes={expectedOutcomes.split('\n').map((s) => s.trim()).filter(Boolean)}
            customQuestions={customQuestions}
            terms={termsPoints.split('\n').map((s) => s.trim()).filter(Boolean)}
            teamIntake={moduleConfig.features.teamIntake === true}
          />
        }
      />
    </>
  )
}
