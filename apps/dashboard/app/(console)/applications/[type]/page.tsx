import { notFound } from 'next/navigation'
import Header from '@/components/dashboard/Header'
import { getVerifiedIdentity } from '@/lib/dashboard/getRole'
import { canRoleAccessModule, isIntakeModuleKey } from '@nextrium/applications-core/modules'
import { getLiveUsdRates } from '@nextrium/applications-core/liveRates'
import {
  loadIntakeEmailHistory,
  loadIntakeSubmissions,
  loadModuleConfig,
  loadOpportunitiesByModule,
} from '@/lib/applications/store'
import IntakeInboxClient from './IntakeInboxClient'

export const dynamic = 'force-dynamic'

interface Props {
  params: Promise<{ type: string }>
  searchParams: Promise<{ opportunity?: string }>
}

export async function generateMetadata({ params }: Props) {
  const { type } = await params
  return { title: `${type.charAt(0).toUpperCase()}${type.slice(1)} applications` }
}

export default async function IntakeApplicationsPage({ params, searchParams }: Props) {
  const { type } = await params
  if (!isIntakeModuleKey(type)) notFound()

  const me = await getVerifiedIdentity()
  const moduleConfig = await loadModuleConfig(type)
  if (!me || !canRoleAccessModule(me.role, moduleConfig)) notFound()

  const [{ rows, tableReady }, { rows: opportunities }, ratesPayload] = await Promise.all([
    loadIntakeSubmissions(type),
    loadOpportunitiesByModule(type),
    getLiveUsdRates(),
  ])
  const emailHistory = await loadIntakeEmailHistory(rows.map((r) => r.applicant_email))
  const { opportunity } = await searchParams
  const canDelete = me.role === 'admin' || me.role === 'moderator'

  return (
    <>
      <Header
        title={`${moduleConfig.plural_label} applications`}
        description={moduleConfig.description}
      />
      <div className="dash-content">
        <IntakeInboxClient
          moduleConfig={moduleConfig}
          initialRows={rows}
          initialEmailHistory={emailHistory}
          opportunities={opportunities.map((o) => ({ slug: o.slug, title: o.title, customQuestions: o.custom_questions ?? [] }))}
          initialOpportunity={opportunity ?? ''}
          rates={ratesPayload.rates}
          tableReady={tableReady}
          canDelete={canDelete}
        />
      </div>
    </>
  )
}
