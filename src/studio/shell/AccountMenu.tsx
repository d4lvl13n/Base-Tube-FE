import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useClerk, useUser } from '@clerk/clerk-react';
import { ChevronsUpDown, Clapperboard, CreditCard, History, House, ImagePlus, LifeBuoy, LogIn, LogOut, Ticket, UserRound } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useMyProfile } from '../../hooks/useProfileData';
import { AuthMethod } from '../../types/auth';
import AIThumbnailsSignInOptions from '../../components/pages/CTREngine/components/AIThumbnailsSignInOptions';
import { shell } from '../copy/shell';
import { signInFrom } from '../site/join/returnTo';
import { Avatar, Button, buttonClass, ButtonLink, IconButton, Menu, MenuItem, MenuLink, MenuSeparator, Popover, Skeleton, Tooltip } from '../ui';
import { useSession } from './useSession';

export interface AccountMenuProps {
  /** `row` in the menu, `icon` where there is no room for a name. */
  shape: 'row' | 'icon';
  side?: 'top' | 'right' | 'bottom';
  /** The part of Base.Tube it stands in: it links to the others. */
  area?: 'studio' | 'hub' | 'profile' | 'site';
  /** Missing where there is no help sheet. */
  onHelp?: () => void;
}

/** Who is signed in, and what belongs to the account rather than to a page. */
export function AccountMenu(props: AccountMenuProps) {
  const { shape, side = 'top', area = 'studio' } = props;
  const session = useSession();
  if (session === 'loading') return <Skeleton className={shape === 'row' ? 'h-9 w-full' : 'size-9 rounded-full'} />;
  if (session === 'member') return <MemberMenu {...props} />;
  if (area !== 'studio') return <SignInLink shape={shape} side={side} />;
  const trigger = shape === 'row'
    ? <Button variant="ghost" block className="justify-start px-2.5"><LogIn aria-hidden="true" />{shell.signIn}</Button>
    : side === 'right'
      ? <IconButton label={shell.signIn} side="right"><LogIn aria-hidden="true" /></IconButton>
      : <Button variant="secondary" size="sm">{shell.signIn}</Button>;
  return (
    <Popover label={shell.signIn} side={side} align={shape === 'row' ? 'start' : 'end'} className="w-72 p-1.5" trigger={trigger}>
      <AIThumbnailsSignInOptions />
    </Popover>
  );
}

/** One page holds every way in, and brings the person back here. */
function SignInLink({ shape, side }: Pick<AccountMenuProps, 'shape' | 'side'>) {
  const to = signInFrom(useLocation());
  if (shape === 'row') return <ButtonLink to={to} variant="ghost" block className="justify-start px-2.5"><LogIn aria-hidden="true" />{shell.signIn}</ButtonLink>;
  if (side !== 'right') return <ButtonLink to={to} size="sm">{shell.signIn}</ButtonLink>;
  return <Tooltip label={shell.signIn} side="right"><Link to={to} aria-label={shell.signIn} className={buttonClass({ variant: 'ghost' }, 'w-9 px-0 coarse:w-11 coarse:px-0')}><LogIn aria-hidden="true" /></Link></Tooltip>;
}

function MemberMenu({ shape, side = 'top', area = 'studio', onHelp }: AccountMenuProps) {
  const { user } = useUser();
  const { user: walletUser, isAuthenticated, disconnect } = useAuth();
  const { signOut } = useClerk();
  const { data: profile, isPending } = useMyProfile();
  const navigate = useNavigate();
  const wallet = isAuthenticated && walletUser;
  const name = (wallet ? walletUser.username : user?.fullName || user?.username || user?.primaryEmailAddress?.emailAddress) || shell.account;
  // The picture people see on Base.Tube comes before the one of the sign-in.
  const image = profile?.profile_image_url ?? (isPending ? undefined : wallet ? walletUser.profile_image_url : user?.imageUrl);
  const leave = async () => {
    if (localStorage.getItem('auth_method') === AuthMethod.WEB3) await disconnect();
    else await signOut();
    navigate(area === 'studio' ? '/ai-thumbnails/generate' : '/');
  };
  return (
    <Menu
      label={shell.account}
      side={side}
      align={shape === 'row' ? 'start' : 'end'}
      className={shape === 'row' ? 'w-[calc(var(--st-sidebar)-1.25rem)]' : undefined}
      trigger={shape === 'row' ? (
        <button type="button" aria-label={shell.accountOf(name)} className={buttonClass({ variant: 'ghost', block: true }, 'justify-start gap-2.5 px-2 text-st-fg active:scale-100')}>
          <Avatar src={image} name={name} className="size-6" />
          <span className="min-w-0 flex-1 truncate text-left text-ui-sm">{name}</span>
          <ChevronsUpDown aria-hidden="true" className="!size-3.5 text-st-fg-3" />
        </button>
      ) : (
        <button type="button" aria-label={shell.accountOf(name)} className="grid size-9 place-items-center rounded-full transition-transform duration-150 ease-st-out active:scale-95 coarse:size-11">
          <Avatar src={image} name={name} />
        </button>
      )}
    >
      {area === 'site' ? (
        <>
          <MenuLink to="/profile" icon={<UserRound aria-hidden="true" />}>{shell.menu.profile}</MenuLink>
          <MenuLink to="/profile/passes" icon={<Ticket aria-hidden="true" />}>{shell.menu.passes}</MenuLink>
          <MenuLink to="/profile/history" icon={<History aria-hidden="true" />}>{shell.menu.history}</MenuLink>
        </>
      ) : area === 'profile' ? (
        <>
          <MenuLink to="/creator-hub" icon={<Clapperboard aria-hidden="true" />}>{shell.menu.creatorHub}</MenuLink>
          <MenuLink to="/ai-thumbnails/generate" icon={<ImagePlus aria-hidden="true" />}>{shell.menu.studio}</MenuLink>
        </>
      ) : (
        <>
          <MenuLink to="/profile" icon={<UserRound aria-hidden="true" />}>{shell.menu.profile}</MenuLink>
          {area === 'studio' && <MenuLink to="/ai-thumbnails/pricing" icon={<CreditCard aria-hidden="true" />}>{shell.menu.pricing}</MenuLink>}
          <MenuSeparator />
          {area === 'hub' ? (
            <>
              <MenuLink to="/" icon={<House aria-hidden="true" />}>{shell.menu.home}</MenuLink>
              <MenuLink to="/ai-thumbnails/generate" icon={<ImagePlus aria-hidden="true" />}>{shell.menu.studio}</MenuLink>
            </>
          ) : <MenuLink to="/creator-hub" icon={<Clapperboard aria-hidden="true" />}>{shell.menu.creatorHub}</MenuLink>}
          <MenuLink to="/profile/passes" icon={<Ticket aria-hidden="true" />}>{shell.menu.passes}</MenuLink>
        </>
      )}
      <MenuSeparator />
      {onHelp && <MenuItem icon={<LifeBuoy aria-hidden="true" />} keys="?" onSelect={onHelp}>{shell.menu.help}</MenuItem>}
      <MenuItem icon={<LogOut aria-hidden="true" />} onSelect={() => { void leave().catch(() => undefined); }}>{shell.signOut}</MenuItem>
    </Menu>
  );
}
