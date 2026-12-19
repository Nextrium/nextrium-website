import DashboardShell from '@/components/dashboard/DashboardShell'
import { getDashboardRole } from '@/lib/dashboard/getRole'
import { loadApplicationModules } from '@/lib/applications/store'
import { brand } from '@nextrium/brand'

export const metadata = {
  title: { default: 'Dashboard', template: `%s | ${brand.styledName} Dashboard` },
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [role, { modules }] = await Promise.all([
    getDashboardRole(),
    loadApplicationModules(),
  ])
  const appModules = modules.map((m) => ({
    key: m.key,
    pluralLabel: m.plural_label,
    isEnabled: m.is_enabled,
    allowedRoles: m.allowed_roles,
  }))
  return <DashboardShell role={role} appModules={appModules}>{children}</DashboardShell>
}