'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { ApplicationModuleRecord } from '@nextrium/applications-core/modules'
import { updateApplicationModule } from './actions'

const COMMUNITY_ELIGIBLE = new Set(['events', 'pilots'])

export default function ModulesClient({
  initialModules,
  tableReady,
}: {
  initialModules: ApplicationModuleRecord[]
  tableReady: boolean
}) {
  const router = useRouter()
  const [modules, setModules] = useState(initialModules)
  const [busyKey, setBusyKey] = useState<string | null>(null)
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)

  async function save(
    mod: ApplicationModuleRecord,
    patch: Partial<ApplicationModuleRecord> & { allowCommunity?: boolean; teamIntake?: boolean },
  ) {
    const nextEnabled = patch.is_enabled ?? mod.is_enabled
    const nextAccepting = patch.accepting_submissions ?? mod.accepting_submissions
    const nextCommunity = patch.allowCommunity ?? mod.allowed_roles.includes('community')
    const nextTeamIntake = patch.teamIntake ?? mod.features.teamIntake

    setBusyKey(mod.key)
    setMessage(null)
    const res = await updateApplicationModule({
      key: mod.key,
      isEnabled: nextEnabled,
      acceptingSubmissions: nextAccepting,
      allowCommunity: nextCommunity,
      teamIntake: nextTeamIntake,
    })
    setBusyKey(null)
    if (!res.ok) {
      setMessage({ kind: 'error', text: res.error })
      return
    }
    setModules((prev) =>
      prev.map((m) =>
        m.key === mod.key
          ? {
              ...m,
              is_enabled: nextEnabled,
              accepting_submissions: nextAccepting,
              allowed_roles: nextCommunity && COMMUNITY_ELIGIBLE.has(m.key) ? ['admin', 'moderator', 'community'] : ['admin', 'moderator'],
              features: { ...m.features, teamIntake: nextTeamIntake },
            }
          : m,
      ),
    )
    setMessage({ kind: 'ok', text: `Saved ${mod.plural_label}.` })
    router.refresh()
  }

  return (
    <>
      <style>{`
        .mod-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 16px; }
        .mod-card { background: var(--navy); border: 1px solid rgba(255,255,255,0.08); padding: 20px; display: flex; flex-direction: column; gap: 14px; }
        .mod-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
        .mod-title { font-family: var(--font-exo2); font-size: 16px; font-weight: 700; color: var(--white); }
        .dash-badge { font-family: var(--font-mono); font-size: 10px; letter-spacing: 0.08em; text-transform: uppercase; padding: 3px 8px; border: 1px solid; }
        .dash-badge.on { color: var(--success); border-color: color-mix(in srgb, var(--success) 35%, transparent); }
        .dash-badge.off { color: var(--grey-mid); border-color: rgba(255,255,255,0.16); }
        .mod-desc { font-family: var(--font-dm); font-size: 14px; color: var(--grey-mid); line-height: 1.6; }
        .mod-row { display: flex; justify-content: space-between; align-items: center; gap: 12px; font-family: var(--font-dm); font-size: 14px; color: var(--off-white); padding-top: 10px; border-top: 1px solid rgba(255,255,255,0.05); }
        .mod-toggle { width: 18px; height: 18px; accent-color: var(--orange); cursor: pointer; }
        .mod-alert { padding: 10px 14px; margin-bottom: 16px; font-family: var(--font-dm); font-size: 13px; border: 1px solid; }
        .mod-alert.ok { color: var(--success); border-color: color-mix(in srgb, var(--success) 30%, transparent); }
        .mod-alert.error { color: var(--error); border-color: color-mix(in srgb, var(--error) 30%, transparent); }
        .mod-alert.warn { color: var(--warning); border-color: color-mix(in srgb, var(--gold) 30%, transparent); }
      `}</style>
      {!tableReady && (
        <div className="mod-alert warn">
          Showing default module presets. Run the additive Applications SQL script on the main database to save live changes.
        </div>
      )}
      {message && <div className={`mod-alert ${message.kind}`} role="status">{message.text}</div>}
      <div className="mod-grid">
        {modules.map((mod) => {
          const busy = busyKey === mod.key
          const hasCommunity = mod.allowed_roles.includes('community')
          return (
            <div key={mod.key} className="mod-card">
              <div className="mod-head">
                <span className="mod-title">{mod.plural_label}</span>
                <span className={`dash-badge ${mod.is_enabled ? 'on' : 'off'}`}>
                  {mod.is_enabled ? 'Enabled' : 'Off'}
                </span>
              </div>
              <div className="mod-desc">{mod.description}</div>
              {mod.key === 'jobs' && (
                <div style={{ fontFamily: 'var(--font-dm)', fontSize: 12, color: 'var(--grey-mid)', lineHeight: 1.55 }}>
                  Individual roles stay managed in Content &gt; Opportunities &gt; Jobs. Turning Jobs off hides it in the Applications menu without closing active Careers roles.
                </div>
              )}
              <label className="mod-row">
                <span>Module ON</span>
                <input
                  type="checkbox"
                  className="mod-toggle"
                  checked={mod.is_enabled}
                  disabled={busy}
                  onChange={(e) => save(mod, { is_enabled: e.target.checked })}
                />
              </label>
              <label className="mod-row">
                <span>Accepting public applications</span>
                <input
                  type="checkbox"
                  className="mod-toggle"
                  checked={mod.accepting_submissions}
                  disabled={busy}
                  onChange={(e) => save(mod, { accepting_submissions: e.target.checked })}
                />
              </label>
              {mod.key !== 'jobs' && (
                <label className="mod-row">
                  <span>Allow team applications</span>
                  <input
                    type="checkbox"
                    className="mod-toggle"
                    checked={mod.features.teamIntake === true}
                    disabled={busy}
                    onChange={(e) => save(mod, { teamIntake: e.target.checked })}
                  />
                </label>
              )}
              {COMMUNITY_ELIGIBLE.has(mod.key) && (
                <label className="mod-row">
                  <span>Allow Community staff</span>
                  <input
                    type="checkbox"
                    className="mod-toggle"
                    checked={hasCommunity}
                    disabled={busy}
                    onChange={(e) => save(mod, { allowCommunity: e.target.checked })}
                  />
                </label>
              )}
            </div>
          )
        })}
      </div>
    </>
  )
}
