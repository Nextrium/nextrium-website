import { CURRENCY_META, SUPPORTED_CURRENCIES, isValidRatesMap, type CurrencyCode, type RatesPayload, type UsdRatesMap } from './budget'

const CACHE_TTL_MS = 5 * 60_000
const STALE_FALLBACK_MS = 60 * 60_000
const FETCH_TIMEOUT_MS = 4000

const COINGECKO_IDS = SUPPORTED_CURRENCIES
  .map((c) => CURRENCY_META[c].coingeckoId)
  .filter((id): id is string => !!id)
  .join(',')

// Hardcoded HTTPS endpoints only so user input can never influence outbound requests.
const COINGECKO_URL = `https://api.coingecko.com/api/v3/simple/price?ids=${COINGECKO_IDS}&vs_currencies=usd`
const FIAT_ER_URL = 'https://open.er-api.com/v6/latest/USD'
const COINBASE_RATES_URL = 'https://api.coinbase.com/v2/exchange-rates?currency=USD'

interface CachedRates {
  payload: RatesPayload
  fetchedAtMs: number
}

let cached: CachedRates | null = null

export interface RatesFetchDeps {
  fetchImpl?: typeof fetch
  nowMs?: () => number
}

async function fetchJsonWithTimeout(fetchImpl: typeof fetch, url: string): Promise<any> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)
  try {
    const res = await fetchImpl(url, { signal: controller.signal, cache: 'no-store' })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.json()
  } finally {
    clearTimeout(timer)
  }
}

export function parseCoinGeckoUsd(body: any): UsdRatesMap {
  const out: UsdRatesMap = {}
  if (!body || typeof body !== 'object') return out
  for (const code of SUPPORTED_CURRENCIES) {
    const id = CURRENCY_META[code].coingeckoId
    if (!id) continue
    const val = Number(body?.[id]?.usd)
    if (Number.isFinite(val) && val > 0) out[code] = val
  }
  return out
}

export function parseFiatNgnUsd(body: any): number | null {
  const ngnPerUsd = Number(body?.rates?.NGN)
  if (!Number.isFinite(ngnPerUsd) || ngnPerUsd <= 0) return null
  return 1 / ngnPerUsd
}

export function parseCoinbaseUsd(body: any): UsdRatesMap {
  const out: UsdRatesMap = {}
  const map = body?.data?.rates
  if (!map || typeof map !== 'object') return out
  for (const code of SUPPORTED_CURRENCIES) {
    if (code === 'USD') {
      out.USD = 1
      continue
    }
    const perUsd = Number(map[code])
    if (Number.isFinite(perUsd) && perUsd > 0) {
      out[code] = 1 / perUsd
    }
  }
  return out
}

/**
 * Returns USD-normalized exchange rates cached for 5 minutes.
 * Tries CoinGecko + open.er-api first, then falls back to Coinbase's single
 * exchange-rates feed, then a recent stale cache, then graceful USD-only mode.
 */
export async function getLiveUsdRates(deps: RatesFetchDeps = {}): Promise<RatesPayload> {
  const fetchImpl = deps.fetchImpl ?? fetch
  const nowMs = deps.nowMs?.() ?? Date.now()

  if (cached && nowMs - cached.fetchedAtMs < CACHE_TTL_MS) {
    return cached.payload
  }

  const rates: UsdRatesMap = { USD: 1 }
  let source = 'coingecko+er-api'

  const [cgRes, fiatRes] = await Promise.allSettled([
    fetchJsonWithTimeout(fetchImpl, COINGECKO_URL),
    fetchJsonWithTimeout(fetchImpl, FIAT_ER_URL),
  ])

  if (cgRes.status === 'fulfilled') Object.assign(rates, parseCoinGeckoUsd(cgRes.value))
  if (fiatRes.status === 'fulfilled') {
    const ngn = parseFiatNgnUsd(fiatRes.value)
    if (ngn !== null) rates.NGN = ngn
  }

  const missingAny = SUPPORTED_CURRENCIES.some((c) => !rates[c])
  if (missingAny) {
    try {
      const cb = await fetchJsonWithTimeout(fetchImpl, COINBASE_RATES_URL)
      const fallback = parseCoinbaseUsd(cb)
      for (const code of SUPPORTED_CURRENCIES) {
        if (!rates[code] && fallback[code]) rates[code] = fallback[code]
      }
      source = Object.keys(rates).length > 1 ? 'coinbase-fallback' : source
    } catch {
      // Keep whatever valid rates already arrived from primary feeds.
    }
  }

  const hasConversions = Object.keys(rates).length > 1 && isValidRatesMap(rates)
  if (hasConversions) {
    const payload: RatesPayload = {
      base: 'USD',
      rates,
      updatedAt: new Date(nowMs).toISOString(),
      source,
    }
    cached = { payload, fetchedAtMs: nowMs }
    return payload
  }

  if (cached && nowMs - cached.fetchedAtMs < STALE_FALLBACK_MS) {
    return { ...cached.payload, source: 'cache-stale' }
  }

  return {
    base: 'USD',
    rates: { USD: 1 },
    updatedAt: new Date(nowMs).toISOString(),
    source: 'unavailable',
    unavailable: true,
  }
}

export function clearRatesCacheForTest(): void {
  cached = null
}
