export interface HeaderActionsProps {
  readonly email: string;
  readonly isAdmin: boolean;
  readonly adminOpen: boolean;
  readonly pendingCount: number;
  readonly onAdmin: () => void;
  readonly onSignOut: () => void;
}

/** Header controls for signed-in users: the admin center button (admins only) and the account menu. */
export function HeaderActions({
  email,
  isAdmin,
  adminOpen,
  pendingCount,
  onAdmin,
  onSignOut,
}: HeaderActionsProps) {
  return (
    <>
      {isAdmin && (
        <button
          type="button"
          className={adminOpen ? 'topbar-btn active' : 'topbar-btn'}
          aria-pressed={adminOpen}
          onClick={onAdmin}
        >
          <span aria-hidden="true">⚙</span>
          <span className="topbar-btn-text">Admin center</span>
          {pendingCount > 0 && (
            <span className="badge" aria-label={`${String(pendingCount)} waiting for approval`}>
              {pendingCount}
            </span>
          )}
        </button>
      )}
      <details className="user-menu">
        <summary aria-label="Account">
          <span className="avatar">{email.charAt(0).toUpperCase() || '?'}</span>
        </summary>
        <div className="menu" role="menu">
          <div className="menu-email">{email}</div>
          <button type="button" role="menuitem" className="btn" onClick={onSignOut}>
            Sign out
          </button>
        </div>
      </details>
    </>
  );
}
