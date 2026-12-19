import Link from 'next/link'
import { notFound } from 'next/navigation'
import Navbar from '@/components/public/Navbar'
import Footer from '@/components/public/Footer'
import SectionTag from '@/components/shared/SectionTag'
import BudgetConverter from '@/components/apply/BudgetConverter'
import IntakeApplicationForm from '@/components/apply/IntakeApplicationForm'
import { isIntakeModuleKey } from '@nextrium/applications-core/modules'
import { getLiveUsdRates } from '@nextrium/applications-core/liveRates'
import { formatClosingDate, isOpportunityOpen } from '@nextrium/applications-core/opportunity'
import { sanitizeBrief } from '@nextrium/contributions-core/sanitize'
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
  const open = moduleConfig.accepting_submissions && isOpportunityOpen(opportunity)
  const hasBudget = opportunity.budget_json?.mode && opportunity.budget_json.mode !== 'none'

  return (
    <>
      <style>{`
        .od-hero { background: var(--navy-deep); padding: calc(var(--nav-height) + 64px) 0 64px; border-bottom: 1px solid rgba(255,255,255,0.06); }
        .od-back { display: inline-flex; gap: 8px; font-family: var(--font-mono); font-size: 9px; letter-spacing: 0.15em; text-transform: uppercase; color: var(--grey-mid); text-decoration: none; margin-bottom: 28px; }
        .od-back:hover { color: var(--orange); }
        .od-grid { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr); gap: 56px; align-items: end; }
        .od-title { font-family: var(--font-exo2); font-weight: 900; font-size: clamp(32px, 5vw, 58px); line-height: 1.02; letter-spacing: -1.8px; color: var(--white); margin: 12px 0; }
        .od-sum { font-size: 16px; color: var(--grey-mid); line-height: 1.7; }
        .od-meta { border-top: 1px solid rgba(255,255,255,0.08); }
        .od-meta-row { display: flex; justify-content: space-between; gap: 16px; padding: 12px 0; border-bottom: 1px solid rgba(255,255,255,0.08); font-size: 14px; color: var(--off-white); }
        .od-meta-row span:first-child { font-family: var(--font-mono); font-size: 9px; letter-spacing: 0.15em; text-transform: uppercase; color: var(--grey-mid); }
        .od-cover { width: 100%; max-height: 460px; object-fit: cover; display: block; margin-top: 36px; background: var(--navy-mid); }
        .od-body { background: var(--off-white); padding: 64px 0; }
        .od-body-grid { display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr); gap: 56px; align-items: start; }
        .od-brief { color: var(--navy-deep); font-size: 15.5px; line-height: 1.8; overflow-wrap: anywhere; }
        .od-brief a { color: var(--orange); }
        .od-card { background: var(--white); border: 1px solid var(--grey-light); padding: 24px; display: flex; flex-direction: column; gap: 14px; }
        .od-list { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 10px; }
        .od-list li { display: flex; gap: 10px; color: var(--navy-deep); font-size: 14.5px; line-height: 1.6; }
        .od-list li::before { content: ''; width: 5px; height: 5px; border-radius: 50%; background: var(--orange); margin-top: 9px; flex-shrink: 0; }
        .od-apply { background: var(--navy-deep); padding: 72px 0; }
        .od-apply-grid { display: grid; grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr); gap: 56px; align-items: start; }
        @media (max-width: 900px) { .od-grid, .od-body-grid, .od-apply-grid { grid-template-columns: 1fr; gap: 32px; } }
      `}</style>
      <Navbar />
      <section className="od-hero">
        <div className="container">
          <Link href={`/apply/${type}`} className="od-back">← Back to {moduleConfig.plural_label}</Link>
          <div className="od-grid">
            <div>
              <SectionTag label={moduleConfig.label} />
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
          {typeof opportunity.cover_image_url === 'string' && /^https?:\/\//i.test(opportunity.cover_image_url) && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={opportunity.cover_image_url} alt={opportunity.title} width={1200} height={630} className="od-cover" />
          )}
        </div>
      </section>

      <section className="od-body">
        <div className="container">
          <div className="od-body-grid">
            <div>
              <SectionTag label="Brief" />
              <div className="od-brief" dangerouslySetInnerHTML={{ __html: sanitizeBrief(opportunity.description) }} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              {hasBudget && (
                <div className="od-card">
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'var(--grey-dark)' }}>
                    Budget / Compensation
                  </div>
                  <BudgetConverter budget={opportunity.budget_json} rates={rates} surface="light" />
                </div>
              )}
              {opportunity.expected_outcomes.length > 0 && (
                <div className="od-card">
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'var(--grey-dark)' }}>
                    Expected outcomes
                  </div>
                  <ul className="od-list">
                    {opportunity.expected_outcomes.map((item, idx) => <li key={idx}>{item}</li>)}
                  </ul>
                </div>
              )}
            </div>
          </div>
          {typeof opportunity.cover_image_url === 'string' && /^https?:\/\//i.test(opportunity.cover_image_url) && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={opportunity.cover_image_url} alt={opportunity.title} width={1200} height={630} className="od-cover" />
          )}
        </div>
      </section>

      <section className="od-apply" id="apply-form">
        <div className="container">
          <div className="od-apply-grid">
            <div>
              <SectionTag label="Apply" />
              <h2 style={{ fontFamily: 'var(--font-exo2)', fontWeight: 800, fontSize: 'clamp(28px, 3.5vw, 42px)', color: 'var(--white)', letterSpacing: '-1px', marginBottom: 14 }}>
                {open ? 'Submit your application.' : 'Applications closed.'}
              </h2>
              <p style={{ fontSize: 15, color: 'var(--grey-mid)', lineHeight: 1.7 }}>
                {open
                  ? 'Fill in the form below. Our team reviews every submission directly and follows up by email.'
                  : 'This opportunity is no longer accepting new applications. Browse other open opportunities below.'}
              </p>
            </div>
            {open ? (
              <IntakeApplicationForm moduleConfig={moduleConfig} opportunity={opportunity} />
            ) : (
              <div style={{ padding: 28, background: 'var(--navy)', border: '1px solid rgba(255,255,255,0.08)' }}>
                <Link href="/apply" style={{ color: 'var(--orange)', fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: '0.14em', textTransform: 'uppercase', textDecoration: 'none' }}>
                  View all open opportunities →
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>
      <Footer />
    </>
  )
}
