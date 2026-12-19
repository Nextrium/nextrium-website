import { notFound } from 'next/navigation'
import { createServiceClient } from '@nextrium/supabase/server'
import { getVerifiedIdentity } from '@/lib/dashboard/getRole'
import { canRoleAccessModule, isIntakeModuleKey } from '@nextrium/applications-core/modules'
import { loadModuleConfig, loadOpportunity } from '@/lib/applications/store'
import OpportunityEditor from './OpportunityEditor'

export const dynamic = 'force-dynamic'

interface Props {
  params: Promise<{ type: string; slug: string }>
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params
  return { title: slug === 'new' ? 'New listing' : `Edit: ${slug}` }
}

export default async function OpportunityEditorPage({ params }: Props) {
  const { type, slug } = await params
  if (!isIntakeModuleKey(type)) notFound()

  const me = await getVerifiedIdentity()
  const moduleConfig = await loadModuleConfig(type)
  if (!me || !canRoleAccessModule(me.role, moduleConfig)) notFound()

  const opportunity = slug === 'new' ? null : await loadOpportunity(type, slug)
  if (slug !== 'new' && !opportunity) notFound()

  const supabase = createServiceClient()
  const [eventsRes, productsRes] = await Promise.all([
    type === 'events' ? supabase.from('events').select('slug, title').order('start_date', { ascending: false }).limit(50) : null,
    type === 'pilots' ? supabase.from('products').select('slug, name').order('sort_order', { ascending: true }).limit(50) : null,
  ])

  const linkOptions = type === 'events'
    ? ((eventsRes?.data ?? []) as { slug: string; title: string }[]).map((e) => ({ slug: e.slug, label: e.title }))
    : type === 'pilots'
      ? ((productsRes?.data ?? []) as { slug: string; name: string }[]).map((p) => ({ slug: p.slug, label: p.name }))
      : []

  return (
    <OpportunityEditor
      moduleConfig={moduleConfig}
      opportunity={opportunity}
      linkOptions={linkOptions}
    />
  )
}
