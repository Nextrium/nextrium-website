/**
 * Safe, linear-time Markdown to HTML converter shared by dashboard editors,
 * live previews, and public pages. Escapes raw HTML first so pasted Markdown
 * can never inject scripts or disallowed markup.
 */

const SAFE_LINK_RE = /^(https?:\/\/|mailto:)/i
const UNSAFE_HTML_TAG_RE = /<(?:h[1-6]|ul|ol|li|strong|b|em|i|blockquote|pre|code|table|hr|a)\b/i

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

function renderInlineSegment(escaped: string): string {
  // Process markdown links [text](url) without catastrophic backtracking.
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

function renderInline(raw: string): string {
  const parts = raw.split('`')
  if (parts.length < 3) return renderInlineSegment(escapeHtml(raw))
  let out = ''
  for (let i = 0; i < parts.length; i++) {
    if (i % 2 === 1 && i < parts.length - 1) {
      out += `<code>${escapeHtml(parts[i])}</code>`
    } else {
      out += renderInlineSegment(escapeHtml(parts[i]))
    }
  }
  return out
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
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        items.push(`<li>${renderInline(lines[i].replace(/^\s*[-*+]\s+/, '').trim())}</li>`)
        i++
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
        while (i < lines.length && /^\s{2,}[-*+]\s+/.test(lines[i])) {
          subItems.push(`<li>${renderInline(lines[i].replace(/^\s*[-*+]\s+/, '').trim())}</li>`)
          i++
        }
        items.push(subItems.length > 0 ? `<li>${mainText}<ul>${subItems.join('')}</ul></li>` : `<li>${mainText}</li>`)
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

const HTML_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  '#39': "'",
  nbsp: ' ',
}

/** Extracts plain text lines from simple <p>/<br> wrappers without regex tag stripping. */
function unwrapSimpleParagraphs(html: string): string {
  let out = ''
  let i = 0
  while (i < html.length) {
    if (html[i] === '<') {
      const close = html.indexOf('>', i + 1)
      if (close === -1) break
      const tag = html.slice(i + 1, close).trim().toLowerCase()
      if (tag === '/p' || tag === 'br' || tag === 'br/' || tag === 'br /') {
        out += '\n'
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
 * Ensures briefs saved as raw Markdown or plain-pasted Markdown inside <p> tags
 * render as clean semantic HTML while leaving already formatted HTML untouched.
 */
export function normalizeBriefHtml(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ''
  if (UNSAFE_HTML_TAG_RE.test(trimmed)) return trimmed
  const plain = trimmed.includes('<') ? unwrapSimpleParagraphs(trimmed) : trimmed
  return looksLikeMarkdown(plain) ? markdownToHtml(plain) : trimmed
}
