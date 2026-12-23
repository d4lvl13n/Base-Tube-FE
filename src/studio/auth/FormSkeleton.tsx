import React from 'react';
import { common } from '../copy/common';
import { Skeleton } from '../ui';

/** The place of Clerk's first step while its code arrives, so what is under it does not move. */
export const FormSkeleton = ({ withSocialButtons }: { withSocialButtons: boolean }) => (
  <div role="status">
    <span className="sr-only">{common.loading}</span>
    {withSocialButtons && <Skeleton className="mb-[3.75rem] h-10 coarse:h-11" />}
    <Skeleton className="mb-2 h-4 w-32" />
    <Skeleton className="h-10 coarse:h-11" />
    <Skeleton className="mt-8 h-10 coarse:h-11" />
  </div>
);
