import { useEffect, useState } from 'react';
import type { FirebaseServices } from './firebase.ts';
import { watchAllUsers, watchInvites, type Invite, type UserProfile } from './users.ts';

export interface AdminData {
  readonly users: readonly UserProfile[];
  readonly invites: readonly Invite[];
  readonly error: string | null;
}

/** Live users and invites (admins only; `enabled: false` subscribes to nothing). */
export function useAdminData(fb: FirebaseServices, enabled: boolean): AdminData {
  const [state, setState] = useState<AdminData>({ users: [], invites: [], error: null });
  useEffect(() => {
    if (!enabled) return undefined;
    const fail = (e: Error) => {
      setState((s) => ({ ...s, error: e.message }));
    };
    const stopUsers = watchAllUsers(
      fb,
      (users) => {
        setState((s) => ({ ...s, users, error: null }));
      },
      fail,
    );
    const stopInvites = watchInvites(
      fb,
      (invites) => {
        setState((s) => ({ ...s, invites }));
      },
      fail,
    );
    return () => {
      stopUsers();
      stopInvites();
    };
  }, [fb, enabled]);
  return state;
}
