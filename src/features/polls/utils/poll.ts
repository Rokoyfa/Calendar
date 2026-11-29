import { ROUTES } from '../../../config/routes.ts'
import type { HostLinks } from '../../../context/HostContext.ts'
import { buildHostLink } from '../../../context/hostLink.ts'
import {
  addDaysToISODate,
  isISODate,
  isTime,
  MINUTES_PER_DAY,
  minutesToTime,
  timeToMinutes,
} from '../../../utils/date.ts'
import { isOneOf } from '../../../utils/object.ts'
import { asRecord, isRecord, parseList, textOrEmpty, textOrNull } from '../../../utils/parse.ts'
import { convertWallTime, isTimeZone, type WallTime } from '../../../utils/timeZone.ts'

export const POLL_TITLE_MAX_LENGTH = 100
export const POLL_DESCRIPTION_MAX_LENGTH = 1000
export const POLL_LOCATION_MAX_LENGTH = 200
export const POLL_NAME_MAX_LENGTH = 80
export const MIN_POLL_OPTIONS = 2
export const MAX_POLL_OPTIONS = 20
export const MAX_POLL_INVITES = 50
export const POLL_DURATION = { min: 5, max: MINUTES_PER_DAY, step: 5 } as const

export const POLL_ANSWERS = ['yes', 'maybe', 'no'] as const
const POLL_STATUSES = ['open', 'closed'] as const

export type PollAnswer = (typeof POLL_ANSWERS)[number]

export type PollStatus = (typeof POLL_STATUSES)[number]

export type PollVotes = Partial<Record<string, PollAnswer>>

export type PollOption = { id: string; date: string; start: string }

export type PollOptionInput = { id?: string; date: string; start: string }

export type PollSettings = {
  title: string
  description: string
  location: string
  durationMinutes: number
  timeZone: string
  showResults: boolean
  options: PollOptionInput[]
}

export type PollResponse = {
  id: string
  name: string
  email: string | null
  isUser: boolean
  votes: PollVotes
  createdAt: string
  updatedAt: string
}

export type Poll = Omit<PollSettings, 'options'> & {
  id: string
  calendarId: string
  token: string
  options: PollOption[]
  invitees: string[]
  status: PollStatus
  chosenOptionId: string | null
  eventId: string | null
  createdAt: string
  updatedAt: string
  responses: PollResponse[]
}

export type PublicPollResponse = { id: string; name: string; votes: PollVotes }

export type OwnPollAnswer = { id: string; name: string; email: string | null; votes: PollVotes }

export type PublicPoll = {
  title: string
  description: string
  location: string
  durationMinutes: number
  timeZone: string
  hostName: string
  status: PollStatus
  chosenOptionId: string | null
  showResults: boolean
  options: PollOption[]
  responseCount: number
  responses: PublicPollResponse[]
  mine: OwnPollAnswer | null
}

export type SavedPollAnswer = PublicPoll & { editToken: string }

export type PollInvitation = { token: string; poll: PublicPoll }

export type PollAnswerInput = { name?: string; email?: string | null; votes: PollVotes }

export type PollTally = { yes: number; maybe: number; no: number }

const parseVotes = (value: unknown): PollVotes => {
  if (!isRecord(value)) return {}
  return Object.fromEntries(
    Object.entries(value).filter((entry): entry is [string, PollAnswer] => isOneOf(POLL_ANSWERS, entry[1])),
  )
}

const parseOption = (value: unknown): PollOption | null => {
  const { id, date, start } = asRecord(value)
  return typeof id === 'string' && isISODate(date) && isTime(start) ? { id, date, start } : null
}

const parseStatus = (value: unknown): PollStatus => (isOneOf(POLL_STATUSES, value) ? value : 'open')

const parseResponse = (value: unknown): PollResponse | null => {
  const record = asRecord(value)
  if (typeof record.id !== 'string' || typeof record.name !== 'string') return null
  return {
    id: record.id,
    name: record.name,
    email: textOrNull(record.email),
    isUser: record.isUser === true,
    votes: parseVotes(record.votes),
    createdAt: textOrEmpty(record.createdAt),
    updatedAt: textOrEmpty(record.updatedAt),
  }
}

