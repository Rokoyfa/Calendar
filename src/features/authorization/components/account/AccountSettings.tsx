import { useAuth } from '../../hooks/useAuth.ts'
import { DeleteAccountSection } from './DeleteAccountSection.tsx'
import { EmailSection } from './EmailSection.tsx'
import { ProfileSection } from './ProfileSection.tsx'
import { SocialResultNotice } from '../security/SocialResultNotice.tsx'

export function AccountSettings() {
  const { enabled, user } = useAuth()
  if (!enabled || !user) return null

  return (
    <>
      <SocialResultNotice />
      <ProfileSection user={user} />
      <EmailSection user={user} />
      <DeleteAccountSection />
    </>
  )
}
