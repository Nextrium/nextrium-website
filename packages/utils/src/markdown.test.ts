import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { looksLikeMarkdown, markdownToHtml, normalizeBriefHtml } from './markdown'

describe('markdown converter', () => {
  it('converts headings, bold, lists, nested bullets, links, and code blocks', () => {
    const md = [
      '## About Accordiax',
      '',
      'Built for **modern fintech** teams using `Figma`.',
      '',
      '1. **Brand Direction:**',
      '   - 2 visual concepts',
      '   - Final brand kit',
      '2. **References:**',
      '',
      '- **Mercury** (https://mercury.com): Calm restraint.',
      '- [Stripe](https://stripe.com): Clear technical storytelling.',
    ].join('\n')

    assert.equal(looksLikeMarkdown(md), true)
    const html = markdownToHtml(md)
    assert.ok(html.includes('<h2>About Accordiax</h2>'))
    assert.ok(html.includes('<strong>modern fintech</strong>'))
    assert.ok(html.includes('<code>Figma</code>'))
    assert.ok(html.includes('<ol><li><strong>Brand Direction:</strong><ul><li>2 visual concepts</li><li>Final brand kit</li></ul></li>'))
    assert.ok(html.includes('<a href="https://mercury.com/">https://mercury.com</a>'))
    assert.ok(html.includes('<a href="https://stripe.com/">Stripe</a>'))
  })

  it('escapes raw HTML and rejects unsafe link schemes in Markdown', () => {
    const hostile = 'Hello <script>alert(1)</script> [click](javascript:alert(1)) and [img](data:text/html,hi)'
    const html = markdownToHtml(hostile)
    assert.ok(!html.includes('<script>'))
    assert.ok(!html.includes('javascript:'))
    assert.ok(!html.includes('data:text/html'))
    assert.ok(html.includes('&lt;script&gt;'))
  })

  it('normalizes Markdown pasted inside plain <p> tags while preserving rich HTML', () => {
    const pastedInP = '<p>## Scope</p><p>- Item one</p><p>- **Item two**</p>'
    const normalized = normalizeBriefHtml(pastedInP)
    assert.ok(normalized.includes('<h2>Scope</h2>'))
    assert.ok(normalized.includes('<ul><li>Item one</li><li><strong>Item two</strong></li></ul>'))

    const alreadyRich = '<h2>Scope</h2><ul><li>Done</li></ul>'
    assert.equal(normalizeBriefHtml(alreadyRich), alreadyRich)
  })
})