const parseShared = (record: Record<string, unknown>) => {
  if (
    typeof record.title !== 'string' ||
    typeof record.durationMinutes !== 'number' ||
    typeof record.timeZone !== 'string' ||
    !isTimeZone(record.timeZone)
  )
    return null
  return {
    title: record.title,
    description: textOrEmpty(record.description),
    location: textOrEmpty(record.location),
    durationMinutes: record.durationMinutes,
    timeZone: record.timeZone,
    showResults: record.showResults !== false,
    options: parseList(record.options, parseOption),
    status: parseStatus(record.status),
    chosenOptionId: textOrNull(record.chosenOptionId),
  }
}

export const parsePoll = (value: unknown): Poll | null => {
  const record = asRecord(value)
  const shared = parseShared(record)
  if (!shared || typeof record.id !== 'string' || typeof record.calendarId !== 'string') return null
  if (typeof record.token !== 'string') return null
  return {
    ...shared,
    id: record.id,
    calendarId: record.calendarId,
    token: record.token,
    invitees: parseList(record.invitees, (entry) => (typeof entry === 'string' ? entry : null)),
    eventId: textOrNull(record.eventId),
    createdAt: textOrEmpty(record.createdAt),
    updatedAt: textOrEmpty(record.updatedAt),
    responses: parseList(record.responses, parseResponse),
  }
}

export const parsePolls = (value: unknown) => parseList(value, parsePoll)

const parsePublicResponse = (value: unknown): PublicPollResponse | null => {
  const { id, name, votes } = asRecord(value)
  return typeof id === 'string' && typeof name === 'string' ? { id, name, votes: parseVotes(votes) } : null
}

const parseOwnAnswer = (value: unknown): OwnPollAnswer | null => {
  const { id, name, email, votes } = asRecord(value)
  return typeof id === 'string' && typeof name === 'string'
    ? { id, name, email: textOrNull(email), votes: parseVotes(votes) }
    : null
}

export const parsePublicPoll = (value: unknown): PublicPoll | null => {
  const record = asRecord(value)
  const shared = parseShared(record)
  if (!shared) return null
  return {
    ...shared,
    hostName: textOrEmpty(record.hostName),
    responseCount: typeof record.responseCount === 'number' ? record.responseCount : 0,
    responses: parseList(record.responses, parsePublicResponse),
    mine: record.mine ? parseOwnAnswer(record.mine) : null,
  }
}

export const parsePollInvitation = (value: unknown): PollInvitation | null => {
  const poll = parsePublicPoll(value)
  const { token } = asRecord(value)
  return poll && typeof token === 'string' && token ? { token, poll } : null
}

export const parseSavedPollAnswer = (value: unknown): SavedPollAnswer | null => {
  const poll = parsePublicPoll(value)
  const { editToken } = asRecord(value)
  return poll && poll.mine && typeof editToken === 'string' ? { ...poll, editToken } : null
}

export const getPollPath = (token: string) => ROUTES.poll.replace(':token', encodeURIComponent(token))

export const buildPollLink = (token: string, links: HostLinks | undefined, pageUrl: string) =>
  buildHostLink(getPollPath(token), links, pageUrl)

export const optionKey = ({ date, start }: Pick<PollOption, 'date' | 'start'>) => `${date}T${start}`

export const sortPollOptions = <T extends Pick<PollOption, 'date' | 'start'>>(options: readonly T[]) =>
  [...options].sort((a, b) => optionKey(a).localeCompare(optionKey(b)))

export const findDuplicateOption = (options: readonly Pick<PollOption, 'date' | 'start'>[]) => {
  const seen = new Set<string>()
  for (const option of options) {
    const key = optionKey(option)
    if (seen.has(key)) return option
    seen.add(key)
  }
  return null
}

