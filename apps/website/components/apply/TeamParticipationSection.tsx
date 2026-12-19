'use client'

import type { ApplicantType, TeamMember } from '@nextrium/applications-core/participation'
import TeamMembersInput from './TeamMembersInput'

interface Props {
  applicantType: ApplicantType
  socialHandle: string
  teamName: string
  teamMembers: TeamMember[]
  teamLabel?: string
  onChangeType: (next: ApplicantType) => void
  onChangeSocialHandle: (next: string) => void
  onChangeTeamName: (next: string) => void
  onChangeTeamMembers: (next: TeamMember[]) => void
}

export default function TeamParticipationSection({
  applicantType,
  socialHandle,
  teamName,
  teamMembers,
  teamLabel = 'Team or studio name',
  onChangeType,
  onChangeSocialHandle,
  onChangeTeamName,
  onChangeTeamMembers,
}: Props) {
  return (
    <div className="if-team-box">
      <div className="if-row">
        <div className="if-group">
          <span className="if-label" id="if-applicant-type-label">Applying as</span>
          <div className="if-seg" role="group" aria-labelledby="if-applicant-type-label">
            <button
              type="button"
              className={`if-seg-btn${applicantType === 'individual' ? ' active' : ''}`}
              aria-pressed={applicantType === 'individual'}
              onClick={() => onChangeType('individual')}
            >
              Individual
            </button>
            <button
              type="button"
              className={`if-seg-btn${applicantType === 'team' ? ' active' : ''}`}
              aria-pressed={applicantType === 'team'}
              onClick={() => onChangeType('team')}
            >
              Team / Studio
            </button>
          </div>
        </div>

        <div className="if-group">
          <label className="if-label" htmlFor="if-social-handle">
            Your social handle (optional)
          </label>
          <input
            id="if-social-handle"
            name="social_handle"
            autoComplete="off"
            spellCheck={false}
            className="if-input"
            maxLength={200}
            value={socialHandle}
            onChange={(e) => onChangeSocialHandle(e.target.value)}
            placeholder="e.g. @handle or https://linkedin.com/in/…"
          />
        </div>
      </div>

      {applicantType === 'team' && (
        <>
          <div className="if-group">
            <label className="if-label" htmlFor="if-team-name">{teamLabel}</label>
            <input
              id="if-team-name"
              name="team_name"
              autoComplete="organization"
              className="if-input"
              maxLength={160}
              required
              value={teamName}
              onChange={(e) => onChangeTeamName(e.target.value)}
              placeholder="e.g. Builders Collective Studio…"
            />
          </div>

          <TeamMembersInput
            idPrefix="if-team"
            label="Team members"
            hint="Include each team member's full name and social handle (X, LinkedIn, or GitHub)."
            required
            members={teamMembers}
            onChange={onChangeTeamMembers}
          />
        </>
      )}
    </div>
  )
}
