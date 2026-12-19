'use client'

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import type { DashboardRole } from '@/lib/dashboard/getRole'

export interface SidebarModuleItem {
  key: string
  pluralLabel: string
  isEnabled: boolean
  allowedRoles: string[]
}

const JOB_FILTER_ITEMS = [
  { label: 'All',            value: 'all' },
  { label: 'Pending',        value: 'pending' },
  { label: 'Reviewed',       value: 'reviewed' },
  { label: 'Shortlisted',    value: 'shortlisted' },
  { label: 'Accepted',       value: 'accepted' },
  { label: 'Rejected',       value: 'rejected' },
  { label: 'Rebuttals',      value: 'rebuttal' },
  { label: 'Human Reviewed', value: 'human-reviewed' },
  { label: 'Track Review',   value: 'track-review' },
  { label: 'Archived',       value: 'archived' },
]

interface Props {
  role: DashboardRole
  modules: SidebarModuleItem[]
  isOpen: boolean
  onToggle: () => void
}

/**
 * Nested Inbox -> Applications navigation.
 * Jobs expands to its 10 existing filter views; every other enabled module
 * appears directly beside it under Applications.
 */
export default function ApplicationsNavGroup({ role, modules, isOpen, onToggle }: Props) {
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const isOnApps = pathname === '/applications' || pathname.startsWith('/applications/')
  const isOnJobs = pathname === '/applications' || pathname === '/applications/jobs'
  const [jobsExpanded, setJobsExpanded] = useState(isOnJobs)

  useEffect(() => {
    if (isOnJobs) setJobsExpanded(true)
  }, [isOnJobs])

  const canSeeJobs = role === 'admin' || role === 'moderator'
  const intakeModules = modules.filter(
    (m) => m.key !== 'jobs' && m.isEnabled && (role === 'admin' || m.allowedRoles.includes(role)),
  )
  const jobsModule = modules.find((m) => m.key === 'jobs')
  const showJobs = canSeeJobs && (jobsModule ? jobsModule.isEnabled : true)

  if (!showJobs && intakeModules.length === 0) return null
  const activeJobStatus = searchParams.get('status') ?? 'all'

  return (
    <div>
      <button
        type="button"
        className={`sidebar-item-row toggle ${isOnApps ? 'active' : ''}`}
        onClick={onToggle}
        aria-label={isOpen ? 'Collapse Applications sub-navigation' : 'Expand Applications sub-navigation'}
        aria-expanded={isOpen}
      >
        <span className="sidebar-item">
          <span className="sidebar-icon">◐</span>
          Applications
        </span>
        <span className={`sidebar-subnav-toggle ${isOpen ? 'open' : ''}`}>▾</span>
      </button>

      {isOpen && (
        <div className="sidebar-subnav">
          {showJobs && (
            <div>
              <button
                type="button"
                className={`sidebar-subitem ${isOnJobs ? 'active' : ''}`}
                style={{ width: '100%', background: 'none', border: 'none', borderLeft: `2px solid ${isOnJobs ? 'var(--orange)' : 'transparent'}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', font: 'inherit', fontSize: '12px', textAlign: 'left' }}
                onClick={() => setJobsExpanded((v) => !v)}
                aria-expanded={jobsExpanded}
              >
                <span>Jobs</span>
                <span style={{ fontSize: '11px', opacity: 0.8 }}>{jobsExpanded ? '▾' : '▸'}</span>
              </button>
              {jobsExpanded && (
                <div style={{ display: 'flex', flexDirection: 'column', paddingBottom: '4px' }}>
                  {JOB_FILTER_ITEMS.map((sub) => {
                    const href = sub.value === 'all' ? '/applications' : `/applications?status=${sub.value}`
                    const subActive = isOnJobs && activeJobStatus === sub.value
                    return (
                      <Link
                        key={sub.value}
                        href={href}
                        className={`sidebar-subitem ${subActive ? 'active' : ''}`}
                        style={{ paddingLeft: '58px', fontSize: '11.5px' }}
                        onClick={(e) => {
                          if (pathname !== '/applications') return
                          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
                          e.preventDefault()
                          window.history.pushState(null, '', href)
                        }}
                      >
                        {sub.label}
                      </Link>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {intakeModules.map((mod) => {
            const href = `/applications/${mod.key}`
            const active = pathname === href || pathname.startsWith(href + '/')
            return (
              <Link
                key={mod.key}
                href={href}
                className={`sidebar-subitem ${active ? 'active' : ''}`}
                aria-current={active ? 'page' : undefined}
              >
                {mod.pluralLabel}
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
