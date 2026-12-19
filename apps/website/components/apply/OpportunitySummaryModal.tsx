'use client'

import Link from 'next/link'
import { useEffect } from 'react'
import type { RatesPayload } from '@nextrium/applications-core/budget'
import { formatClosingDate, type OpportunityRecord } from '@nextrium/applications-core/opportunity'
import BudgetConverter from './BudgetConverter'

interface Props {
  opportunity: OpportunityRecord
  moduleLabel: string
  rates: RatesPayload
  onClose: () => void
}

export default function OpportunitySummaryModal({ opportunity, moduleLabel, rates, onClose }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const detailHref = `/apply/${opportunity.module_key}/${opportunity.slug}`
  const hasBudget = opportunity.budget_json?.mode && opportunity.budget_json.mode !== 'none'

  return (
    <div
      className="osm-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="osm-title"
      onClick={onClose}
    >
      <style>{`
        .osm-backdrop { position: fixed; inset: 0; z-index: 150; background: color-mix(in srgb, var(--navy-deep) 88%, transparent); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; padding: 20px; }
        .osm-box { background: var(--navy); border: 1px solid rgba(255,255,255,0.1); width: 100%; max-width: 620px; max-height: 90vh; display: flex; flex-direction: column; position: relative; overflow: hidden; }
        .osm-tl { position: absolute; top: -1px; left: -1px; width: 18px; height: 18px; border-top: 2px solid var(--orange); border-left: 2px solid var(--orange); pointer-events: none; }
        .osm-br { position: absolute; bottom: -1px; right: -1px; width: 18px; height: 18px; border-bottom: 2px solid var(--orange); border-right: 2px solid var(--orange); pointer-events: none; }
        .osm-head { padding: 24px 26px 16px; border-bottom: 1px solid rgba(255,255,255,0.06); display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
        .osm-badge { font-family: var(--font-mono); font-size: 8px; letter-spacing: 0.15em; text-transform: uppercase; color: var(--orange); border: 1px solid color-mix(in srgb, var(--orange) 30%, transparent); padding: 4px 10px; display: inline-block; margin-bottom: 12px; }
        .osm-title { font-family: var(--font-exo2); font-size: clamp(24px, 3vw, 32px); font-weight: 800; color: var(--white); letter-spacing: -0.5px; line-height: 1.15; }
        .osm-close { background: none; border: 1px solid rgba(255,255,255,0.14); color: var(--grey-mid); width: 36px; height: 36px; cursor: pointer; font-size: 16px; flex-shrink: 0; }
        .osm-close:hover { color: var(--white); border-color: rgba(255,255,255,0.35); }
        .osm-close:focus-visible, .osm-btn:focus-visible { outline: 2px solid var(--orange); outline-offset: 2px; }
        .osm-body { flex: 1; overflow-y: auto; overscroll-behavior: contain; padding: 24px 26px; display: flex; flex-direction: column; gap: 20px; }
        .osm-cover { width: 100%; aspect-ratio: 16 / 9; object-fit: cover; display: block; background: var(--navy-mid); }
        .osm-summary { font-family: var(--font-dm); font-size: 15px; line-height: 1.75; color: var(--off-white); }
        .osm-meta { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 14px; padding: 16px; background: var(--navy-mid); border: 1px solid rgba(255,255,255,0.06); }
        .osm-meta-label { font-family: var(--font-mono); font-size: 9px; letter-spacing: 0.15em; text-transform: uppercase; color: var(--grey-mid); margin-bottom: 4px; }
        .osm-meta-val { font-family: var(--font-dm); font-size: 14px; color: var(--white); font-weight: 400; }
        .osm-list { display: flex; flex-direction: column; gap: 10px; padding: 0; margin: 0; list-style: none; }
        .osm-list li { display: flex; gap: 10px; font-family: var(--font-dm); font-size: 14px; color: var(--off-white); line-height: 1.65; }
        .osm-list li::before { content: ''; width: 4px; height: 4px; border-radius: 50%; background: var(--orange); margin-top: 9px; flex-shrink: 0; }
        .osm-budget { padding: 16px; background: color-mix(in srgb, var(--orange) 6%, transparent); border: 1px solid color-mix(in srgb, var(--orange) 25%, transparent); }
        .osm-foot { padding: 18px 26px 22px; border-top: 1px solid rgba(255,255,255,0.06); display: flex; flex-wrap: wrap; gap: 10px; justify-content: space-between; align-items: center; }
        .osm-btn { font-family: var(--font-mono); font-size: 9px; letter-spacing: 0.15em; text-transform: uppercase; padding: 12px 20px; min-height: 42px; text-decoration: none; display: inline-flex; align-items: center; gap: 8px; border: 1px solid rgba(255,255,255,0.2); color: var(--off-white); }
        .osm-btn:hover { border-color: var(--white); color: var(--white); }
        .osm-btn.primary { background: var(--orange); border-color: var(--orange); color: var(--white); }
        .osm-btn.primary:hover { background: var(--orange-f); border-color: var(--orange-f); }
      `}</style>
      <div className="osm-box" onClick={(e) => e.stopPropagation()}>
        <div className="osm-tl" />
        <div className="osm-br" />
        <div className="osm-head">
          <div>
            <span className="osm-badge">{moduleLabel}</span>
            <h2 id="osm-title" className="osm-title">{opportunity.title}</h2>
          </div>
          <button type="button" className="osm-close" aria-label="Close summary" onClick={onClose}>✕</button>
        </div>

        <div className="osm-body">
          {typeof opportunity.cover_image_url === 'string' && /^https?:\/\//i.test(opportunity.cover_image_url) && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={opportunity.cover_image_url} alt={opportunity.title} width={640} height={360} className="osm-cover" />
          )}
          <p className="osm-summary">{opportunity.summary}</p>

          <div className="osm-meta">
            <div>
              <div className="osm-meta-label">Closes</div>
              <div className="osm-meta-val">{formatClosingDate(opportunity.closes_at)}</div>
            </div>
            {opportunity.location && (
              <div>
                <div className="osm-meta-label">Format / Location</div>
                <div className="osm-meta-val">{opportunity.location}</div>
              </div>
            )}
            {opportunity.timeline && (
              <div>
                <div className="osm-meta-label">Timeline</div>
                <div className="osm-meta-val">{opportunity.timeline}</div>
              </div>
            )}
            {opportunity.capacity && (
              <div>
                <div className="osm-meta-label">Slots</div>
                <div className="osm-meta-val">{opportunity.capacity}</div>
              </div>
            )}
          </div>

          {hasBudget && (
            <div className="osm-budget">
              <div className="osm-meta-label" style={{ marginBottom: 8 }}>Budget / Compensation</div>
              <BudgetConverter budget={opportunity.budget_json} rates={rates} surface="dark" />
            </div>
          )}

          {opportunity.expected_outcomes.length > 0 && (
            <div>
              <div className="osm-meta-label" style={{ marginBottom: 10 }}>Expected outcomes</div>
              <ul className="osm-list">
                {opportunity.expected_outcomes.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="osm-foot">
          <Link href={detailHref} className="osm-btn">Read more details →</Link>
          <Link href={`${detailHref}#apply-form`} className="osm-btn primary">Apply now →</Link>
        </div>
      </div>
    </div>
  )
}
