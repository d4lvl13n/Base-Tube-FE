import React from 'react';
import { useUser } from '@clerk/clerk-react';
import { AuthMethod } from '../../types/auth';
import { accountSettings as text } from '../copy/settings';
import { LinkRow, Row, Rows } from '../ui';

/** Who is signed in, and the pages of the account. A wallet has no email. */
export function AccountSection() {
  const { user } = useUser();
  const email = localStorage.getItem('auth_method') === AuthMethod.WEB3 ? null : user?.primaryEmailAddress?.emailAddress ?? null;
  return (
    <div>
      <Rows><Row label={text.signedInAs}><span className="block truncate">{email ?? text.wallet}</span></Row></Rows>
      <div className="mt-3 border-t border-st-line pt-2">
        <div className="-mx-3">
          <LinkRow to="/profile" title={text.profile} />
          {email && <LinkRow to="/profile/settings" title={text.security} />}
        </div>
      </div>
    </div>
  );
}
