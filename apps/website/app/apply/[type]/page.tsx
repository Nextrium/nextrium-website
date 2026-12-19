import { notFound } from 'next/navigation'
import Navbar from '@/components/public/Navbar'
import Footer from '@/components/public/Footer'
import SectionTag from '@/components/shared/SectionTag'
import ApplyHubClient from '@/components/apply/ApplyHubClient'
import { isIntakeModuleKey } from '@nextrium/applications-core/modules'
import { getLiveUsdRates } from '@nextrium/applications-core/liveRates'
import { brand } from '@nextrium/brand'
import { createClient } from '@nextrium/supabase/server'
import { getOpenOpportunities, getPublicModule } from '@/lib/applicationsStore'
import { getApplyModuleHero } from '@/lib/applyCopy'

export const dynamic = 'force-dynamic'

interface Props {
  params: Promise<{ type: string }>
}

export async function generateMetadata({ params }: Props) {
  const { type } = await params
  if (!isIntakeModuleKey(type)) return { title: 'Opportunities' }
  const hero = getApplyModuleHero(type, brand.styledName)
  return { title: `${hero.eyebrow} Opportunities`, description: hero.description }
}

export default async function ApplyByTypePage({ params }: Props) {
  const { type } = await params
  if (!isIntakeModuleKey(type)) notFound()

  const active = await getPublicModule(type)
  if (!active) notFound()
  const hero = getApplyModuleHero(type, brand.styledName)

  const supabase = await createClient()
  const [{ modules, opportunities }, rates, jobsRes] = await Promise.all([
    getOpenOpportunities(type),
    getLiveUsdRates(),
    supabase
      .from('roles')
      .select('id', { count: 'exact', head: true })
      .eq('is_active', true)
      .or(`closes_at.is.null,closes_at.gt.${new Date().toISOString()}`),
  ])

  return (
    <>
      <style>{`
        .apply-hero { background: var(--navy-deep); padding-top: calc(var(--nav-height) + 80px); padding-bottom: 80px; position: relative; overflow: hidden; border-bottom: 1px solid rgba(255,255,255,0.05); }
        .apply-hero-glow { position: absolute; inset: 0; pointer-events: none; background: radial-gradient(ellipse 50% 60% at 90% 10%, color-mix(in srgb, var(--orange) 9%, transparent) 0%, transparent 55%), radial-gradient(ellipse 40% 50% at 5% 90%, color-mix(in srgb, var(--teal) 6%, transparent) 0%, transparent 50%); }
        .apply-hero-grid { position: absolute; inset: 0; pointer-events: none; opacity: 0.03; background-image: linear-gradient(rgba(255,255,255,1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,1) 1px, transparent 1px); background-size: 72px 72px; }
        .apply-hero-inner { position: relative; z-index: 1; display: grid; grid-template-columns: 1fr 1fr; gap: 80px; align-items: end; }
        .apply-headline { font-family: var(--font-exo2); font-weight: var(--type-hero-weight); font-size: var(--type-hero-size); line-height: var(--type-hero-leading); letter-spacing: var(--type-hero-tracking); color: var(--white); margin-bottom: 0; }
        .apply-headline em { font-style: normal; color: var(--orange); }
        .apply-hero-desc { font-family: var(--font-dm); font-weight: var(--type-sub-weight); font-size: var(--type-sub-size); color: var(--grey-mid); line-height: var(--type-sub-leading); padding-bottom: 8px; }
        .apply-section { background: var(--navy-deep); padding: 80px 0; min-height: 45vh; }
        @media (max-width: 900px) { .apply-hero-inner { grid-template-columns: 1fr; gap: 32px; } }
      `}</style>
      <Navbar />
      <section className="apply-hero">
        <div className="apply-hero-glow" />
        <div className="apply-hero-grid" />
        <div className="container">
          <div className="apply-hero-inner">
            <div>
              <SectionTag label={hero.eyebrow} />
              <h1 className="apply-headline">
                {hero.headlineLead}<br /><em>{hero.headlineAccent}</em>
              </h1>
            </div>
            <p className="apply-hero-desc">{hero.description}</p>
          </div>
        </div>
      </section>
      <section className="apply-section">
        <div className="container">
          <ApplyHubClient
            modules={modules}
            opportunities={opportunities}
            rates={rates}
            activeModule={type}
            openJobsCount={jobsRes.count ?? 0}
          />
        </div>
      </section>
      <Footer />
    </>
  )
}
