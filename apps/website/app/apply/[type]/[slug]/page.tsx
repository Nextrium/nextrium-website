import Link from 'next/link'
import { notFound } from 'next/navigation'
import Navbar from '@/components/public/Navbar'
import Footer from '@/components/public/Footer'
import SectionTag from '@/components/shared/SectionTag'
import BudgetConverter from '@/components/apply/BudgetConverter'
import IntakeApplicationForm from '@/components/apply/IntakeApplicationForm'
import { isIntakeModuleKey } from '@nextrium/applications-core/modules'
import { getLiveUsdRates } from '@nextrium/applications-core/liveRates'
import { canAcceptOpportunitySubmission, formatClosingDate } from '@nextrium/applications-core/opportunity'
import { sanitizeBrief } from '@nextrium/contributions-core/sanitize'
import { normalizeBriefHtml } from '@nextrium/utils/markdown'
import { getPublicOpportunity } from '@/lib/applicationsStore'

export const dynamic = 'force-dynamic'

interface Props {
  params: Promise<{ type: string; slug: string }>
}

export async function generateMetadata({ params }: Props) {
  const { type, slug } = await params
  if (!isIntakeModuleKey(type)) return { title: 'Not found' }
  const loaded = await getPublicOpportunity(type, slug)
  if (!loaded) return { title: 'Listing not found' }
  return { title: loaded.opportunity.title, description: loaded.opportunity.summary }
}

