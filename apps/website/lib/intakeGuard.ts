const EMAIL_RE = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/
const MAX_BUCKETS = 5000

interface Bucket {
  count: number
  resetAt: number
}

const buckets = new Map<string, Bucket>()

/** Validates basic email shape and blocks header-injection line breaks. */
export function isValidEmail(raw: unknown): boolean {
  if (typeof raw !== 'string') return false
  const value = raw.trim()
  if (!value || value.length > 254) return false
  if (/[\r\n]/.test(value)) return false
  return EMAIL_RE.test(value)
}

/** Coerces untrusted input to a trimmed string with null bytes removed. */
export function cleanText(raw: unknown): string {
  if (typeof raw !== 'string') return ''
  return raw.replace(/\0/g, '').trim()
}

/** Strips CR/LF so user input cannot inject headers into email subjects or names. */
export function singleLine(raw: string): string {
  return raw.replace(/[\r\n]+/g, ' ').trim()
}

/** Returns true when a URL uses http or https after trimming. */
export function isHttpUrl(raw: string): boolean {
  if (!raw) return false
  try {
    const parsed = new URL(raw)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

/** Extracts the caller IP from standard proxy headers for burst limiting. */
export function getClientIp(request: Request): string {
  const fwd = request.headers.get('x-forwarded-for')
  if (fwd) {
    const first = fwd.split(',')[0]?.trim()
    if (first) return first.slice(0, 64)
  }
  const real = request.headers.get('x-real-ip')?.trim()
  return real ? real.slice(0, 64) : 'unknown'
}

/**
 * In-memory burst limiter per server instance. Bounds map size so a flood of
 * random keys cannot exhaust memory.
 */
export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
  now = Date.now(),
): { ok: true } | { ok: false; retryAfterSec: number } {
  if (buckets.size >= MAX_BUCKETS) {
    for (const [k, b] of buckets) {
      if (b.resetAt <= now) buckets.delete(k)
    }
    if (buckets.size >= MAX_BUCKETS) {
      const oldest = buckets.keys().next().value
      if (oldest !== undefined) buckets.delete(oldest)
    }
  }

  const current = buckets.get(key)
  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    return { ok: true }
  }
  if (current.count >= maxRequests) {
    return { ok: false, retryAfterSec: Math.max(1, Math.ceil((current.resetAt - now) / 1000)) }
  }
  current.count += 1
  return { ok: true }
}

export function resetRateLimitsForTest(): void {
  buckets.clear()
}