export const optionEnd = (option: Pick<PollOption, 'date' | 'start'>, durationMinutes: number): WallTime => {
  const total = timeToMinutes(option.start) + durationMinutes
  const days = Math.floor(total / MINUTES_PER_DAY)
  return { date: addDaysToISODate(option.date, days), time: minutesToTime(total - days * MINUTES_PER_DAY) }
}

export const optionInZone = (
  option: Pick<PollOption, 'date' | 'start'>,
  durationMinutes: number,
  from: string,
  to: string,
) => {
  if (from === to) return { start: { date: option.date, time: option.start }, end: optionEnd(option, durationMinutes) }
  return {
    start: convertWallTime({ date: option.date, time: option.start }, from, to),
    end: convertWallTime(optionEnd(option, durationMinutes), from, to),
  }
}

export const tallyVotes = (options: readonly PollOption[], responses: readonly { votes: PollVotes }[]) =>
  new Map(
    options.map((option) => {
      const tally: PollTally = { yes: 0, maybe: 0, no: 0 }
      for (const { votes } of responses) {
        const answer = votes[option.id]
        if (answer) tally[answer] += 1
      }
      return [option.id, tally]
    }),
  )

const scoreOf = ({ yes, maybe }: PollTally) => yes * 2 + maybe

export const bestOptionIds = (tallies: ReadonlyMap<string, PollTally>) => {
  const best = Math.max(0, ...[...tallies.values()].map(scoreOf))
  if (best === 0) return new Set<string>()
  return new Set([...tallies].filter(([, tally]) => scoreOf(tally) === best).map(([id]) => id))
}

export const nextAnswer = (answer: PollAnswer | undefined): PollAnswer =>
  answer === 'yes' ? 'maybe' : answer === 'maybe' ? 'no' : 'yes'

export const toPollSettings = (poll: Poll): PollSettings => ({
  title: poll.title,
  description: poll.description,
  location: poll.location,
  durationMinutes: poll.durationMinutes,
  timeZone: poll.timeZone,
  showResults: poll.showResults,
  options: poll.options,
})

export const parseEmailList = (text: string) => [
  ...new Set(
    text
      .split(/[\s,;]+/)
      .map((entry) => entry.trim().toLowerCase())
      .filter(Boolean),
  ),
]

const ANSWER_STORE_KEY = 'calendar.pollAnswers.v1'
const MAX_STORED_ANSWERS = 50

export type StoredPollAnswer = { id: string; editToken: string }

const readAnswerStore = (): Record<string, StoredPollAnswer> => {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(ANSWER_STORE_KEY) ?? '{}')
    if (!isRecord(parsed)) return {}
    return Object.fromEntries(
      Object.entries(parsed).filter(
        (entry): entry is [string, StoredPollAnswer] =>
          isRecord(entry[1]) && typeof entry[1].id === 'string' && typeof entry[1].editToken === 'string',
      ),
    )
  } catch {
    return {}
  }
}

export const readStoredAnswer = (token: string) => readAnswerStore()[token] ?? null

export const storeAnswer = (token: string, answer: StoredPollAnswer) => {
  try {
    const entries = Object.entries(readAnswerStore()).filter(([key]) => key !== token)
    const kept = entries.slice(Math.max(0, entries.length - MAX_STORED_ANSWERS + 1))
    localStorage.setItem(
      ANSWER_STORE_KEY,
      JSON.stringify(Object.fromEntries([...kept, [token, { id: answer.id, editToken: answer.editToken }]])),
    )
  } catch {
    return
  }
}

export type PollMember = { email: string; name: string }

export const normalizeMembers = (members: readonly PollMember[], ownEmail: string | null) => {
  const own = ownEmail?.toLowerCase() ?? null
  const byEmail = new Map<string, PollMember>()
  for (const { email, name } of members) {
    const normalized = email.trim().toLowerCase()
    if (normalized && normalized !== own && !byEmail.has(normalized))
      byEmail.set(normalized, { email: normalized, name: name || normalized })
  }
  return [...byEmail.values()].sort((a, b) => a.name.localeCompare(b.name))
}

export const chunk = <T>(items: readonly T[], size: number) =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, index) => items.slice(index * size, (index + 1) * size))
