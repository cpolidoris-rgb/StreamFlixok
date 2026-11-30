import type { User } from 'firebase/auth';
import type { UserProfile } from './data';

export const MASTER_ADMIN_EMAIL = 'cpolidoris2@gmail.com';
export const MASTER_ADMIN_EMAILS = [MASTER_ADMIN_EMAIL];

export function isMasterAdmin(
  user?: User | null,
  userProfile?: UserProfile | null
): boolean {
  if (!user && !userProfile) return false;
  const candidateEmails = [
    user?.email,
    userProfile?.email,
    ...(user?.providerData?.map((p) => p?.email) || []),
  ]
    .filter((e): e is string => typeof e === 'string' && e.trim().length > 0)
    .map((e) => e.trim().toLowerCase());

  return candidateEmails.some((e) => MASTER_ADMIN_EMAILS.includes(e));
}
