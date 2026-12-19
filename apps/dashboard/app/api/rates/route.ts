import { NextResponse } from 'next/server'
import { getLiveUsdRates } from '@nextrium/applications-core/liveRates'
import { getVerifiedDashboardRole } from '@/lib/dashboard/getRole'

export const dynamic = 'force-dynamic'

export async function GET() {
  const role = await getVerifiedDashboardRole()
  if (role === 'none' || role === 'archived') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: { 'Cache-Control': 'no-store' } })
  }
  const payload = await getLiveUsdRates()
  return NextResponse.json(payload, {
    headers: { 'Cache-Control': 'private, max-age=60' },
  })
}
