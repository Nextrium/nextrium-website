import Link from 'next/link'
import { notFound } from 'next/navigation'
import Header from '@/components/dashboard/Header'
import { getVerifiedIdentity } from '@/lib/dashboard/getRole'
import { canRoleAccessModule, isIntakeModuleKey } from '@nextrium/applications-core/modules'
import { formatBudgetSummary } from '@nextrium/applications-core/budget'
import { formatClosingDate, isOpportunityOpen } from '@nextrium/applications-core/opportunity'
import { loadModuleConfig, loadOpportunitiesByModule } from '@/lib/applications/store'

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
        .opp-new-btn { font-family: var(--font-mono); font-size: 9px; letter-spacing: 0.15em; text-transform: uppercase; padding: 10px 18px; background: var(--orange); color: var(--white); border: none; text-decoration: none; display: inline-flex; align-items: center; min-height: 38px; }
        .opp-new-btn:hover { background: var(--orange-f); }
        .opp-wrap { background: var(--navy); border: 1px solid rgba(255,255,255,0.06); overflow-x: auto; }
        .opp-table { width: 100%; border-collapse: collapse; }
        .opp-table th { font-family: var(--font-mono); font-size: 8px; letter-spacing: 0.18em; text-transform: uppercase; color: var(--grey-mid); padding: 10px 16px; text-align: left; border-bottom: 1px solid rgba(255,255,255,0.06); white-space: nowrap; }
        .opp-table td { padding: 14px 16px; font-size: 13px; color: var(--off-white); border-bottom: 1px solid rgba(255,255,255,0.04); vertical-align: middle; }
        .opp-table tr:last-child td { border-bottom: none; }
        .opp-table a.title { color: var(--white); text-decoration: none; font-weight: 600; }
        .opp-table a.title:hover { color: var(--orange); }
        .opp-badge { font-family: var(--font-mono); font-size: 7.5px; letter-spacing: 0.12em; text-transform: uppercase; padding: 3px 8px; display: inline-block; white-space: nowrap; border: 1px solid rgba(255,255,255,0.14); color: var(--grey-mid); }
        .opp-badge.open { color: var(--success); border-color: color-mix(in srgb, var(--success) 30%, transparent); background: color-mix(in srgb, var(--success) 8%, transparent); }
        .opp-badge.closed { color: var(--error); border-color: color-mix(in srgb, var(--error) 30%, transparent); }
        .opp-muted { color: var(--grey-mid); font-size: 12px; }
        .opp-empty { padding: 48px 24px; text-align: center; background: var(--navy); border: 1px solid rgba(255,255,255,0.06); color: var(--grey-mid); font-size: 13px; }
        .opp-note { padding: 12px 16px; margin-bottom: 16px; font-size: 12.5px; border: 1px solid color-mix(in srgb, var(--gold) 30%, transparent); background: color-mix(in srgb, var(--gold) 7%, transparent); color: var(--warning); }
        .opp-action-link { font-family: var(--font-mono); font-size: 8px; letter-spacing: 0.12em; text-transform: uppercase; color: var(--grey-mid); text-decoration: none; padding: 6px 10px; border: 1px solid rgba(255,255,255,0.1); display: inline-block; margin-right: 6px; }
        .opp-action-link:hover { color: var(--white); border-color: var(--orange); }
      `}</style>
      <Header
        title={`${moduleConfig.plural_label} opportunities`}
        description={moduleConfig.description}
        action={<Link href={`/opportunities/${type}/new`} className="opp-new-btn">+ New {moduleConfig.label}</Link>}
      />
      <div className="dash-content">
        {!tableReady && (
          <div className="opp-note">Run the additive Applications SQL script on the main database to enable creating and publishing {moduleConfig.plural_label.toLowerCase()} listings.</div>
        )}
        {!moduleConfig.is_enabled && (
          <div className="opp-note">This module is currently turned OFF in Settings → Application Modules. Public visitors cannot see these listings.</div>
        )}
        {rows.length === 0 ? (
          <div className="opp-empty">No {moduleConfig.plural_label.toLowerCase()} listings yet. Click “+ New {moduleConfig.label}” to publish one.</div>
        ) : (
          <div className="opp-wrap">
            <table className="opp-table">
              <thead>
                <tr><th>Title</th><th>Status</th><th>Budget</th><th>Closes</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {rows.map((opp) => {
                  const open = isOpportunityOpen(opp, now)
                  const budgetText = opp.budget_json?.mode && opp.budget_json.mode !== 'none'
                    ? formatBudgetSummary(opp.budget_json).text
                    : '-'
                  return (
                    <tr key={opp.id}>
                      <td>
                        <Link href={`/opportunities/${type}/${opp.slug}`} className="title">{opp.title}</Link>
                        <div className="opp-muted">{opp.summary}</div>
                      </td>
                      <td>
                        <span className={`opp-badge ${open ? 'open' : opp.is_published ? 'closed' : ''}`}>
                          {open ? 'Open' : opp.is_published ? 'Closed' : 'Draft'}
                        </span>
                      </td>
                      <td className="opp-muted">{budgetText}</td>
                      <td className="opp-muted">{formatClosingDate(opp.closes_at)}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <Link href={`/opportunities/${type}/${opp.slug}`} className="opp-action-link">Edit</Link>
                        <Link href={`/applications/${type}?opportunity=${opp.slug}`} className="opp-action-link">Inbox</Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )
}
