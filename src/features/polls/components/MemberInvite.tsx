import { useCallback, useMemo, useState } from 'react'
import { Button } from '../../../components/Button.tsx'
import { Checkbox } from '../../../components/Input.tsx'
import { ItemList } from '../../../components/ItemList.tsx'
import { ActionFeedback, ErrorMessage } from '../../../components/StatusMessage.tsx'
import { useAsyncAction } from '../../../hooks/useAsyncAction.ts'
import { useAsyncResource } from '../../../hooks/useAsyncResource.ts'
import { useI18n } from '../../../i18n/index.ts'
import type { PollsState } from '../hooks/usePolls.ts'
import { normalizeMembers, type Poll, type PollMember } from '../utils/poll.ts'

type MemberInviteProps = {
  poll: Poll
  polls: PollsState
  loadMembers: () => Promise<PollMember[]>
  currentUserEmail: string | null
}

const NO_MEMBERS: PollMember[] = []

export function MemberInvite({ poll, polls, loadMembers, currentUserEmail }: MemberInviteProps) {
  const { m } = useI18n()
  const text = m.polls.details
  const load = useCallback(
    async () => normalizeMembers(await loadMembers(), currentUserEmail),
    [loadMembers, currentUserEmail],
  )
  const { data: members, error, isLoading } = useAsyncResource(load, NO_MEMBERS)
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  const [sent, setSent] = useState<number | null>(null)
  const invited = useMemo(() => new Set(poll.invitees), [poll.invitees])
  const answered = useMemo(
    () => new Set(poll.responses.flatMap((response) => (response.email ? [response.email] : []))),
    [poll.responses],
  )
  const open = members.filter(({ email }) => !invited.has(email) && !answered.has(email))
  const action = useAsyncAction(async (emails: string[]) => {
    setSent(null)
    await polls.invite(poll.id, emails)
    setSent(emails.length)
    setSelected(new Set())
  })

  const toggle = (email: string) =>
    setSelected((current) => {
      const next = new Set(current)
      if (!next.delete(email)) next.add(email)
      return next
    })

  if (isLoading) return <p className="emptyHint">{m.common.loading}</p>
  if (error) return <ErrorMessage message={error} />

  return (
    <section className="pollSection" aria-label={text.members}>
      <h3 className="formSubtitle">{text.members}</h3>
      <p className="formHint">{text.membersHint}</p>
      <ItemList items={members} empty={text.noMembers} className="memberPicker" aria-label={text.members}>
        {(member) => (
          <li key={member.email}>
            <label className="memberOption">
              <Checkbox
                name="pollMember"
                value={member.email}
                checked={selected.has(member.email)}
                onChange={() => toggle(member.email)}
              />
              <span className="itemRowMain">
                <span className="itemRowTitle">{member.name}</span>
                <span className="itemRowMeta">{member.email}</span>
              </span>
              {answered.has(member.email) ? (
                <span className="badge badge--success">{text.answered}</span>
              ) : (
                invited.has(member.email) && <span className="badge">{text.invited}</span>
              )}
            </label>
          </li>
        )}
      </ItemList>
      <ActionFeedback error={action.error} success={sent !== null && text.membersSent(sent)} />
      {members.length > 0 && (
        <div className="buttonRow">
          <Button
            variant="outline"
            disabled={selected.size === 0 || action.isPending}
            onClick={() => void action.run([...selected])}
          >
            {text.inviteSelected(selected.size)}
          </Button>
          <Button
            disabled={open.length === 0}
            isPending={action.isPending}
            pendingLabel={text.inviteSending}
            onClick={() => void action.run(open.map(({ email }) => email))}
          >
            {open.length === 0 ? text.allInvited : text.inviteAll(open.length)}
          </Button>
        </div>
      )}
    </section>
  )
}
