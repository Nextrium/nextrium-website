import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { looksLikeMarkdown, markdownToHtml, normalizeBriefHtml } from './markdown'

describe('markdown converter', () => {
  it('converts headings, bold with inline code, continuous numbered lists with sub-bullets, and links', () => {
    const md = [
      '## About Accordiax',
      '',
      'Built for **modern fintech** teams using `Figma`.',
      '',
      '1. **Brand Direction for Accordiax:**',
      '',
      '- 2 initial visual direction concepts',
      '- Finalized compact brand guide',
      '',
      '2. **Homepage / Marketing Landing Page (`/`):**',
      '',
      '- Hero section with clear CTA',
      '',
      '## References',
      '',
      '- **Mercury** (https://mercury.com): Calm restraint.',
      '- [Stripe](https://stripe.com): Clear technical storytelling.',
    ].join('\n')

    assert.equal(looksLikeMarkdown(md), true)
    const html = markdownToHtml(md)
    assert.ok(html.includes('<h2>About Accordiax</h2>'))
    assert.ok(html.includes('<strong>modern fintech</strong>'))
    assert.ok(html.includes('<code>Figma</code>'))
    assert.ok(html.includes('<strong>Homepage / Marketing Landing Page (<code>/</code>):</strong>'))
    assert.equal((html.match(/<ol>/g) ?? []).length, 1)
    assert.ok(html.includes('<a href="https://mercury.com/">https://mercury.com</a>'))
    assert.ok(html.includes('<a href="https://stripe.com/">Stripe</a>'))
  })

  it('escapes raw HTML and strips unsafe link schemes in Markdown', () => {
    const hostile = 'Hello <script>alert(1)</script> [click](javascript:alert(1)) and [img](data:text/html,hi)'
    const html = markdownToHtml(hostile)
    assert.ok(!html.includes('<script>'))
    assert.ok(!html.includes('javascript:'))
    assert.ok(!html.includes('data:text/html'))
    assert.ok(html.includes('&lt;script&gt;'))
  })

  it('normalizes Markdown pasted inside Tiptap <p> and inline <code> wrappers while preserving rich HTML', () => {
    const tiptapWrapped = [
      '<p>## About Accordiax</p>',
      '<p>1. **Brand Direction:**</p>',
      '<p>- 2 concepts</p>',
      '<p>2. **Homepage (<code>/</code>):**</p>',
      '<p>- Hero section</p>',
    ].join('')
    const normalized = normalizeBriefHtml(tiptapWrapped)
    assert.ok(normalized.includes('<h2>About Accordiax</h2>'))
    assert.ok(normalized.includes('<strong>Homepage (<code>/</code>):</strong>'))
    assert.equal((normalized.match(/<ol>/g) ?? []).length, 1)

    const alreadyRich = '<h2>Scope</h2><ul><li>Done</li></ul>'
    assert.equal(normalizeBriefHtml(alreadyRich), alreadyRich)
  })
})
