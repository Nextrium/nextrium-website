'use client'

import { normalizeBriefHtml } from '@nextrium/utils/markdown'

const ALLOWED_TAGS = new Set([
  'p', 'br', 'hr', 'h1', 'h2', 'h3', 'h4',
  'strong', 'b', 'em', 'i', 'u', 's', 'code', 'pre',
  'blockquote', 'ul', 'ol', 'li', 'a', 'span', 'mark',
  'img', 'table', 'thead', 'tbody', 'tr', 'th', 'td',
])

const DROP_SUBTREE_TAGS = new Set(['script', 'style', 'iframe', 'object', 'embed', 'svg', 'form', 'input', 'textarea'])

function safeUrl(raw: string | null, allowMailto: boolean): string | null {
  if (!raw) return null
  try {
    const u = new URL(raw.trim())
    if (u.protocol === 'http:' || u.protocol === 'https:') return u.toString()
    if (allowMailto && u.protocol === 'mailto:') return u.toString()
    return null
  } catch {
    return null
  }
}

function cloneSafeNode(node: Node, targetDoc: Document): Node | null {
  if (node.nodeType === Node.TEXT_NODE) {
    return targetDoc.createTextNode(node.textContent ?? '')
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return null

  const el = node as Element
  const tag = el.tagName.toLowerCase()
  if (DROP_SUBTREE_TAGS.has(tag)) return null

  if (!ALLOWED_TAGS.has(tag)) {
    const frag = targetDoc.createDocumentFragment()
    for (const child of Array.from(el.childNodes)) {
      const safeChild = cloneSafeNode(child, targetDoc)
      if (safeChild) frag.appendChild(safeChild)
    }
    return frag
  }

  const cleanEl = targetDoc.createElement(tag)
  if (tag === 'a') {
    const href = safeUrl(el.getAttribute('href'), true)
    if (href) {
      cleanEl.setAttribute('href', href)
      cleanEl.setAttribute('target', '_blank')
      cleanEl.setAttribute('rel', 'noopener noreferrer')
    }
  } else if (tag === 'img') {
    const src = safeUrl(el.getAttribute('src'), false)
    if (!src) return null
    cleanEl.setAttribute('src', src)
    const alt = el.getAttribute('alt') ?? ''
    cleanEl.setAttribute('alt', alt.slice(0, 200))
  } else if (tag === 'td' || tag === 'th') {
    const colspan = el.getAttribute('colspan')
    const rowspan = el.getAttribute('rowspan')
    if (colspan && /^\d+$/.test(colspan)) cleanEl.setAttribute('colspan', colspan)
    if (rowspan && /^\d+$/.test(rowspan)) cleanEl.setAttribute('rowspan', rowspan)
  }

  for (const child of Array.from(el.childNodes)) {
    const safeChild = cloneSafeNode(child, targetDoc)
    if (safeChild) cleanEl.appendChild(safeChild)
  }
  return cleanEl
}

/** Browser-side allowlist sanitizer for live dashboard previews; falls back to empty string during SSR. */
export function sanitizeClientHtml(raw: string): string {
  if (typeof window === 'undefined' || !raw.trim()) return ''
  const normalized = normalizeBriefHtml(raw)
  const parser = new DOMParser()
  const parsed = parser.parseFromString(normalized, 'text/html')
  const outDoc = document.implementation.createHTMLDocument('')
  const wrapper = outDoc.createElement('div')
  for (const child of Array.from(parsed.body.childNodes)) {
    const safeChild = cloneSafeNode(child, outDoc)
    if (safeChild) wrapper.appendChild(safeChild)
  }
  return wrapper.innerHTML
}
