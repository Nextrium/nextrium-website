import { notFound } from 'next/navigation'
import Header from '@/components/dashboard/Header'
import { getVerifiedDashboardRole } from '@/lib/dashboard/getRole'
import { loadApplicationModules } from '@/lib/applications/store'
import ModulesClient from './ModulesClient'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Application Modules' }

export default async function ApplicationModulesPage() {
  if ((await getVerifiedDashboardRole()) !== 'admin') notFound()
  const { modules, tableReady } = await loadApplicationModules()

  return (
    <>
      <Header
        title="Application Modules"
        description="Turn each application type on or off and control public submissions"
      />
      <div className="dash-content">
        <ModulesClient initialModules={modules} tableReady={tableReady} />
      </div>
    </>
  )
}
