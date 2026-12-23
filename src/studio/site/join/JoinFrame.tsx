import React from 'react';
import { Link } from 'react-router-dom';
import { AuthFrame, brandClass, type AuthFrameProps } from '../../auth/AuthFrame';
import { join } from '../../copy/join';
import { site } from '../../copy/site';
import { HOME } from '../nav';
import { JoinPicture } from './JoinPicture';

const LINKS = [{ to: '/terms', label: join.terms }, { to: '/privacy', label: join.privacy }];

/** The way into Base.Tube: the form on one side, on the other what the person came to watch. */
export const JoinFrame = ({ to, ...frame }: Pick<AuthFrameProps, 'title' | 'note' | 'other' | 'children'> & { /** The page they go back to. */ to: string | null }) => (
  <AuthFrame
    {...frame}
    product={site.product}
    brand={<Link to={HOME} className={brandClass}><img src="/assets/basetubelogo.png" alt="" width={26} height={26} className="size-[1.625rem]" />{site.product}</Link>}
    links={LINKS}
    side={<JoinPicture to={to} />}
  />
);
