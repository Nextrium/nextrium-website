'use client'

import { useEffect, useMemo, useState } from 'react'
import { sanitizeClientHtml } from './sanitizeClientHtml'

export interface PreviewMetaRow {
  label: string
  value: string
}

export interface PublishPreviewModalProps {
  open: boolean
  onClose: () => void
  eyebrow: string
  title: string
  summary?: string
  meta?: PreviewMetaRow[]
  coverImageUrl?: string | null
  bodyHeading?: string
  bodyHtml: string
  publicPath?: string
  sidebar?: React.ReactNode
}

export default function PublishPreviewModal({
  open,
  onClose,
  eyebrow,
  title,
  summary,
  meta = [],
  coverImageUrl,
  bodyHeading = 'Details & scope.',
  bodyHtml,
  publicPath,
  sidebar,
}: PublishPreviewModalProps) {
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop')
  const safeBody = useMemo(() => (open ? sanitizeClientHtml(bodyHtml) : ''), [open, bodyHtml])
  const hasCover = typeof coverImageUrl === 'string' && /^https?:\/\//i.test(coverImageUrl.trim())

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const isMobile = viewport === 'mobile'

  return (
    <div className="pp-backdrop" role="dialog" aria-modal="true" aria-labelledby="pp-modal-title" onClick={onClose}>
      <style>{`
        .pp-backdrop { position: fixed; inset: 0; z-index: 80; background: color-mix(in srgb, var(--navy-deep) 82%, transparent); backdrop-filter: blur(4px); display: flex; flex-direction: column; padding: 16px; overscroll-behavior: contain; }
        .pp-shell { width: 100%; max-width: 1180px; height: 100%; margin: 0 auto; background: var(--navy); border: 1px solid rgba(255,255,255,0.12); display: flex; flex-direction: column; min-height: 0; }
        .pp-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 18px; border-bottom: 1px solid rgba(255,255,255,0.08); flex-wrap: wrap; flex-shrink: 0; }
        .pp-bar-left { display: flex; align-items: center; gap: 12px; min-width: 0; flex-wrap: wrap; }
        .pp-tag { font-family: var(--font-mono); font-size: 10px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--orange); }
        .pp-path { font-family: var(--font-mono); font-size: 11px; color: var(--grey-mid); word-break: break-all; }
        .pp-bar-right { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
        .pp-btn { font-family: var(--font-mono); font-size: 10px; letter-spacing: 0.12em; text-transform: uppercase; padding: 7px 12px; min-height: 34px; background: none; border: 1px solid rgba(255,255,255,0.14); color: var(--grey-mid); cursor: pointer; }
        .pp-btn.active { border-color: var(--orange); color: var(--white); background: color-mix(in srgb, var(--orange) 14%, transparent); }
        .pp-btn:focus-visible { outline: 2px solid var(--orange); outline-offset: 2px; }
        .pp-stage { flex: 1; min-height: 0; overflow-y: auto; padding: 20px; background: var(--navy-deep); display: flex; justify-content: center; align-items: flex-start; }
        .pp-canvas { width: 100%; max-width: 1040px; border: 1px solid rgba(255,255,255,0.08); overflow: hidden; background: var(--off-white); }
        .pp-canvas.mobile { max-width: 390px; }
        .pp-hero { background: var(--navy-deep); padding: 40px 36px; border-bottom: 1px solid rgba(255,255,255,0.06); }
        .pp-canvas.mobile .pp-hero { padding: 28px 20px; }
        .pp-hero-grid { display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 36px; align-items: end; }
        .pp-canvas.mobile .pp-hero-grid { grid-template-columns: 1fr; gap: 24px; }
        .pp-badge { display: inline-block; font-family: var(--font-mono); font-size: 9px; letter-spacing: 0.15em; text-transform: uppercase; padding: 4px 10px; color: var(--orange); border: 1px solid color-mix(in srgb, var(--orange) 35%, transparent); margin-bottom: 14px; }
        .pp-title { font-family: var(--font-exo2); font-weight: 900; font-size: clamp(26px, 3.6vw, 44px); line-height: 1.06; letter-spacing: -1px; color: var(--white); margin: 0; }
        .pp-canvas.mobile .pp-title { font-size: 28px; }
        .pp-summary { font-family: var(--font-dm); font-size: 16px; color: var(--grey-mid); line-height: 1.7; margin: 14px 0 0; }
        .pp-meta-row { display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; gap: 4px 16px; padding: 10px 0; border-bottom: 1px solid rgba(255,255,255,0.08); font-family: var(--font-dm); font-size: 13px; color: var(--off-white); }
        .pp-meta-row:first-child { border-top: 1px solid rgba(255,255,255,0.08); }
        .pp-meta-row span:first-child { font-family: var(--font-mono); font-size: 9px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--grey-mid); flex-shrink: 0; }
        .pp-meta-row span:last-child { text-align: right; margin-left: auto; }
        .pp-cover { width: 100%; max-height: 360px; object-fit: cover; display: block; margin-top: 28px; background: var(--navy-mid); }
        .pp-body { background: var(--off-white); padding: 40px 36px; }
        .pp-canvas.mobile .pp-body { padding: 28px 20px; }
        .pp-body-grid { display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 36px; align-items: start; }
        .pp-body-grid.single { grid-template-columns: 1fr; }
        .pp-canvas.mobile .pp-body-grid { grid-template-columns: 1fr; gap: 24px; }
        .pp-heading { font-family: var(--font-exo2); font-weight: 800; font-size: 26px; color: var(--navy-deep); letter-spacing: -0.5px; margin: 0 0 18px; }
        .pp-prose { font-family: var(--font-dm); color: var(--navy); font-size: 15px; line-height: 1.8; overflow-wrap: anywhere; }
        .pp-prose > *:first-child { margin-top: 0; }
        .pp-prose h1, .pp-prose h2, .pp-prose h3, .pp-prose h4 { font-family: var(--font-exo2); font-weight: 700; color: var(--navy-deep); line-height: 1.25; margin-top: 1.5em; margin-bottom: 0.55em; }
        .pp-prose h1 { font-size: 26px; }
        .pp-prose h2 { font-size: 21px; }
        .pp-prose h3 { font-size: 17px; }
        .pp-prose h4 { font-size: 15px; }
        .pp-prose p { margin: 0 0 1.1em; }
        .pp-prose strong { color: var(--navy-deep); font-weight: 700; }
        .pp-prose ul { list-style: disc; padding-left: 22px; margin: 0 0 1.2em; }
        .pp-prose ol { list-style: decimal; padding-left: 22px; margin: 0 0 1.2em; }
        .pp-prose li { margin-bottom: 0.45em; }
        .pp-prose li ul, .pp-prose li ol { margin-top: 0.35em; margin-bottom: 0.2em; }
        .pp-prose blockquote { border-left: 3px solid var(--orange); padding-left: 14px; color: var(--slate); font-style: italic; margin: 1.25em 0; }
        .pp-prose code { font-family: var(--font-mono); font-size: 12px; background: color-mix(in srgb, var(--navy-deep) 8%, transparent); padding: 2px 6px; border-radius: 2px; }
        .pp-prose pre { background: var(--navy-deep); color: var(--off-white); padding: 14px 16px; overflow-x: auto; margin: 1.2em 0; font-family: var(--font-mono); font-size: 12px; line-height: 1.6; }
        .pp-prose pre code { background: none; padding: 0; color: inherit; }
        .pp-prose hr { border: none; border-top: 1px solid var(--grey-light); margin: 1.8em 0; }
        .pp-prose a { color: var(--orange); text-decoration: underline; }
        .pp-prose table { border-collapse: collapse; width: 100%; margin: 1.4em 0; }
        .pp-prose th, .pp-prose td { border: 1px solid var(--grey-light); padding: 8px 10px; font-size: 13px; text-align: left; }
        .pp-prose th { background: var(--navy-deep); color: var(--white); font-family: var(--font-mono); font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase; }
        .pp-empty { font-family: var(--font-dm); font-size: 14px; color: var(--slate); font-style: italic; }
        @media (max-width: 820px) { .pp-hero-grid, .pp-body-grid { grid-template-columns: 1fr; } }
      `}</style>
      <div className="pp-shell" onClick={(e) => e.stopPropagation()}>
        <div className="pp-bar">
          <div className="pp-bar-left">
            <span className="pp-tag" id="pp-modal-title">Live Draft Preview</span>
            {publicPath && <span className="pp-path">{publicPath}</span>}
          </div>
          <div className="pp-bar-right">
            <button type="button" className={`pp-btn${!isMobile ? ' active' : ''}`} aria-pressed={!isMobile} onClick={() => setViewport('desktop')}>
              Desktop
            </button>
            <button type="button" className={`pp-btn${isMobile ? ' active' : ''}`} aria-pressed={isMobile} onClick={() => setViewport('mobile')}>
              Mobile 390px
            </button>
            <button type="button" className="pp-btn" onClick={onClose}>Close</button>
          </div>
        </div>

        <div className="pp-stage">
          <div className={`pp-canvas${isMobile ? ' mobile' : ''}`}>
            <section className="pp-hero">
              <div className="pp-hero-grid">
                <div>
                  <span className="pp-badge">{eyebrow}</span>
                  <h1 className="pp-title">{title.trim() || 'Untitled listing'}</h1>
                  {summary?.trim() && <p className="pp-summary">{summary.trim()}</p>}
                </div>
                {meta.length > 0 && (
                  <div>
                    {meta.map((row) => (
                      <div key={row.label} className="pp-meta-row">
                        <span>{row.label}</span>
                        <span>{row.value}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {hasCover && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={coverImageUrl!.trim()} alt={title || eyebrow} className="pp-cover" />
              )}
            </section>

            <section className="pp-body">
              <div className={`pp-body-grid${sidebar ? '' : ' single'}`}>
                <div>
                  <h2 className="pp-heading">{bodyHeading}</h2>
                  {safeBody ? (
                    <div className="pp-prose" dangerouslySetInnerHTML={{ __html: safeBody }} />
                  ) : (
                    <p className="pp-empty">Write or paste a brief to preview how it will appear publicly.</p>
                  )}
                </div>
                {sidebar && <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>{sidebar}</div>}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  )
}
