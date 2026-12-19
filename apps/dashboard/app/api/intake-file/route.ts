import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@nextrium/supabase/server'
import { getVerifiedIdentity } from '@/lib/dashboard/getRole'
import { canRoleAccessModule, isIntakeModuleKey } from '@nextrium/applications-core/modules'
import { loadModuleConfig } from '@/lib/applications/store'

/**
 * Signed download endpoint for verified non-Jobs intake attachments.
 * Storage layout: documents/intake/<moduleKey>/<filename>.
 */
export async function GET(request: NextRequest) {
  const me = await getVerifiedIdentity()
  if (!me || me.role === 'none' || me.role === 'archived') {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
  }

  const rawPath = new URL(request.url).searchParams.get('path') ?? ''
  if (!rawPath || !rawPath.startsWith('intake/') || rawPath.includes('..') || rawPath.includes('\\')) {
    return NextResponse.json({ error: 'Invalid path.' }, { status: 400 })
  }

  const segments = rawPath.split('/')
  const moduleKey = segments[1]
  if (segments.length !== 3 || !isIntakeModuleKey(moduleKey)) {
    return NextResponse.json({ error: 'Invalid path.' }, { status: 400 })
  }

  const moduleConfig = await loadModuleConfig(moduleKey)
  if (!canRoleAccessModule(me.role, moduleConfig)) {
    return NextResponse.json({ error: 'Forbidden.' }, { status: 403 })
  }

  const supabase = createServiceClient()
  const { data, error } = await supabase.storage.from('documents').createSignedUrl(rawPath, 120)
  if (error || !data?.signedUrl) {
    console.error('[intake-file] signed URL failed:', error?.message)
    return NextResponse.json({ error: 'Could not generate download link.' }, { status: 500 })
  }

  return NextResponse.redirect(data.signedUrl)
}
