import React, { useEffect, useRef } from 'react';
import type { Pass, PassVideo } from '../../../../types/pass';
import { hubCreatePass } from '../../../copy/hubCreatePass';
import { ButtonLink, CopyField, PageHeader, Thumb } from '../../../ui';
import { passImage, publicPassPath } from '../../../pass';
import { publicPassUrl } from '../passHelpers';

const words = hubCreatePass.published;

/** The pass is on sale: its link, to share. */
export function PublishedView({ pass, videos }: { pass: Pass; videos: PassVideo[] }) {
  // The button that was pressed is gone: the focus moves to the news.
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => { top.current?.focus(); }, []);
  return (
    <div ref={top} tabIndex={-1} className="outline-none">
      <PageHeader title={words.title} />
      <div className="space-y-6">
        <div>
          <Thumb src={videos[0]?.thumbnail_url ?? passImage(pass)} alt="" />
          <p className="mt-3 text-title font-semibold text-st-fg">{pass.title}</p>
        </div>
        <CopyField label={words.link} value={publicPassUrl(pass)} />
        <div className="flex flex-wrap gap-2">
          <ButtonLink variant="solid" to={publicPassPath(pass)}>{words.view}</ButtonLink>
          <ButtonLink to="/creator-hub/create-content-pass">{words.another}</ButtonLink>
        </div>
      </div>
    </div>
  );
}
