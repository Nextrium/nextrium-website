'use client'

import { useEffect, useId, useRef } from 'react'

export interface SteppedApplicationModalProps {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  steps: { id: string; label: string }[]
  currentStepIndex: number
  submitting?: boolean
  submitLabel?: string
  submittingLabel?: string
  error?: string
  succeeded?: boolean
  successTitle?: string
  successMessage?: string
  onBack: () => void
  onNext: () => void
  onSubmit: () => void
  children: React.ReactNode
}

/**
 * Shared multi-step application modal matching the Careers modal design.
 * Reusable across Opportunities, Jobs, or any future public application flow.
 */
export default function SteppedApplicationModal({
  open,
  onClose,
  title,
  subtitle,
  steps,
  currentStepIndex,
  submitting = false,
  submitLabel = 'Submit application',
  submittingLabel = 'Submitting…',
  error,
  succeeded = false,
  successTitle = 'Application received.',
  successMessage = 'We have sent a confirmation receipt to your email and our team will review your submission carefully.',
  onBack,
  onNext,
  onSubmit,
  children,
}: SteppedApplicationModalProps) {
  const titleId = useId()
  const modalRef = useRef<HTMLDivElement | null>(null)
  const bodyRef = useRef<HTMLDivElement | null>(null)
  const isLastStep = currentStepIndex >= steps.length - 1

  useEffect(() => {
    if (!open) return
    const prevFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    modalRef.current?.focus()
    return () => {
      document.body.style.overflow = prevOverflow
      prevFocus?.focus()
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, submitting, onClose])

  useEffect(() => {
    if (open && bodyRef.current) bodyRef.current.scrollTop = 0
  }, [open, currentStepIndex])

  if (!open) return null

  return (
    <div
      className="sam-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={() => { if (!submitting) onClose() }}
    >
      <style>{`
        .sam-backdrop { position: fixed; inset: 0; z-index: 110; background: color-mix(in srgb, var(--navy-deep) 88%, transparent); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; padding: 20px; overscroll-behavior: contain; }
        .sam-modal { background: var(--navy); border: 1px solid rgba(255,255,255,0.08); width: 100%; max-width: 680px; max-height: 90vh; display: flex; flex-direction: column; position: relative; overflow: hidden; outline: none; }
        .sam-corner-tl { position: absolute; top: -1px; left: -1px; width: 20px; height: 20px; border-top: 2px solid var(--orange); border-left: 2px solid var(--orange); z-index: 2; pointer-events: none; }
        .sam-corner-br { position: absolute; bottom: -1px; right: -1px; width: 20px; height: 20px; border-bottom: 2px solid var(--orange); border-right: 2px solid var(--orange); z-index: 2; pointer-events: none; }
        .sam-header { padding: 24px 28px 0; flex-shrink: 0; }
        .sam-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; margin-bottom: 18px; }
        .sam-title { font-family: var(--font-exo2); font-weight: 700; font-size: 20px; color: var(--white); letter-spacing: -0.3px; margin: 0; line-height: 1.2; }
        .sam-subtitle { font-family: var(--font-mono); font-size: 9px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--grey-mid); margin-top: 4px; }
        .sam-close { background: none; border: 1px solid rgba(255,255,255,0.12); color: var(--grey-mid); width: 36px; height: 36px; cursor: pointer; font-size: 16px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; transition: color var(--transition-base), border-color var(--transition-base); }
        .sam-close:hover { color: var(--white); border-color: rgba(255,255,255,0.3); }
        .sam-close:focus-visible, .sam-btn:focus-visible { outline: 2px solid var(--orange); outline-offset: 2px; }
        .sam-progress { display: flex; align-items: center; margin-bottom: 20px; }
        .sam-step { display: flex; align-items: center; gap: 8px; flex: 1; min-width: 0; }
        .sam-step:last-child { flex: 0 0 auto; }
        .sam-dot { width: 8px; height: 8px; border-radius: 50%; background: rgba(255,255,255,0.14); flex-shrink: 0; }
        .sam-dot.active { background: var(--orange); }
        .sam-dot.done { background: var(--success); }
        .sam-step-label { font-family: var(--font-mono); font-size: 8px; letter-spacing: 0.12em; text-transform: uppercase; color: var(--grey-mid); white-space: nowrap; }
        .sam-step-label.active { color: var(--orange); }
        .sam-step-label.done { color: var(--success); }
        .sam-line { flex: 1; height: 1px; background: rgba(255,255,255,0.08); margin: 0 8px; min-width: 12px; }
        .sam-mobile-step { display: none; font-family: var(--font-mono); font-size: 9px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--orange); margin-bottom: 12px; }
        .sam-body { flex: 1; overflow-y: auto; padding: 0 28px 16px; display: flex; flex-direction: column; gap: 18px; }
        .sam-err { padding: 12px 14px; font-family: var(--font-dm); font-size: 13px; color: var(--error); border: 1px solid color-mix(in srgb, var(--error) 35%, transparent); background: color-mix(in srgb, var(--error) 8%, transparent); }
        .sam-footer { padding: 18px 28px 22px; flex-shrink: 0; border-top: 1px solid rgba(255,255,255,0.06); display: flex; align-items: center; justify-content: space-between; gap: 12px; }
        .sam-btn { font-family: var(--font-mono); font-size: 10px; letter-spacing: 0.14em; text-transform: uppercase; padding: 11px 20px; min-height: 44px; cursor: pointer; border: 1px solid rgba(255,255,255,0.16); background: none; color: var(--off-white); transition: border-color var(--transition-base), color var(--transition-base), background var(--transition-base); }
        .sam-btn:hover:not(:disabled) { color: var(--white); border-color: rgba(255,255,255,0.34); }
        .sam-btn-primary { background: var(--orange); border-color: var(--orange); color: var(--white); }
        .sam-btn-primary:hover:not(:disabled) { background: var(--orange-f); border-color: var(--orange-f); }
        .sam-btn:disabled { opacity: 0.6; cursor: not-allowed; }
        .sam-success { display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 48px 32px; gap: 16px; }
        .sam-success-icon { width: 56px; height: 56px; background: color-mix(in srgb, var(--success) 12%, transparent); border: 1px solid color-mix(in srgb, var(--success) 30%, transparent); display: flex; align-items: center; justify-content: center; font-size: 24px; color: var(--success); }
        .sam-success-title { font-family: var(--font-exo2); font-weight: 800; font-size: 28px; color: var(--white); letter-spacing: -0.5px; line-height: 1.1; margin: 0; }
        .sam-success-desc { font-family: var(--font-dm); font-size: 14px; color: var(--grey-mid); line-height: 1.75; max-width: 420px; margin: 0; }
        @media (max-width: 640px) {
          .sam-backdrop { padding: 10px; }
          .sam-modal { max-height: 94dvh; }
          .sam-header { padding: 18px 18px 0; }
          .sam-body { padding: 0 18px 14px; }
          .sam-footer { padding: 14px 18px 18px; }
          .sam-step-label { display: none; }
          .sam-mobile-step { display: block; }
        }
      `}</style>

      <div ref={modalRef} tabIndex={-1} className="sam-modal" onClick={(e) => e.stopPropagation()}>
        <div className="sam-corner-tl" aria-hidden="true" />
        <div className="sam-corner-br" aria-hidden="true" />

        {succeeded ? (
          <div className="sam-success">
            <div className="sam-success-icon" aria-hidden="true">✓</div>
            <h3 id={titleId} className="sam-success-title">{successTitle}</h3>
            <p className="sam-success-desc">{successMessage}</p>
            <button type="button" className="sam-btn sam-btn-primary" onClick={onClose}>Close</button>
          </div>
        ) : (
          <>
            <div className="sam-header">
              <div className="sam-top">
                <div style={{ minWidth: 0 }}>
                  <h3 id={titleId} className="sam-title">{title}</h3>
                  {subtitle && <div className="sam-subtitle">{subtitle}</div>}
                </div>
                <button type="button" className="sam-close" onClick={onClose} disabled={submitting} aria-label="Close application form">
                  ✕
                </button>
              </div>

              <div className="sam-progress" aria-label="Application progress">
                {steps.map((s, idx) => {
                  const isActive = idx === currentStepIndex
                  const isDone = idx < currentStepIndex
                  return (
                    <div key={s.id} className="sam-step">
                      <div className={`sam-dot${isActive ? ' active' : ''}${isDone ? ' done' : ''}`} />
                      <span className={`sam-step-label${isActive ? ' active' : ''}${isDone ? ' done' : ''}`}>{s.label}</span>
                      {idx < steps.length - 1 && <div className="sam-line" />}
                    </div>
                  )
                })}
              </div>
              <div className="sam-mobile-step">
                Step {currentStepIndex + 1} of {steps.length}: {steps[currentStepIndex]?.label}
              </div>
            </div>

            <div className="sam-body" ref={bodyRef}>
              {error && <div className="sam-err" role="alert" aria-live="polite">{error}</div>}
              {children}
            </div>

            <div className="sam-footer">
              {currentStepIndex > 0 ? (
                <button type="button" className="sam-btn" disabled={submitting} onClick={onBack}>← Back</button>
              ) : (
                <div />
              )}
              {isLastStep ? (
                <button type="button" className="sam-btn sam-btn-primary" disabled={submitting} onClick={onSubmit}>
                  {submitting ? submittingLabel : `${submitLabel} →`}
                </button>
              ) : (
                <button type="button" className="sam-btn sam-btn-primary" disabled={submitting} onClick={onNext}>
                  Next →
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
