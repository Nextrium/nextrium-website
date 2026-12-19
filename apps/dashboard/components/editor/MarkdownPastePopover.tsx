'use client'

import { useState } from 'react'
import { markdownToHtml } from '@nextrium/utils/markdown'

interface Props {
  onInsertHtml: (html: string) => void
  onClose: () => void
}

export default function MarkdownPastePopover({ onInsertHtml, onClose }: Props) {
  const [raw, setRaw] = useState('')

  function handleInsert() {
    if (!raw.trim()) return
    onInsertHtml(markdownToHtml(raw))
    setRaw('')
    onClose()
  }

  return (
    <div
      className="tbar-popover"
      style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8, padding: 12 }}
    >
      <label
        htmlFor="rte-md-input"
        style={{
          fontFamily: 'var(--font-mono)',
          fontSize: 10,
          letterSpacing: '0.14em',
          textTransform: 'uppercase',
          color: 'var(--grey-mid)',
        }}
      >
        Paste Markdown (.md) to insert formatted content
      </label>
      <textarea
        id="rte-md-input"
        className="tbar-popover-input"
        style={{ minHeight: 130, resize: 'vertical', fontFamily: 'var(--font-mono)', fontSize: 12, lineHeight: 1.5 }}
        value={raw}
        onChange={(e) => setRaw(e.target.value)}
        placeholder={'## Heading\n\n- **Bullet item** with https://example.com…'}
      />
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
        <button type="button" className="tbar-popover-cancel" onClick={onClose}>Cancel</button>
        <button type="button" className="tbar-popover-btn" onClick={handleInsert} disabled={!raw.trim()}>
          Insert formatted
        </button>
      </div>
    </div>
  )
}
