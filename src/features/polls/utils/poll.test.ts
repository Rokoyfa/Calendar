import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  bestOptionIds,
  buildPollLink,
  findDuplicateOption,
  nextAnswer,
  optionEnd,
  optionInZone,
  parseEmailList,
  parsePoll,
  parsePublicPoll,
  parseSavedPollAnswer,
  readStoredAnswer,
  sortPollOptions,
  storeAnswer,
  tallyVotes,
} from './poll.ts'

const options = [
  { id: 'a', date: '2026-12-03', start: '10:00' },
  { id: 'b', date: '2026-12-04', start: '23:30' },
]

const poll = {
  id: 'p1',
  calendarId: 'c1',
  token: 'tok',
  title: 'Planung',
  description: '',
  location: '',
  durationMinutes: 60,
  timeZone: 'Europe/Berlin',
  showResults: true,
  options,
  invitees: ['gast@example.com'],
  status: 'open',
  chosenOptionId: null,
  eventId: null,
  createdAt: '2026-11-01T10:00:00.000Z',
  updatedAt: '2026-11-01T10:00:00.000Z',
  responses: [{ id: 'r1', name: 'Gast', email: null, isUser: false, votes: { a: 'yes', b: 'perhaps' } }],
}

describe('polls', () => {
  beforeEach(() => {
    const values = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => void values.set(key, value),
    })
  })

  it('parses polls and drops unknown answers', () => {
    const parsed = parsePoll(poll)
    expect(parsed?.options).toHaveLength(2)
    expect(parsed?.responses[0].votes).toEqual({ a: 'yes' })
    expect(parsePoll({ ...poll, timeZone: 'Mars/Base' })).toBeNull()
    expect(parsePoll({ ...poll, token: undefined })).toBeNull()
  })

  it('parses the public poll and the saved answer', () => {
    const shared = { ...poll, hostName: 'Anna', responseCount: 1, mine: { id: 'r1', name: 'Gast', votes: { a: 'no' } } }
    expect(parsePublicPoll(shared)?.mine).toEqual({ id: 'r1', name: 'Gast', email: null, votes: { a: 'no' } })
    expect(parseSavedPollAnswer(shared)).toBeNull()
    expect(parseSavedPollAnswer({ ...shared, editToken: 'secret' })?.editToken).toBe('secret')
  })

  it('counts votes and finds the best times', () => {
    const tallies = tallyVotes(options, [
      { votes: { a: 'yes', b: 'maybe' } },
      { votes: { a: 'maybe', b: 'yes' } },
      { votes: { b: 'no' } },
    ])
    expect(tallies.get('a')).toEqual({ yes: 1, maybe: 1, no: 0 })
    expect(tallies.get('b')).toEqual({ yes: 1, maybe: 1, no: 1 })
    expect(bestOptionIds(tallies)).toEqual(new Set(['a', 'b']))
    expect(bestOptionIds(tallyVotes(options, []))).toEqual(new Set())
  })

  it('works out ends and other time zones', () => {
    expect(optionEnd(options[1], 60)).toEqual({ date: '2026-12-05', time: '00:30' })
    expect(optionInZone(options[0], 30, 'Europe/Berlin', 'America/New_York')).toEqual({
      start: { date: '2026-12-03', time: '04:00' },
      end: { date: '2026-12-03', time: '04:30' },
    })
  })

  it('sorts, checks duplicates and reads email lists', () => {
    expect(sortPollOptions([options[1], options[0]]).map(({ id }) => id)).toEqual(['a', 'b'])
    expect(findDuplicateOption([options[0], { date: '2026-12-03', start: '10:00' }])).not.toBeNull()
    expect(findDuplicateOption(options)).toBeNull()
    expect(parseEmailList(' A@example.com, b@example.com;a@example.com\nc@example.com ')).toEqual([
      'a@example.com',
      'b@example.com',
      'c@example.com',
    ])
    expect(nextAnswer(undefined)).toBe('yes')
    expect(nextAnswer('no')).toBe('yes')
  })

  it('builds host links', () => {
    expect(
      buildPollLink('a b', { routing: 'browser', basename: '/app', linkParam: false }, 'https://example.com/x'),
    ).toBe('https://example.com/app/poll/a%20b')
  })

  it('remembers answers per poll link', () => {
    expect(readStoredAnswer('tok')).toBeNull()
    storeAnswer('tok', { id: 'r1', editToken: 'secret' })
    expect(readStoredAnswer('tok')).toEqual({ id: 'r1', editToken: 'secret' })
    localStorage.setItem('calendar.pollAnswers.v1', '{"tok":{"id":1}}')
    expect(readStoredAnswer('tok')).toBeNull()
  })
})
