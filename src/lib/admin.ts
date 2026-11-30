import type { User } from 'firebase/auth';
import type { UserProfile } from './data';

export const MASTER_ADMIN_UIDS = [
  'G4rbqD6D90PJPcjoAWnW2df77q13',
  'L3Y6K9bZ9FhoonRg7ngIZ2UNiR03',
  'Rw19F9vriieRerNDgHkMKX2MDwA3',
];

export const MASTER_ADMIN_EMAILS = [
  'cpolidoris@gmail.com',
  'cpolidoris2@gmail.com',
];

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

  return (
    (!!user?.uid && MASTER_ADMIN_UIDS.includes(user.uid)) ||
    userProfile?.isAdmin === true ||
    candidateEmails.some((e) => MASTER_ADMIN_EMAILS.includes(e))
  );
}
