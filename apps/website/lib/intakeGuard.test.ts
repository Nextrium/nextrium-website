import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkRateLimit, cleanText, getClientIp, isHttpUrl, isValidEmail, resetRateLimitsForTest, singleLine } from './intakeGuard'

test('isValidEmail accepts standard emails and rejects malformed or header-injection strings', () => {
  assert.equal(isValidEmail('ada@example.com'), true)
  assert.equal(isValidEmail('  dev.user+tag@example.org  '), true)
  assert.equal(isValidEmail(''), false)
  assert.equal(isValidEmail('not-an-email'), false)
  assert.equal(isValidEmail('a@b'), false)
  assert.equal(isValidEmail('ada@example.com\r\nBcc:evil@example.com'), false)
  assert.equal(isValidEmail(`${'a'.repeat(250)}@example.com`), false)
  assert.equal(isValidEmail(123), false)
})

test('cleanText and singleLine sanitize control characters and newlines', () => {
  assert.equal(cleanText('  hello\0 world  '), 'hello world')
  assert.equal(cleanText(null), '')
  assert.equal(singleLine('Line 1\r\nLine 2\nLine 3'), 'Line 1 Line 2 Line 3')
})

test('isHttpUrl permits only http and https protocols', () => {
  assert.equal(isHttpUrl('https://example.org/test'), true)
  assert.equal(isHttpUrl('http://localhost:3000'), true)
  assert.equal(isHttpUrl('javascript:alert(1)'), false)
  assert.equal(isHttpUrl('data:text/html,<script>'), false)
  assert.equal(isHttpUrl('not a url'), false)
})

test('getClientIp reads first forwarded hop safely', () => {
  const req = new Request('https://example.org/api/contact', {
    headers: { 'x-forwarded-for': '203.0.113.10, 10.0.0.1' },
  })
  assert.equal(getClientIp(req), '203.0.113.10')
  assert.equal(getClientIp(new Request('https://example.org')), 'unknown')
})

test('checkRateLimit allows within window, blocks overflow, and resets after expiry', () => {
  resetRateLimitsForTest()
  assert.deepEqual(checkRateLimit('ip:1', 2, 1000, 100), { ok: true })
  assert.deepEqual(checkRateLimit('ip:1', 2, 1000, 200), { ok: true })
  const blocked = checkRateLimit('ip:1', 2, 1000, 300)
  assert.equal(blocked.ok, false)
  assert.deepEqual(checkRateLimit('ip:2', 2, 1000, 300), { ok: true })
  assert.deepEqual(checkRateLimit('ip:1', 2, 1000, 1200), { ok: true })
})
