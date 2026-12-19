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
        .apply-tabs { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 36px; }
        .apply-tab { font-family: var(--font-mono); font-size: 9px; letter-spacing: 0.16em; text-transform: uppercase; padding: 10px 16px; min-height: 40px; display: inline-flex; align-items: center; border: 1px solid rgba(255,255,255,0.12); color: var(--grey-mid); text-decoration: none; }
        .apply-tab:hover { color: var(--white); border-color: rgba(255,255,255,0.3); }
        .apply-tab.active { background: var(--orange); border-color: var(--orange); color: var(--white); }
        .apply-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(310px, 1fr)); gap: 1px; background: rgba(255,255,255,0.06); }
        .apply-card { background: var(--navy); padding: 28px; display: flex; flex-direction: column; gap: 14px; text-align: left; border: none; cursor: pointer; text-decoration: none; position: relative; transition: background 0.15s ease; }
        .apply-card:hover { background: var(--navy-mid); }
        .apply-card-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
        .apply-badge { font-family: var(--font-mono); font-size: 8px; letter-spacing: 0.14em; text-transform: uppercase; padding: 3px 8px; color: var(--orange); border: 1px solid color-mix(in srgb, var(--orange) 35%, transparent); }
        .apply-close { font-family: var(--font-mono); font-size: 9px; color: var(--grey-mid); }
        .apply-card-title { font-family: var(--font-exo2); font-size: 20px; font-weight: 700; color: var(--white); letter-spacing: -0.3px; line-height: 1.25; }
        .apply-card-sum { font-size: 13.5px; color: var(--grey-mid); line-height: 1.6; flex: 1; }
        .apply-card-foot { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding-top: 14px; border-top: 1px solid rgba(255,255,255,0.06); font-family: var(--font-mono); font-size: 9px; letter-spacing: 0.12em; text-transform: uppercase; color: var(--orange); }
        .apply-empty { padding: 56px 24px; background: var(--navy); border: 1px solid rgba(255,255,255,0.06); text-align: center; color: var(--grey-mid); font-size: 14px; }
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
          No open opportunities in this category right now. Check back soon or explore <Link href="/careers" style={{ color: 'var(--orange)' }}>open roles on Careers →</Link>
        </div>
      ) : (
        <div className="apply-grid">
          {visible.map((opp) => {
            const hasBudget = opp.budget_json?.mode && opp.budget_json.mode !== 'none'
            return (
              <div key={opp.id} className="apply-card" onClick={() => setSelected(opp)} role="button" tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelected(opp) } }}
              >
                <div className="apply-card-top">
                  <span className="apply-badge">{labelOf.get(opp.module_key) ?? opp.module_key}</span>
                  <span className="apply-close">{formatClosingDate(opp.closes_at)}</span>
                </div>
                <div className="apply-card-title">{opp.title}</div>
                <p className="apply-card-sum">{opp.summary}</p>
                {hasBudget && (
                  <div onClick={(e) => e.stopPropagation()}>
                    <BudgetConverter budget={opp.budget_json} rates={rates} surface="dark" compact />
                  </div>
                )}
                <div className="apply-card-foot">
                  <span>{opp.location ?? 'Open'}</span>
                  <span>View summary →</span>
                </div>
              </div>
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
