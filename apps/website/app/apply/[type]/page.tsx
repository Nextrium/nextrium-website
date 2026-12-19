import { notFound } from 'next/navigation'
import Navbar from '@/components/public/Navbar'
import Footer from '@/components/public/Footer'
import SectionTag from '@/components/shared/SectionTag'
import ApplyHubClient from '@/components/apply/ApplyHubClient'
import { isIntakeModuleKey } from '@nextrium/applications-core/modules'
import { getLiveUsdRates } from '@nextrium/applications-core/liveRates'
import { getOpenOpportunities, getPublicModule } from '@/lib/applicationsStore'

export const dynamic = 'force-dynamic'

interface Props {
  params: Promise<{ type: string }>
}

export async function generateMetadata({ params }: Props) {
  const { type } = await params
  return { title: `${type.charAt(0).toUpperCase()}${type.slice(1)} applications` }
}

export default async function ApplyByTypePage({ params }: Props) {
  const { type } = await params
  if (!isIntakeModuleKey(type)) notFound()

  const active = await getPublicModule(type)
  if (!active) notFound()

  const [{ modules, opportunities }, rates] = await Promise.all([
    getOpenOpportunities(type),
    getLiveUsdRates(),
  ])

  return (
    <>
      <Navbar />
      <section style={{ background: 'var(--navy-deep)', paddingTop: 'calc(var(--nav-height) + 72px)', paddingBottom: 80, minHeight: '80vh' }}>
        <div className="container">
          <SectionTag label={active.plural_label} />
          <h1 style={{ fontFamily: 'var(--font-exo2)', fontWeight: 900, fontSize: 'clamp(36px, 5vw, 64px)', lineHeight: 1, letterSpacing: '-2px', color: 'var(--white)', marginBottom: 16 }}>
            {active.plural_label}.
          </h1>
          <p style={{ fontSize: 16, color: 'var(--grey-mid)', maxWidth: 620, lineHeight: 1.7, marginBottom: 40 }}>
            {active.description}
          </p>
          <ApplyHubClient
            modules={modules}
            opportunities={opportunities}
            rates={rates}
            activeModule={type}
          />
        </div>
      </section>
      <Footer />
    </>
  )
}