export default async function OpportunityDetailPage({ params }: Props) {
  const { type, slug } = await params
  if (!isIntakeModuleKey(type)) notFound()

  const loaded = await getPublicOpportunity(type, slug)
  if (!loaded) notFound()
  const { moduleConfig, opportunity } = loaded
  const rates = await getLiveUsdRates()
  const open = canAcceptOpportunitySubmission(moduleConfig, opportunity).allowed
  const hasBudget = opportunity.budget_json?.mode && opportunity.budget_json.mode !== 'none'
  const hasSidebar = Boolean(hasBudget || opportunity.expected_outcomes.length > 0 || open)
  const hasCover = typeof opportunity.cover_image_url === 'string' && /^https?:\/\//i.test(opportunity.cover_image_url)

  return (
    <>
      <style>{`
        .od-hero { background: var(--navy-deep); padding-top: calc(var(--nav-height) + 80px); padding-bottom: 80px; position: relative; overflow: hidden; border-bottom: 1px solid rgba(255,255,255,0.05); }
        .od-hero-glow { position: absolute; inset: 0; pointer-events: none; background: radial-gradient(ellipse 50% 60% at 90% 10%, color-mix(in srgb, var(--orange) 9%, transparent) 0%, transparent 55%), radial-gradient(ellipse 40% 50% at 5% 90%, color-mix(in srgb, var(--teal) 6%, transparent) 0%, transparent 50%); }
        .od-hero-grid { position: absolute; inset: 0; pointer-events: none; opacity: 0.03; background-image: linear-gradient(rgba(255,255,255,1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,1) 1px, transparent 1px); background-size: 72px 72px; }
        .od-hero-content { position: relative; z-index: 1; }
        .od-back { display: inline-flex; align-items: center; gap: 8px; font-family: var(--font-mono); font-size: 9px; letter-spacing: 0.15em; text-transform: uppercase; color: var(--grey-mid); text-decoration: none; transition: color var(--transition-base); margin-bottom: 40px; }
        .od-back:hover { color: var(--orange); }
        .od-grid { display: grid; grid-template-columns: minmax(0, 1fr) 320px; gap: 48px; align-items: end; min-width: 0; }
        .od-badge { display: inline-block; font-family: var(--font-mono); font-size: 8px; letter-spacing: 0.15em; text-transform: uppercase; padding: 4px 10px; color: var(--orange); border: 1px solid color-mix(in srgb, var(--orange) 30%, transparent); margin-bottom: 20px; }
        .od-title { font-family: var(--font-exo2); font-weight: var(--type-detail-weight); font-size: var(--type-detail-size); line-height: var(--type-detail-leading); letter-spacing: var(--type-detail-tracking); color: var(--white); }
        .od-sum { font-family: var(--font-dm); font-weight: var(--type-sub-weight); font-size: var(--type-sub-size); color: var(--grey-mid); line-height: var(--type-sub-leading); margin-top: 20px; max-width: 68ch; }
        .od-meta { display: flex; flex-direction: column; width: 100%; padding-bottom: 8px; }
        .od-meta-row { display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; gap: 4px 16px; padding: 12px 0; border-bottom: 1px solid rgba(255,255,255,0.06); font-family: var(--font-dm); font-size: 14px; color: var(--off-white); }
        .od-meta-row:first-child { border-top: 1px solid rgba(255,255,255,0.06); }
        .od-meta-row span:first-child { font-family: var(--font-mono); font-size: 9px; letter-spacing: 0.15em; text-transform: uppercase; color: var(--grey-mid); flex-shrink: 0; }
        .od-meta-row span:last-child { text-align: right; margin-left: auto; }
        .od-cover { width: 100%; max-height: 520px; object-fit: cover; display: block; margin-top: 48px; background: var(--navy-mid); }
        .od-body { background: var(--off-white); padding: var(--section-py) 0; }
        .od-body-grid { display: grid; grid-template-columns: minmax(0, 1fr) 320px; gap: 48px; align-items: start; min-width: 0; }
        .od-body-grid.single { grid-template-columns: minmax(0, 860px); }
        .od-main { min-width: 0; }
        .od-desc-title { font-family: var(--font-exo2); font-weight: 800; font-size: clamp(24px, 3vw, 36px); color: var(--navy-deep); letter-spacing: -0.5px; line-height: 1.15; margin-bottom: 24px; }
        .od-brief { font-family: var(--font-dm); color: var(--grey-dark); font-size: 17px; line-height: 1.88; min-width: 0; overflow-wrap: anywhere; }
        .od-brief > *:first-child { margin-top: 0; }
        .od-brief h1, .od-brief h2, .od-brief h3, .od-brief h4 { font-family: var(--font-exo2); font-weight: 700; color: var(--navy-deep); line-height: 1.22; margin-top: 1.8em; margin-bottom: 0.65em; }
        .od-brief h1 { font-size: 30px; }
        .od-brief h2 { font-size: 24px; }
        .od-brief h3 { font-size: 19px; }
        .od-brief h4 { font-size: 16px; }
        .od-brief p { margin-bottom: 1.35em; }
        .od-brief strong { color: var(--navy-deep); font-weight: 600; }
        .od-brief ul { list-style: disc; padding-left: 24px; margin: 0 0 1.35em; }
        .od-brief ol { list-style: decimal; padding-left: 24px; margin: 0 0 1.35em; }
        .od-brief li { margin-bottom: 0.5em; }
        .od-brief li ul, .od-brief li ol { margin-top: 0.4em; margin-bottom: 0.25em; }
        .od-brief blockquote { border-left: 3px solid var(--orange); padding-left: 20px; color: var(--grey-mid); font-style: italic; margin: 1.6em 0; }
        .od-brief code { font-family: var(--font-mono); font-size: 13px; background: color-mix(in srgb, var(--navy-deep) 8%, transparent); padding: 2px 6px; border-radius: 2px; }
        .od-brief pre { background: var(--navy-deep); color: var(--off-white); padding: 20px 24px; overflow-x: auto; margin: 1.4em 0; font-family: var(--font-mono); font-size: 13px; line-height: 1.7; }
        .od-brief pre code { display: block; background: none; padding: 0; color: inherit; }
        .od-brief hr { border: none; border-top: 1px solid var(--grey-light); margin: 2.2em 0; }
        .od-brief a { color: var(--orange); text-decoration: underline; }
        .od-brief table { border-collapse: collapse; width: 100%; margin: 1.6em 0; display: block; overflow-x: auto; }
        .od-brief th, .od-brief td { border: 1px solid var(--grey-light); padding: 10px 14px; font-size: 14px; text-align: left; }
        .od-brief th { background: var(--navy-deep); color: var(--white); font-family: var(--font-mono); font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase; }
        .od-sidebar { position: sticky; top: calc(var(--nav-height) + 32px); display: flex; flex-direction: column; gap: 16px; min-width: 0; }
        .od-card { background: var(--white); border: 1px solid var(--grey-light); padding: 24px; display: flex; flex-direction: column; gap: 14px; }
        .od-card-title { font-family: var(--font-mono); font-size: 9px; letter-spacing: 0.18em; text-transform: uppercase; color: var(--grey-mid); padding-bottom: 12px; border-bottom: 1px solid var(--grey-light); }
        .od-list { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 10px; }
        .od-list li { display: flex; align-items: flex-start; gap: 10px; color: var(--grey-dark); font-family: var(--font-dm); font-size: 13.5px; line-height: 1.55; }
        .od-list li::before { content: ''; width: 4px; height: 4px; border-radius: 50%; background: var(--orange); margin-top: 8px; flex-shrink: 0; }
        .od-apply { background: var(--navy-deep); padding: var(--section-py) 0; }
        .od-apply-grid { display: grid; grid-template-columns: minmax(0, 1fr) 320px; gap: 48px; align-items: center; }
        .od-apply-title { font-family: var(--font-exo2); font-weight: 800; font-size: clamp(28px, 3.5vw, 44px); color: var(--white); letter-spacing: -1px; line-height: 1.05; margin-bottom: 16px; }
        .od-apply-title em { font-style: normal; color: var(--orange); }
        .od-apply-desc { font-family: var(--font-dm); font-size: 15px; color: var(--grey-mid); line-height: 1.75; max-width: 60ch; }
        @media (max-width: 900px) { .od-grid, .od-body-grid, .od-apply-grid { grid-template-columns: 1fr; gap: 40px; } .od-sidebar { position: static; } }
      `}</style>
      <Navbar />
      <section className="od-hero">
        <div className="od-hero-glow" />
        <div className="od-hero-grid" />
        <div className="container od-hero-content">
          <Link href={`/apply/${type}`} className="od-back">← Back to {moduleConfig.plural_label}</Link>
          <div className="od-grid">
            <div>
              <span className="od-badge">{moduleConfig.label}</span>
              <h1 className="od-title">{opportunity.title}</h1>
              <p className="od-sum">{opportunity.summary}</p>
            </div>
            <div className="od-meta">
              <div className="od-meta-row"><span>Status</span><span>{open ? 'Open' : 'Closed'}</span></div>
              <div className="od-meta-row"><span>Closes</span><span>{formatClosingDate(opportunity.closes_at)}</span></div>
              {opportunity.location && <div className="od-meta-row"><span>Location</span><span>{opportunity.location}</span></div>}
              {opportunity.timeline && <div className="od-meta-row"><span>Timeline</span><span>{opportunity.timeline}</span></div>}
              {opportunity.capacity && <div className="od-meta-row"><span>Slots</span><span>{opportunity.capacity}</span></div>}
            </div>
          </div>
          {hasCover && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={opportunity.cover_image_url!} alt={opportunity.title} width={1200} height={630} className="od-cover" />
          )}
        </div>
      </section>

      <section className="od-body">
        <div className="container">
          <div className={`od-body-grid${hasSidebar ? '' : ' single'}`}>
            <div className="od-main">
              <SectionTag label="Brief" />
              <h2 className="od-desc-title">Details &amp; scope.</h2>
              <div className="od-brief" dangerouslySetInnerHTML={{ __html: sanitizeBrief(normalizeBriefHtml(opportunity.description)) }} />
            </div>
            {hasSidebar && (
              <aside className="od-sidebar" aria-label="Opportunity summary">
                {hasBudget && (
                  <div className="od-card">
                    <div className="od-card-title">Budget / Compensation</div>
                    <BudgetConverter budget={opportunity.budget_json} rates={rates} surface="light" />
                  </div>
                )}
                {opportunity.expected_outcomes.length > 0 && (
                  <div className="od-card">
                    <div className="od-card-title">Expected outcomes</div>
                    <ul className="od-list">
                      {opportunity.expected_outcomes.map((item, idx) => <li key={idx}>{item}</li>)}
                    </ul>
                  </div>
                )}
                {open && (
                  <IntakeApplicationForm moduleConfig={moduleConfig} opportunity={opportunity} />
                )}
              </aside>
            )}
          </div>
        </div>
      </section>

      <section className="od-apply" id="apply-form">
        <div className="container">
          <div className="od-apply-grid">
            <div>
              <SectionTag label="Apply" />
              <h2 className="od-apply-title">
                {open ? <>Ready to <em>apply?</em></> : 'Applications closed.'}
              </h2>
              <p className="od-apply-desc">
                {open
                  ? 'Complete the short guided form when you are ready. Our team reviews every submission directly and sends a receipt to your inbox.'
                  : 'This opportunity is no longer accepting new applications. Browse other open opportunities below.'}
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              {open ? (
                <IntakeApplicationForm moduleConfig={moduleConfig} opportunity={opportunity} />
              ) : (
                <div style={{ padding: 32, background: 'var(--navy)', border: '1px solid rgba(255,255,255,0.06)', width: '100%' }}>
                  <Link href="/apply" style={{ color: 'var(--orange)', fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: '0.15em', textTransform: 'uppercase', textDecoration: 'none' }}>
                    View all open opportunities →
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
      <Footer />
    </>
  )
}
