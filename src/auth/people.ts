import { inviteId, type Invite, type UserProfile } from './users.ts';

export interface Person {
  readonly user: UserProfile | null;
  readonly email: string;
  readonly invite: Invite | null;
  readonly admin: boolean;
}

/** Everyone the admin center lists, split into requests and people with access. */
export function people(
  users: readonly UserProfile[],
  invites: readonly Invite[],
  adminEmails: readonly string[],
): { pending: Person[]; access: Person[] } {
  const admins = new Set(adminEmails.map(inviteId));
  const byEmail = new Map(invites.map((i) => [i.email, i]));
  const fromUsers = users.map((u): Person => ({
    user: u,
    email: u.email,
    invite: byEmail.get(inviteId(u.email)) ?? null,
    admin: admins.has(inviteId(u.email)),
  }));
  const signedUp = new Set(users.map((u) => inviteId(u.email)));
  const invitedOnly = invites
    .filter((i) => !signedUp.has(i.email))
    .map((i): Person => ({ user: null, email: i.email, invite: i, admin: admins.has(i.email) }));
  const hasAccess = (p: Person) => p.admin || p.invite !== null || p.user?.approved === true;
  return {
    pending: fromUsers.filter((p) => !hasAccess(p)),
    access: [...fromUsers.filter(hasAccess), ...invitedOnly],
  };
}
