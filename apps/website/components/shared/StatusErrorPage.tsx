import Link from 'next/link'
import Navbar from '@/components/public/Navbar'
import Footer from '@/components/public/Footer'
import SectionTag from '@/components/shared/SectionTag'

interface ActionLink {
  href: string
  label: string
}

interface Props {
  code?: string
  eyebrow: string
  headlineLead: string
  headlineAccent?: string
  description: string
  primaryAction: ActionLink
  secondaryActions?: ActionLink[]
}

/** Shared branded status/404 page matching the public site hero aesthetic. */
export default function StatusErrorPage({
  code = '404',
  eyebrow,
  headlineLead,
  headlineAccent,
  description,
  primaryAction,
  secondaryActions = [],
}: Props) {
  return (
    <>
      <style>{`
        .se-wrap { background: var(--navy-deep); padding-top: calc(var(--nav-height) + 96px); padding-bottom: 112px; min-height: 76vh; display: flex; align-items: center; position: relative; overflow: hidden; border-bottom: 1px solid rgba(255,255,255,0.05); }
        .se-glow { position: absolute; inset: 0; pointer-events: none; background: radial-gradient(ellipse 50% 60% at 88% 12%, color-mix(in srgb, var(--orange) 9%, transparent) 0%, transparent 55%), radial-gradient(ellipse 40% 50% at 8% 88%, color-mix(in srgb, var(--teal) 6%, transparent) 0%, transparent 50%); }
        .se-grid { position: absolute; inset: 0; pointer-events: none; opacity: 0.03; background-image: linear-gradient(rgba(255,255,255,1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,1) 1px, transparent 1px); background-size: 72px 72px; }
        .se-inner { position: relative; z-index: 1; max-width: 720px; }
        .se-code { display: inline-block; font-family: var(--font-mono); font-size: 10px; letter-spacing: 0.18em; text-transform: uppercase; color: var(--orange); border: 1px solid color-mix(in srgb, var(--orange) 35%, transparent); padding: 4px 10px; margin-bottom: 20px; }
        .se-title { font-family: var(--font-exo2); font-weight: var(--type-detail-weight); font-size: var(--type-detail-size); line-height: var(--type-detail-leading); letter-spacing: var(--type-detail-tracking); color: var(--white); margin: 0; }
        .se-title em { font-style: normal; color: var(--orange); }
        .se-desc { font-family: var(--font-dm); font-weight: var(--type-sub-weight); font-size: var(--type-sub-size); color: var(--grey-mid); line-height: var(--type-sub-leading); margin: 24px 0 36px; max-width: 60ch; }
        .se-actions { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; }
        .se-btn { display: inline-flex; align-items: center; justify-content: space-between; gap: 14px; padding: 14px 22px; min-height: 48px; font-family: var(--font-dm); font-size: 14px; text-decoration: none; border: 1px solid rgba(255,255,255,0.16); color: var(--off-white); background: none; transition: background var(--transition-base), border-color var(--transition-base), color var(--transition-base); }
        .se-btn:hover { border-color: rgba(255,255,255,0.38); color: var(--white); }
        .se-btn-primary { background: var(--orange); border-color: var(--orange); color: var(--white); }
        .se-btn-primary:hover { background: var(--orange-f); border-color: var(--orange-f); color: var(--white); }
        .se-btn:focus-visible { outline: 2px solid var(--orange); outline-offset: 2px; }
        @media (max-width: 600px) {
          .se-wrap { padding-top: calc(var(--nav-height) + 64px); padding-bottom: 80px; }
          .se-actions { flex-direction: column; align-items: stretch; }
          .se-btn { width: 100%; }
        }
      `}</style>
      <Navbar />
      <main className="se-wrap">
        <div className="se-glow" aria-hidden="true" />
        <div className="se-grid" aria-hidden="true" />
        <div className="container">
          <div className="se-inner">
            <SectionTag label={eyebrow} />
            {code && <span className="se-code">Status {code}</span>}
            <h1 className="se-title">
              {headlineLead}
              {headlineAccent ? (
                <>
                  {' '}
                  <em>{headlineAccent}</em>
                </>
              ) : null}
            </h1>
            <p className="se-desc">{description}</p>
            <div className="se-actions">
              <Link href={primaryAction.href} className="se-btn se-btn-primary">
                <span>{primaryAction.label}</span>
                <span aria-hidden="true">→</span>
              </Link>
              {secondaryActions.map((item) => (
                <Link key={item.href} href={item.href} className="se-btn">
                  <span>{item.label}</span>
                  <span aria-hidden="true">→</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}
