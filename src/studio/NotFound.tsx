import React from 'react';
import { common } from './copy/common';
import { ButtonLink, EmptyState, Page } from './ui';
import { usePageTitle } from './usePageTitle';

/** An address of the Studio that leads nowhere: say so, and offer the way in. */
const NotFound: React.FC = () => {
  usePageTitle(common.notFound);
  return (
    <Page>
      <EmptyState heading="h1" title={common.notFound} action={<ButtonLink variant="solid" to="/ai-thumbnails/generate">{common.toCreate}</ButtonLink>} />
    </Page>
  );
};

export default NotFound;
