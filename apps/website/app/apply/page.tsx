import Navbar from '@/components/public/Navbar'
import Footer from '@/components/public/Footer'
import SectionTag from '@/components/shared/SectionTag'
import ApplyHubClient from '@/components/apply/ApplyHubClient'
import { brand } from '@nextrium/brand'
import { getLiveUsdRates } from '@nextrium/applications-core/liveRates'
import { createClient } from '@nextrium/supabase/server'
import { getOpenOpportunities } from '@/lib/applicationsStore'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'Apply',
  description: `Explore open events, contracts, programs, partnerships, and pilots across ${brand.styledName}.`,
}

export default async function ApplyHubPage() {
  const supabase = await createClient()
  const [{ modules, opportunities }, rates, jobsRes] = await Promise.all([
    getOpenOpportunities(),
    getLiveUsdRates(),
    supabase
      .from('roles')
      .select('id', { count: 'exact', head: true })
      .eq('is_active', true)
      .or(`closes_at.is.null,closes_at.gt.${new Date().toISOString()}`),
  ])

  return (
    <>
      <Navbar />
      <section style={{ background: 'var(--navy-deep)', paddingTop: 'calc(var(--nav-height) + 72px)', paddingBottom: 80, minHeight: '80vh' }}>
        <div className="container">
          <SectionTag label="Open opportunities" />
          <h1 style={{ fontFamily: 'var(--font-exo2)', fontWeight: 900, fontSize: 'clamp(40px, 6vw, 72px)', lineHeight: 0.98, letterSpacing: '-2px', color: 'var(--white)', marginBottom: 18 }}>
            Apply &amp; <em style={{ fontStyle: 'normal', color: 'var(--orange)' }}>participate.</em>
          </h1>
          <p style={{ fontSize: 16, color: 'var(--grey-mid)', maxWidth: 620, lineHeight: 1.7, marginBottom: 40 }}>
            One place to discover every open event, contract, ambassador program, partnership, and product pilot currently running.
          </p>
          <ApplyHubClient
            modules={modules}
            opportunities={opportunities}
            rates={rates}
            activeModule="all"
            openJobsCount={jobsRes.count ?? 0}
          />
        </div>
      </section>
      <Footer />
    </>
  )
}
