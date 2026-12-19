import { test } from 'node:test'
import assert from 'node:assert/strict'
import { clearRatesCacheForTest, getLiveUsdRates, parseCoinbaseUsd, parseCoinGeckoUsd, parseFiatNgnUsd } from './liveRates'

test('rate parsers extract positive USD-normalized rates and ignore malformed data', () => {
  const cg = parseCoinGeckoUsd({
    cardano: { usd: 0.75 },
    bitcoin: { usd: -1 },
    tether: { usd: 1 },
  })
  assert.equal(cg.ADA, 0.75)
  assert.equal(cg.USDT, 1)
  assert.equal(cg.BTC, undefined)

  assert.equal(parseFiatNgnUsd({ rates: { NGN: 1600 } }), 1 / 1600)
  assert.equal(parseFiatNgnUsd({ rates: { NGN: 0 } }), null)

  const cb = parseCoinbaseUsd({ data: { rates: { NGN: '1500', ADA: '2', ETH: 'bad' } } })
  assert.equal(cb.USD, 1)
  assert.equal(cb.NGN, 1 / 1500)
  assert.equal(cb.ADA, 0.5)
  assert.equal(cb.ETH, undefined)
})

test('getLiveUsdRates caches valid responses, uses Coinbase fallback, and degrades cleanly offline', async () => {
  clearRatesCacheForTest()
  let calls = 0
  const fakeFetch: typeof fetch = async (input) => {
    calls++
    const url = String(input)
    if (url.includes('coingecko')) return new Response(JSON.stringify({ cardano: { usd: 0.5 }, tether: { usd: 1 } }), { status: 200 })
    if (url.includes('er-api')) return new Response(JSON.stringify({ rates: { NGN: 1600 } }), { status: 200 })
    return new Response(JSON.stringify({ data: { rates: { USDC: '1', BTC: '0.00001', ETH: '0.0003', SOL: '0.005' } } }), { status: 200 })
  }

  const first = await getLiveUsdRates({ fetchImpl: fakeFetch, nowMs: () => 1000 })
  assert.equal(first.rates.ADA, 0.5)
  assert.equal(first.rates.NGN, 1 / 1600)
  assert.ok(Math.abs((first.rates.BTC ?? 0) - 100000) < 0.01)
  assert.equal(first.unavailable, undefined)

  const before = calls
  await getLiveUsdRates({ fetchImpl: fakeFetch, nowMs: () => 2000 })
  assert.equal(calls, before, 'must hit 5-minute cache')

  clearRatesCacheForTest()
  const downFetch: typeof fetch = async () => { throw new Error('network down') }
  const offline = await getLiveUsdRates({ fetchImpl: downFetch, nowMs: () => 999999 })
  assert.equal(offline.unavailable, true)
  assert.deepEqual(offline.rates, { USD: 1 })
})
