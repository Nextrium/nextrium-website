// Single source of truth for which dashboard roles can reach which
// /dashboard paths. Shared by proxy.ts (page-level middleware) and any API
// route that needs the same decision (e.g. /api/email) — duplicating this
// list per-caller risks the two silently drifting apart over time.
export const BLOCKED_PATHS: Record<string, string[]> = {
  admin: [],
  // logs and ai-engine are hidden from these roles in the sidebar
  // (admin/moderator only) but were never blocked here, so the UI promised
  // more than this list enforced.
  content: [
    '/applications',
    '/contact',
    '/email',
    '/roles',
    '/team',
    '/settings',
    '/logs',
    '/ai-engine',
    '/tasks',
    '/reviews',
    '/opportunities',
    // Contributor portal admin (applicants, tasks, reviews): admin and moderator only.
    '/portal',
  ],
  community: [
    '/applications',
    '/contact',
    '/email',
    '/roles',
    '/team',
    '/settings',
    '/posts',
    '/products',
    '/logs',
    '/ai-engine',
    '/tasks',
    '/reviews',
    '/opportunities',
    // Contributor portal admin (applicants, tasks, reviews): admin and moderator only.
    '/portal',
  ],
  // Full access except the two pages that would let a moderator change
  // their own (or anyone's) access level, or see internal processing logs.
  moderator: [
    '/settings/team',
    '/settings/automations',
    '/settings/modules',
    '/logs',
    // Admin-only, like /logs.
    '/portal/audit',
  ],
  // Pseudo-role for a staff member whose dashboard_users row has been
  // archived (see Sprint 4 of the archive feature) — blocks the entire
  // /dashboard tree, not just specific pages.
  archived: ['/'],
  // Pseudo-role for a signed-in account with no dashboard_users row at all
  // (never granted access). Blocks the whole tree, same as archived.
  none: ['/'],
}

// member is the one role that needs "deny everything except X" instead of
// "allow everything except X" — a blocklist would have to enumerate every
// current and future admin page to stay safe, and silently under-block any
// new page added later. Listed here, isRestricted treats the role as
// allowlisted instead of falling through to BLOCKED_PATHS.
export const ALLOWED_PATHS: Record<string, string[]> = {
  // /dashboard/my-tasks and /dashboard/leaderboard: contributor program. No member path
  // may be a prefix of a staff path (matching is by prefix).
  member: ['/people', '/my-tasks', '/leaderboard'],
}

// Narrow module routes that community staff can reach when allowed by module settings.
// Each page and server action re-checks application_modules.allowed_roles fresh from the DB.
const COMMUNITY_MODULE_PREFIXES = [
  '/applications/events',
  '/applications/pilots',
  '/opportunities/events',
  '/opportunities/pilots',
]

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(prefix + '/')
}

export function isRestricted(pathname: string, role: string): boolean {
  const allowed = ALLOWED_PATHS[role]
  if (allowed) {
    return !allowed.some((path) => pathname.startsWith(path))
  }
  // An unrecognised role is denied outright. This used to fall back to the
  // community blocklist, which meant any role string this file didn't know
  // about silently received community-level access.
  const blocked = BLOCKED_PATHS[role]
  if (!blocked) return true
  if (role === 'community' && COMMUNITY_MODULE_PREFIXES.some((p) => matchesPrefix(pathname, p))) {
    return false
  }
  return blocked.some((path) => pathname.startsWith(path))
}
