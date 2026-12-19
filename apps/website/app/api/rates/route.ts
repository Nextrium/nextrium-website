import { NextResponse } from 'next/server'
import { getLiveUsdRates } from '@nextrium/applications-core/liveRates'

export const dynamic = 'force-dynamic'

export async function GET() {
  const payload = await getLiveUsdRates()
  return NextResponse.json(payload, {
    headers: {
      'Cache-Control': payload.unavailable
        ? 'public, s-maxage=30, stale-while-revalidate=60'
        : 'public, s-maxage=300, stale-while-revalidate=600',
    },
  })
}
