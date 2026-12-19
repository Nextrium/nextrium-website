'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Header from '@/components/dashboard/Header'
import CoverImageUpload from '@/components/dashboard/CoverImageUpload'
import RichTextEditor from '@/components/editor/RichTextEditor'
import { EMPTY_BUDGET, type BudgetConfig } from '@nextrium/applications-core/budget'
import { MODULE_PRESETS, type ApplicationModuleRecord, type IntakeModuleKey } from '@nextrium/applications-core/modules'
import { slugifyOpportunity, type CustomQuestion, type OpportunityRecord } from '@nextrium/applications-core/opportunity'
import { deleteOpportunity, saveOpportunity } from '../../actions'
import BudgetEditorSection from './BudgetEditorSection'
import CustomQuestionsEditor from './CustomQuestionsEditor'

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
        .oe-main { display: flex; flex-direction: column; gap: 18px; min-width: 0; }
        .oe-side { display: flex; flex-direction: column; gap: 16px; position: sticky; top: 24px; min-width: 0; }
        .oe-panel { background: var(--navy); border: 1px solid rgba(255,255,255,0.06); padding: 20px; display: flex; flex-direction: column; gap: 12px; min-width: 0; }
        .oe-panel-title { font-family: var(--font-mono); font-size: 9px; letter-spacing: 0.18em; text-transform: uppercase; color: var(--grey-mid); padding-bottom: 10px; border-bottom: 1px solid rgba(255,255,255,0.06); }
        .oe-field { display: flex; flex-direction: column; gap: 6px; }
        .oe-label { font-family: var(--font-mono); font-size: 9px; letter-spacing: 0.16em; text-transform: uppercase; color: var(--grey-mid); }
        .oe-hint { font-size: 11.5px; color: var(--grey-mid); line-height: 1.5; }
        .oe-input, .oe-select, .oe-textarea { background: var(--navy-mid); border: 1px solid rgba(255,255,255,0.08); color: var(--white); font-family: var(--font-dm); font-size: 13.5px; padding: 10px 12px; width: 100%; }
        .oe-input:focus-visible, .oe-select:focus-visible, .oe-textarea:focus-visible, .oe-btn:focus-visible { outline: 2px solid var(--orange); outline-offset: 1px; }
        .oe-textarea { resize: vertical; min-height: 92px; line-height: 1.55; }
        .oe-actions { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
        .oe-btn { font-family: var(--font-mono); font-size: 8px; letter-spacing: 0.12em; text-transform: uppercase; padding: 9px 16px; background: var(--orange); border: 1px solid var(--orange); color: var(--white); cursor: pointer; text-decoration: none; display: inline-flex; align-items: center; justify-content: center; min-height: 38px; }
        .oe-btn:disabled { opacity: 0.6; cursor: not-allowed; }
        .oe-btn.ghost { background: none; border-color: rgba(255,255,255,0.14); color: var(--grey-mid); }
        .oe-btn.danger { background: none; border-color: color-mix(in srgb, var(--error) 35%, transparent); color: var(--error); }
        .oe-alert { padding: 10px 14px; font-size: 12.5px; border: 1px solid; margin-bottom: 14px; }
        .oe-alert.error { background: color-mix(in srgb, var(--error) 8%, transparent); border-color: color-mix(in srgb, var(--error) 30%, transparent); color: var(--error); }
        .oe-alert.success { background: color-mix(in srgb, var(--success) 8%, transparent); border-color: color-mix(in srgb, var(--success) 30%, transparent); color: var(--success); }
        @media (max-width: 1100px) { .oe-layout { grid-template-columns: 1fr; } .oe-side { position: static; } }
      `}</style>
      <Header
        title={isNew ? `New ${moduleConfig.label}` : opportunity.title}
        description={isNew ? `Publish to /apply/${moduleKey}` : opportunity.is_published ? 'Published' : 'Draft'}
        action={
          <div className="oe-actions">
            {!isNew && <button type="button" className="oe-btn danger" disabled={!!busy} onClick={handleDelete}>Delete</button>}
            <button type="button" className="oe-btn ghost" disabled={!!busy} onClick={() => handleSave(false)}>
              {busy === 'draft' ? 'Saving…' : 'Save draft'}
            </button>
            <button type="button" className="oe-btn" disabled={!!busy} onClick={() => handleSave(true)}>
              {busy === 'publish' ? 'Publishing…' : 'Publish'}
            </button>
          </div>
        }
      />
      <div className="dash-content">
        {error && <div className="oe-alert error" role="alert">{error}</div>}
        {success && <div className="oe-alert success" role="status">{success}</div>}
        <div className="oe-layout">
          <div className="oe-main">
            <div className="oe-panel">
              <div className="oe-field">
                <label className="oe-label" htmlFor="oe-title">Title</label>
                <input id="oe-title" className="oe-input" maxLength={180} value={title}
                  style={{ fontSize: 20, fontFamily: 'var(--font-exo2)', fontWeight: 700 }}
                  onChange={(e) => { setTitle(e.target.value); if (isNew) setSlug(slugifyOpportunity(e.target.value)) }}
                  placeholder={`e.g. ${moduleConfig.label} title`} />
              </div>
              <div className="oe-field">
                <label className="oe-label" htmlFor="oe-summary">Short summary (shown in card and modal)</label>
                <textarea id="oe-summary" className="oe-textarea" maxLength={320} value={summary}
                  onChange={(e) => setSummary(e.target.value)} placeholder="1 to 2 clear sentences describing this call." />
              </div>
              <div className="oe-field">
                <span className="oe-label">Full brief (shown on details page)</span>
                <RichTextEditor content={description} onChange={setDescription} imageFolder="posts" />
              </div>
              <div className="oe-field">
                <label className="oe-label" htmlFor="oe-outcomes">Expected outcomes (one per line)</label>
                <textarea id="oe-outcomes" className="oe-textarea" value={expectedOutcomes}
                  onChange={(e) => setExpectedOutcomes(e.target.value)} placeholder="Deliverable or outcome 1&#10;Deliverable or outcome 2" />
              </div>
              <div className="oe-field">
                <label className="oe-label" htmlFor="oe-terms">Confirmation terms / checklist (optional, one per line)</label>
                <textarea id="oe-terms" className="oe-textarea" value={termsPoints}
                  onChange={(e) => setTermsPoints(e.target.value)} placeholder="Leave blank if no checkbox confirmation is required." />
              </div>
            </div>
            <CustomQuestionsEditor questions={customQuestions} onChange={setCustomQuestions} />
          </div>

          <div className="oe-side">
            <div className="oe-panel">
              <div className="oe-panel-title">Listing details</div>
              <div className="oe-field">
                <label className="oe-label" htmlFor="oe-slug">URL slug</label>
                <input
                  id="oe-slug"
                  className="oe-input"
                  spellCheck={false}
                  value={slug}
                  onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-\s]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').slice(0, 80))}
                  onBlur={() => setSlug((s) => slugifyOpportunity(s))}
                />
                <span className="oe-hint">/apply/{moduleKey}/{slug || 'your-slug'}</span>
              </div>
              <div className="oe-field">
                <label className="oe-label" htmlFor="oe-loc">Location or format</label>
                <input id="oe-loc" className="oe-input" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Remote or Lagos" />
              </div>
              <div className="oe-field">
                <label className="oe-label" htmlFor="oe-time">Timeline / duration</label>
                <input id="oe-time" className="oe-input" value={timeline} onChange={(e) => setTimeline(e.target.value)} placeholder="e.g. 6 weeks, Q1 Cohort" />
              </div>
              <div className="oe-field">
                <label className="oe-label" htmlFor="oe-close">Closing date (optional)</label>
                <input id="oe-close" className="oe-input" type="date" value={closesAt} onChange={(e) => setClosesAt(e.target.value)} />
              </div>
              <div className="oe-field">
                <label className="oe-label" htmlFor="oe-cap">Slot limit (optional)</label>
                <input id="oe-cap" className="oe-input" type="number" min={1} value={capacity} onChange={(e) => setCapacity(e.target.value)} placeholder="No limit" />
              </div>
              {linkOptions.length > 0 && (
                <div className="oe-field">
                  <label className="oe-label" htmlFor="oe-link">Link to {moduleKey === 'events' ? 'event' : 'product'} page</label>
                  <select id="oe-link" className="oe-select" value={linkedSlug} onChange={(e) => setLinkedSlug(e.target.value)}>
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
    </>
  )
}
