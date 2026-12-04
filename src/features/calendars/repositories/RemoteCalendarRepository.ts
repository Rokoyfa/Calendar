import { parseAbsence } from '../../../domain/absence.ts'
import { encodePathSegment, type ApiClient } from '../../../utils/api.ts'
import type {
  CalendarChanges,
  CalendarDraft,
  CalendarRepository,
  CalendarSummary,
  Invitation,
  PendingInvitation,
  TeamChanges,
  TeamInvitation,
  TeamMember,
  TeamRole,
} from '../types/calendar.ts'

const segment = encodePathSegment

const teamPath = (teamId: string, ...rest: string[]) =>
  ['/teams', teamId, ...rest].map((part, index) => (index === 0 ? part : segment(part))).join('/')

export class RemoteCalendarRepository implements CalendarRepository {
  readonly #api: ApiClient

  constructor(api: ApiClient) {
    this.#api = api
  }

  list() {
    return this.#api.get<CalendarSummary[]>('/calendars')
  }

  create({ name, description, color, invitations }: CalendarDraft) {
    return this.#api.post<CalendarSummary>('/calendars', { name, description, color, invitations })
  }

  leave(teamId: string) {
    return this.#api.delete(teamPath(teamId, 'membership'))
  }

  updateCalendar(calendarId: string, changes: CalendarChanges) {
    return this.#api.patch<CalendarSummary>(`/calendars/${segment(calendarId)}`, changes)
  }

  updateTeam(teamId: string, changes: TeamChanges) {
    return this.#api.patch<CalendarSummary[]>(teamPath(teamId), changes)
  }

  deleteTeam(teamId: string) {
    return this.#api.delete(teamPath(teamId))
  }

  transferOwnership(teamId: string, userId: string) {
    return this.#api.post<CalendarSummary[]>(teamPath(teamId, 'transfer-ownership'), { userId })
  }

  async listMembers(teamId: string) {
    const members = await this.#api.get<TeamMember[]>(teamPath(teamId, 'members'))
    return members.map((member) => ({ ...member, absence: parseAbsence(member.absence) }))
  }

  changeMemberRole(teamId: string, userId: string, role: TeamRole) {
    return this.#api.patch<TeamMember>(teamPath(teamId, 'members', userId), { role })
  }

  removeMember(teamId: string, userId: string) {
    return this.#api.delete(teamPath(teamId, 'members', userId))
  }

  listTeamInvitations(teamId: string) {
    return this.#api.get<TeamInvitation[]>(teamPath(teamId, 'invitations'))
  }

  invite(teamId: string, invitation: Invitation) {
    return this.#api.post<TeamInvitation>(teamPath(teamId, 'invitations'), invitation)
  }

  revokeInvitation(teamId: string, invitationId: string) {
    return this.#api.delete(teamPath(teamId, 'invitations', invitationId))
  }

  setShowInPersonal(calendarId: string, showInPersonal: boolean) {
    return this.#api.put<CalendarSummary>(`/calendars/${segment(calendarId)}/display`, { showInPersonal })
  }

  listInvitations() {
    return this.#api.get<PendingInvitation[]>('/invitations')
  }

  acceptInvitation(id: string) {
    return this.#api.post<CalendarSummary[]>(`/invitations/${segment(id)}/accept`)
  }

  declineInvitation(id: string) {
    return this.#api.post<void>(`/invitations/${segment(id)}/decline`)
  }

  async getFeed(calendarId: string) {
    return (await this.#api.get<{ url: string | null }>(`/calendars/${segment(calendarId)}/feed`)).url
  }

  async createFeed(calendarId: string) {
    return (await this.#api.post<{ url: string }>(`/calendars/${segment(calendarId)}/feed`)).url
  }

  deleteFeed(calendarId: string) {
    return this.#api.delete(`/calendars/${segment(calendarId)}/feed`)
  }

  async getShare(calendarId: string) {
    return (await this.#api.get<{ token: string | null }>(`/calendars/${segment(calendarId)}/share`)).token
  }

  async createShare(calendarId: string) {
    return (await this.#api.post<{ token: string }>(`/calendars/${segment(calendarId)}/share`)).token
  }

  deleteShare(calendarId: string) {
    return this.#api.delete(`/calendars/${segment(calendarId)}/share`)
  }
}
