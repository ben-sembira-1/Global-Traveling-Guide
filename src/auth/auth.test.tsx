import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { User } from 'firebase/auth';
import { AccessScreen } from './AuthGate.tsx';
import { AdminView, type AdminViewProps } from './AdminPanel.tsx';
import { people } from './people.ts';
import type { Invite, UserProfile } from './users.ts';

const user = (uid: string, email: string, approved: boolean): UserProfile => ({
  uid,
  email,
  displayName: uid,
  approved,
  requestedAt: new Date('2026-12-01T10:00:00Z'),
});
const inv = (email: string): Invite => ({ email, invitedBy: 'admin@x.com', invitedAt: null });

test('people: requests, access by approval, by invite, and invites not used yet', () => {
  const { pending, access } = people(
    [user('a', 'ann@x.com', false), user('b', 'bob@x.com', true), user('c', 'Cy@X.com', false)],
    [inv('cy@x.com'), inv('dee@x.com')],
    ['boss@x.com'],
  );
  expect(pending.map((p) => p.email)).toEqual(['ann@x.com']);
  expect(access.map((p) => p.email)).toEqual(['bob@x.com', 'Cy@X.com', 'dee@x.com']);
  expect(access.find((p) => p.email === 'dee@x.com')?.user).toBeNull();
});

function adminProps(over: Partial<AdminViewProps> = {}): AdminViewProps {
  return {
    selfUid: 'me',
    data: { users: [user('a', 'ann@x.com', false), user('b', 'bob@x.com', true)], invites: [], error: null },
    adminEmails: ['me@x.com'],
    error: null,
    meta: null,
    onApprove: vi.fn(),
    onReject: vi.fn(),
    onRevoke: vi.fn(),
    onInvite: vi.fn(),
    onUpload: vi.fn(() => Promise.resolve()),
    onBack: vi.fn(),
    ...over,
  };
}

test('admin center: approve, revoke and invite', async () => {
  const props = adminProps();
  render(<AdminView {...props} />);
  await userEvent.click(screen.getByRole('button', { name: 'Approve' }));
  expect(props.onApprove).toHaveBeenCalledWith('a');
  await userEvent.click(screen.getByRole('button', { name: 'Revoke access' }));
  expect(props.onRevoke).toHaveBeenCalledWith(expect.objectContaining({ email: 'bob@x.com' }));
  const invite = screen.getByRole('button', { name: 'Invite' });
  expect(invite).toBeDisabled();
  await userEvent.type(screen.getByLabelText('Email to invite'), 'new@gmail.com');
  await userEvent.click(invite);
  expect(props.onInvite).toHaveBeenCalledWith('new@gmail.com');
  expect(screen.getByText(/No content uploaded yet/)).toBeInTheDocument();
});

test('access screens', () => {
  const { rerender } = render(
    <AccessScreen
      access={{ kind: 'signedOut' }}
      signIn={<button>Sign in</button>}
      onSignOut={vi.fn()}
      signInError={null}
    />,
  );
  expect(screen.getByText(/This site is private/)).toBeInTheDocument();
  rerender(
    <AccessScreen
      access={{ kind: 'pending', user: { email: 'ann@x.com' } as User }}
      signIn={null}
      onSignOut={vi.fn()}
      signInError={null}
    />,
  );
  expect(screen.getByRole('heading', { name: 'Request sent' })).toBeInTheDocument();
  expect(screen.getByText(/ann@x.com/)).toBeInTheDocument();
});
