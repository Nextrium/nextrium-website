import Link from 'next/link'
import { notFound } from 'next/navigation'
import Header from '@/components/dashboard/Header'
import { getVerifiedIdentity } from '@/lib/dashboard/getRole'
import { canRoleAccessModule, isIntakeModuleKey } from '@nextrium/applications-core/modules'
import { formatBudgetSummary } from '@nextrium/applications-core/budget'
import { formatClosingDate } from '@nextrium/applications-core/opportunity'
import { loadModuleConfig, loadOpportunitiesByModule } from '@/lib/applications/store'
import OpportunityPublishToggle from './OpportunityPublishToggle'

export const dynamic = 'force-dynamic'

interface Props {
  params: Promise<{ type: string }>
}

export async function generateMetadata({ params }: Props) {
  const { type } = await params
  return { title: `${type.charAt(0).toUpperCase()}${type.slice(1)} opportunities` }
}

export default async function OpportunitiesListPage({ params }: Props) {
  const { type } = await params
  if (!isIntakeModuleKey(type)) notFound()

  const me = await getVerifiedIdentity()
  const moduleConfig = await loadModuleConfig(type)
  if (!me || !canRoleAccessModule(me.role, moduleConfig)) notFound()

  const { rows, tableReady } = await loadOpportunitiesByModule(type)
  const now = new Date()

  return (
    <>
      <style>{`
        .dash-list-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 24px; }
        .dash-list-count { font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: var(--grey-mid); }
        .dash-new-btn { font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; padding: 10px 20px; background: var(--orange); color: var(--white); border: none; text-decoration: none; display: inline-flex; align-items: center; gap: 8px; min-height: 38px; transition: background 0.15s ease; }
        .dash-new-btn:hover { background: var(--orange-f); }
        .dash-table-wrap { background: var(--navy); border: 1px solid rgba(255,255,255,0.06); }
        .dash-table { width: 100%; border-collapse: collapse; }
        .dash-table th { font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: var(--grey-mid); padding: 10px 16px; text-align: left; border-bottom: 1px solid rgba(255,255,255,0.06); background: var(--navy); white-space: nowrap; }
        .dash-table td { padding: 14px 16px; font-family: var(--font-dm); font-size: 14px; color: var(--off-white); border-bottom: 1px solid rgba(255,255,255,0.04); vertical-align: middle; }
        .dash-table tr:hover td { background: rgba(255,255,255,0.02); }
        .dash-table tr:last-child td { border-bottom: none; }
        .dash-table a.opp-title { color: var(--white); text-decoration: none; font-weight: 500; }
        .dash-table a.opp-title:hover { color: var(--orange); }
        .dash-badge { font-family: var(--font-mono); font-size: 10px; letter-spacing: 0.08em; text-transform: uppercase; padding: 3px 8px; display: inline-block; white-space: nowrap; border: 1px solid rgba(255,255,255,0.14); color: var(--grey-mid); }
        .badge-open { color: var(--success); border-color: color-mix(in srgb, var(--success) 30%, transparent); background: color-mix(in srgb, var(--success) 10%, transparent); }
        .badge-closed { color: var(--error); border-color: color-mix(in srgb, var(--error) 30%, transparent); background: color-mix(in srgb, var(--error) 8%, transparent); }
        .dash-edit-link { font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: var(--grey-mid); text-decoration: none; padding: 6px 10px; border: 1px solid rgba(255,255,255,0.08); display: inline-block; margin-right: 6px; transition: color 0.15s ease, border-color 0.15s ease; }
        .dash-edit-link:hover { color: var(--white); border-color: rgba(255,255,255,0.2); }
        .dash-empty-state { padding: 64px 32px; text-align: center; background: var(--navy); border: 1px solid rgba(255,255,255,0.06); }
        .dash-empty-title { font-family: var(--font-exo2); font-weight: 700; font-size: 20px; color: var(--white); margin-bottom: 8px; }
        .dash-empty-desc { font-family: var(--font-dm); font-size: 14px; color: var(--grey-mid); margin-bottom: 24px; }
        .opp-note { padding: 12px 16px; margin-bottom: 16px; font-family: var(--font-dm); font-size: 13px; border: 1px solid color-mix(in srgb, var(--gold) 30%, transparent); background: color-mix(in srgb, var(--gold) 7%, transparent); color: var(--warning); }
      `}</style>
      <Header
        title={`${moduleConfig.plural_label} opportunities`}
        description={moduleConfig.description}
        action={<Link href={`/opportunities/${type}/new`} className="dash-new-btn">+ New {moduleConfig.label}</Link>}
      />
      <div className="dash-content">
        {!tableReady && (
          <div className="opp-note">Run the additive Applications SQL script on the main database to enable creating and publishing {moduleConfig.plural_label.toLowerCase()} listings.</div>
        )}
        {!moduleConfig.is_enabled && (
          <div className="opp-note">This module is currently turned OFF in Settings &gt; Application Modules. Public visitors cannot see these listings.</div>
        )}
        {rows.length === 0 ? (
          <div className="dash-empty-state">
            <div className="dash-empty-title">No {moduleConfig.plural_label.toLowerCase()} listings yet.</div>
            <div className="dash-empty-desc">Create your first {moduleConfig.label.toLowerCase()} listing to start accepting applications.</div>
            <Link href={`/opportunities/${type}/new`} className="dash-new-btn">+ New {moduleConfig.label}</Link>
          </div>
        ) : (
          <>
            <div className="dash-list-header">
              <span className="dash-list-count">{rows.length} listing{rows.length !== 1 ? 's' : ''}</span>
            </div>
            <div className="dash-table-wrap">
              <table className="dash-table">
                <thead>
                  <tr><th>Title</th><th>Status</th><th>Budget</th><th>Closes</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {rows.map((opp) => {
                    const isExpired = Boolean(opp.closes_at && new Date(opp.closes_at).getTime() <= now.getTime())
                    const budgetText = opp.budget_json?.mode && opp.budget_json.mode !== 'none'
                      ? formatBudgetSummary(opp.budget_json).text
                      : '-'
                    return (
                      <tr key={opp.id}>
                        <td>
                          <Link href={`/opportunities/${type}/${opp.slug}`} className="opp-title">{opp.title}</Link>
                          <div className="dash-row-meta">{opp.summary}</div>
                        </td>
                        <td>
                          <OpportunityPublishToggle
                            id={opp.id}
                            title={opp.title}
                            initialPublished={opp.is_published}
                            isExpired={isExpired}
                          />
                        </td>
                        <td className="dash-row-meta">{budgetText}</td>
                        <td className="dash-row-meta">{formatClosingDate(opp.closes_at)}</td>
                        <td style={{ whiteSpace: 'nowrap' }}>
                          <Link href={`/opportunities/${type}/${opp.slug}`} className="dash-edit-link">Edit →</Link>
                          <Link href={`/applications/${type}?opportunity=${opp.slug}`} className="dash-edit-link">Inbox</Link>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </>
  )
}
