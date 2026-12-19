'use client'

import Link from 'next/link'
import { useState } from 'react'
import type { RatesPayload } from '@nextrium/applications-core/budget'
import type { ApplicationModuleRecord } from '@nextrium/applications-core/modules'
import { formatClosingDate, type OpportunityRecord } from '@nextrium/applications-core/opportunity'
import BudgetConverter from './BudgetConverter'
import OpportunitySummaryModal from './OpportunitySummaryModal'

interface Props {
  modules: ApplicationModuleRecord[]
  opportunities: OpportunityRecord[]
  rates: RatesPayload
  activeModule?: string
  openJobsCount?: number
}

export default function ApplyHubClient({
  modules,
  opportunities,
  rates,
  activeModule = 'all',
  openJobsCount = 0,
}: Props) {
  const [selected, setSelected] = useState<OpportunityRecord | null>(null)
  const labelOf = new Map(modules.map((m) => [m.key, m.label]))
  const visible = activeModule === 'all'
    ? opportunities
    : opportunities.filter((o) => o.module_key === activeModule)

  return (
    <>
      <style>{`
        .apply-tabs { display: flex; align-items: center; gap: 2px; margin-bottom: 48px; flex-wrap: wrap; }
        .apply-tab { font-family: var(--font-mono); font-size: 9px; letter-spacing: 0.18em; text-transform: uppercase; padding: 10px 18px; min-height: 40px; display: inline-flex; align-items: center; border: 1px solid rgba(255,255,255,0.1); color: var(--grey-mid); text-decoration: none; transition: color var(--transition-base), border-color var(--transition-base), background var(--transition-base); }
        .apply-tab:hover { color: var(--white); border-color: rgba(255,255,255,0.25); }
        .apply-tab.active { background: var(--orange); border-color: var(--orange); color: var(--white); }
        .apply-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 1px; background: rgba(255,255,255,0.06); }
        .apply-card { background: var(--navy); padding: 40px 32px 32px; display: flex; flex-direction: column; gap: 16px; text-align: left; position: relative; transition: background var(--transition-base); }
        .apply-card::before, .apply-card::after { content: ''; position: absolute; width: 12px; height: 12px; border-color: transparent; border-style: solid; transition: border-color var(--transition-slow); pointer-events: none; }
        .apply-card::before { top: -1px; left: -1px; border-width: 2px 0 0 2px; }
        .apply-card::after { bottom: -1px; right: -1px; border-width: 0 2px 2px 0; }
        .apply-card:hover { background: var(--navy-mid); }
        .apply-card:hover::before, .apply-card:hover::after { border-color: var(--orange); }
        .apply-card-cover { width: 100%; aspect-ratio: 16 / 9; object-fit: cover; display: block; background: var(--navy-mid); }
        .apply-card-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
        .apply-badge { font-family: var(--font-mono); font-size: 8px; letter-spacing: 0.15em; text-transform: uppercase; padding: 4px 10px; color: var(--orange); border: 1px solid color-mix(in srgb, var(--orange) 30%, transparent); }
        .apply-close { font-family: var(--font-mono); font-size: 9px; letter-spacing: 0.1em; color: var(--grey-mid); }
        .apply-card-trigger { background: none; border: none; padding: 0; text-align: left; cursor: pointer; display: flex; flex-direction: column; gap: 12px; flex: 1; }
        .apply-card-trigger:focus-visible, .apply-card-action:focus-visible, .apply-tab:focus-visible { outline: 2px solid var(--orange); outline-offset: 2px; }
        .apply-card-title { font-family: var(--font-exo2); font-size: 22px; font-weight: 700; color: var(--white); letter-spacing: -0.3px; line-height: 1.2; }
        .apply-card-sum { font-family: var(--font-dm); font-size: 14px; color: var(--grey-mid); line-height: 1.7; margin: 0; }
        .apply-card-foot { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding-top: 16px; border-top: 1px solid rgba(255,255,255,0.06); font-family: var(--font-mono); font-size: 9px; letter-spacing: 0.15em; text-transform: uppercase; color: var(--grey-mid); }
        .apply-card-action { background: none; border: none; padding: 4px 0; cursor: pointer; font-family: inherit; font-size: inherit; letter-spacing: inherit; text-transform: inherit; color: var(--orange); }
        .apply-empty { padding: 80px 40px; background: var(--navy); border: 1px solid rgba(255,255,255,0.06); text-align: center; }
        .apply-empty-title { font-family: var(--font-exo2); font-weight: 700; font-size: 22px; color: var(--white); margin-bottom: 12px; }
        .apply-empty-sub { font-family: var(--font-dm); font-size: 14px; color: var(--grey-mid); line-height: 1.7; }
        @media (max-width: 600px) { .apply-tab { padding: 8px 14px; font-size: 8px; } .apply-empty { padding: 56px 24px; } }
      `}</style>

      <div className="apply-tabs">
        <Link href="/apply" className={`apply-tab${activeModule === 'all' ? ' active' : ''}`}>All open</Link>
        <Link href="/careers" className="apply-tab">Jobs{openJobsCount > 0 ? ` (${openJobsCount})` : ''}</Link>
        {modules.map((m) => (
          <Link
            key={m.key}
            href={`/apply/${m.key}`}
            className={`apply-tab${activeModule === m.key ? ' active' : ''}`}
          >
            {m.plural_label}
          </Link>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="apply-empty">
          <div className="apply-empty-title">No open opportunities right now.</div>
          <p className="apply-empty-sub">
            Check back soon or explore <Link href="/careers" style={{ color: 'var(--orange)' }}>open roles on Careers →</Link>
          </p>
        </div>
      ) : (
        <div className="apply-grid">
          {visible.map((opp) => {
            const hasBudget = opp.budget_json?.mode && opp.budget_json.mode !== 'none'
            const hasCover = typeof opp.cover_image_url === 'string' && /^https?:\/\//i.test(opp.cover_image_url)
            return (
              <article key={opp.id} className="apply-card">
                {hasCover && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={opp.cover_image_url!}
                    alt={opp.title}
                    width={640}
                    height={360}
                    loading="lazy"
                    className="apply-card-cover"
                  />
                )}
                <div className="apply-card-top">
                  <span className="apply-badge">{labelOf.get(opp.module_key) ?? opp.module_key}</span>
                  <span className="apply-close">{formatClosingDate(opp.closes_at)}</span>
                </div>
                <button type="button" className="apply-card-trigger" onClick={() => setSelected(opp)}>
                  <div className="apply-card-title">{opp.title}</div>
                  <p className="apply-card-sum">{opp.summary}</p>
                </button>
                {hasBudget && (
                  <BudgetConverter budget={opp.budget_json} rates={rates} surface="dark" compact />
                )}
                <div className="apply-card-foot">
                  <span>{opp.location ?? 'Open'}</span>
                  <button type="button" className="apply-card-action" onClick={() => setSelected(opp)}>
                    View summary →
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {selected && (
        <OpportunitySummaryModal
          opportunity={selected}
          moduleLabel={labelOf.get(selected.module_key) ?? selected.module_key}
          rates={rates}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  )
}
