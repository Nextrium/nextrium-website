/**
 * Safe, linear-time Markdown to HTML converter shared by dashboard editors,
 * live previews, and public pages. Escapes raw HTML first so pasted Markdown
 * can never inject scripts or disallowed markup.
 */

const SAFE_LINK_RE = /^(https?:\/\/|mailto:)/i
const STRUCTURED_HTML_RE = /<(?:h[1-6]|ul|ol|li|blockquote|table)\b/i

const HTML_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  '#39': "'",
  nbsp: ' ',
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function safeHref(raw: string): string | null {
  const trimmed = raw.trim()
  if (!SAFE_LINK_RE.test(trimmed)) return null
  try {
    const u = new URL(trimmed)
    if (u.protocol !== 'http:' && u.protocol !== 'https:' && u.protocol !== 'mailto:') return null
    return u.toString()
  } catch {
    return null
  }
}

function formatEmphasis(text: string): string {
  return text
    .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
    .replace(/~~([^~\n]+)~~/g, '<s>$1</s>')
    .replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,!?:;]|$)/g, '$1<em>$2</em>')
}

function linkifyBareUrls(text: string): string {
  return text.replace(/https?:\/\/[^\s<>")']+/g, (match) => {
    let url = match
    let trailing = ''
    while (/[.,!?;:]$/.test(url)) {
      trailing = url.slice(-1) + trailing
      url = url.slice(0, -1)
    }
    const checked = safeHref(url.replace(/&amp;/g, '&'))
    if (!checked) return match
    return `<a href="${escapeHtml(checked)}">${url}</a>${trailing}`
  })
}

function renderInlineSegment(escaped: string): string {
  let out = ''
  let i = 0
  while (i < escaped.length) {
    if (escaped[i] === '[') {
      const closeBracket = escaped.indexOf(']', i + 1)
      if (closeBracket > i + 1 && escaped[closeBracket + 1] === '(') {
        const closeParen = escaped.indexOf(')', closeBracket + 2)
        if (closeParen > closeBracket + 2) {
          const label = escaped.slice(i + 1, closeBracket)
          const rawUrl = escaped.slice(closeBracket + 2, closeParen).replace(/&amp;/g, '&')
          const href = safeHref(rawUrl)
          if (href) {
            out += `<a href="${escapeHtml(href)}">${formatEmphasis(label)}</a>`
          } else {
            out += formatEmphasis(label)
          }
          i = closeParen + 1
          continue
        }
      }
    }
    const nextBracket = escaped.indexOf('[', i + 1)
    const end = nextBracket === -1 ? escaped.length : nextBracket
    out += linkifyBareUrls(formatEmphasis(escaped.slice(i, end)))
    i = end
  }
  return out
}

/**
 * Protects inline `code` spans with placeholders before running bold/link parsing
 * so patterns like `**Homepage (`/`):**` stay bold with inline code inside.
 */
function renderInline(raw: string): string {
  const parts = raw.split('`')
  if (parts.length < 3) return renderInlineSegment(escapeHtml(raw))

  const tokens: string[] = []
  let assembled = ''
  for (let i = 0; i < parts.length; i++) {
    if (i % 2 === 1 && i < parts.length - 1) {
      const idx = tokens.length
      tokens.push(`<code>${escapeHtml(parts[i])}</code>`)
      assembled += `\uE000CODE${idx}\uE001`
    } else {
      assembled += escapeHtml(parts[i])
    }
  }
  const formatted = renderInlineSegment(assembled)
  return formatted.replace(/\uE000CODE(\d+)\uE001/g, (_, idx: string) => tokens[Number(idx)] ?? '')
}

