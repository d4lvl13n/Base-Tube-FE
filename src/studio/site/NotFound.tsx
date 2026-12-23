import React from 'react';
import { common } from '../copy/common';
import { site } from '../copy/site';
import { PageArea } from '../shell/AppFrame';
import { ButtonLink, EmptyState } from '../ui';
import { usePageTitle } from '../usePageTitle';
import { HOME } from './nav';

/** An address that leads nowhere on Base.Tube. */
export default function SiteNotFound() {
  usePageTitle(common.notFound, site.product);
  return <PageArea><EmptyState heading="h1" title={common.notFound} action={<ButtonLink to={HOME} variant="solid">{site.toHome}</ButtonLink>} className="pt-[14vh]" /></PageArea>;
}