/** Detects whether plain text contains recognizable Markdown structure. */
export function looksLikeMarkdown(raw: string): boolean {
  const text = raw.replace(/\r\n?/g, '\n').trim()
  if (!text) return false
  if (/^#{1,4}\s+\S/m.test(text)) return true
  if (/^```/m.test(text)) return true
  if (/^>\s+\S/m.test(text)) return true
  if (/^(?:[-*+]|\d+\.)\s+\S/m.test(text)) return true
  if (/\*\*[^*\n]{2,}\*\*/.test(text)) return true
  if (/\[[^\]\n]+\]\(https?:\/\/[^)\s]+\)/.test(text)) return true
  return false
}

/** Converts Markdown text into clean semantic HTML compatible with Tiptap and sanitizeBrief. */
export function markdownToHtml(raw: string): string {
  const lines = raw.replace(/\r\n?/g, '\n').split('\n')
  const blocks: string[] = []
  let i = 0

  const skipBlank = () => {
    while (i < lines.length && !lines[i].trim()) i++
  }

  while (i < lines.length) {
    const line = lines[i]
    const trimmed = line.trim()

    if (!trimmed) {
      i++
      continue
    }

    if (trimmed.startsWith('```')) {
      const codeLines: string[] = []
      i++
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i])
        i++
      }
      if (i < lines.length) i++
      blocks.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`)
      continue
    }

    if (/^(?:-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push('<hr>')
      i++
      continue
    }

    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed)
    if (headingMatch) {
      const level = headingMatch[1].length
      blocks.push(`<h${level}>${renderInline(headingMatch[2].trim())}</h${level}>`)
      i++
      continue
    }

    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = []
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''))
        i++
      }
      blocks.push(`<blockquote><p>${quoteLines.map(renderInline).join('<br>')}</p></blockquote>`)
      continue
    }

    if (/^\s*[-*+]\s+/.test(line)) {
      const items: string[] = []
      while (i < lines.length) {
        if (/^\s*[-*+]\s+/.test(lines[i])) {
          items.push(`<li>${renderInline(lines[i].replace(/^\s*[-*+]\s+/, '').trim())}</li>`)
          i++
        } else if (!lines[i].trim() && i + 1 < lines.length && /^\s*[-*+]\s+/.test(lines[i + 1])) {
          i++
        } else {
          break
        }
      }
      blocks.push(`<ul>${items.join('')}</ul>`)
      continue
    }

    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = []
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        const mainText = renderInline(lines[i].replace(/^\s*\d+\.\s+/, '').trim())
        i++
        const subItems: string[] = []
        while (i < lines.length) {
          const probe = i
          skipBlank()
          if (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
            subItems.push(`<li>${renderInline(lines[i].replace(/^\s*[-*+]\s+/, '').trim())}</li>`)
            i++
          } else {
            i = probe
            break
          }
        }
        items.push(subItems.length > 0 ? `<li>${mainText}<ul>${subItems.join('')}</ul></li>` : `<li>${mainText}</li>`)
        const probeNext = i
        skipBlank()
        if (!(i < lines.length && /^\s*\d+\.\s+/.test(lines[i]))) {
          i = probeNext
          break
        }
      }
      blocks.push(`<ol>${items.join('')}</ol>`)
      continue
    }

    const paraLines: string[] = []
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith('```') &&
      !/^#{1,4}\s+/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith('>') &&
      !/^\s*[-*+]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !/^(?:-{3,}|\*{3,}|_{3,})$/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim())
      i++
    }
    blocks.push(`<p>${paraLines.map(renderInline).join('<br>')}</p>`)
  }

  return blocks.join('\n')
}

/**
 * Extracts text lines from simple Tiptap paragraph/code wrappers without regex tag stripping,
 * preserving inline <code> spans as backticks so Markdown normalization keeps them intact.
 */
function unwrapSimpleMarkup(html: string): string {
  let out = ''
  let i = 0
  while (i < html.length) {
    if (html[i] === '<') {
      const close = html.indexOf('>', i + 1)
      if (close === -1) break
      const rawTag = html.slice(i + 1, close).trim().toLowerCase()
      const tagName = rawTag.split(/\s+/)[0]
      if (tagName === '/p' || tagName === '/div' || tagName === 'br' || tagName === 'br/') {
        out += '\n'
      } else if (tagName === 'code' || tagName === '/code') {
        out += '`'
      }
      i = close + 1
      continue
    }
    out += html[i]
    i++
  }
  return out.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, name: string) => HTML_ENTITIES[name] ?? '')
}

/**
 * Ensures briefs saved as raw Markdown or pasted into plain Tiptap <p>/<code> tags
 * render as semantic HTML while leaving already structured rich HTML untouched.
 */
export function normalizeBriefHtml(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ''
  if (STRUCTURED_HTML_RE.test(trimmed)) return trimmed
  const plain = trimmed.includes('<') ? unwrapSimpleMarkup(trimmed) : trimmed
  return looksLikeMarkdown(plain) ? markdownToHtml(plain) : trimmed
}
