import React from 'react';
import { ExternalLink, Link2, MoreHorizontal, Pause, Play, Wrench } from 'lucide-react';
import type { Pass } from '../../../types/pass';
import { hubPasses } from '../../copy/hubPasses';
import { IconButton, Menu, MenuItem, MenuLink } from '../../ui';
import type { SaleState } from '../business/businessFormat';
import type { SaleSubject } from '../business/passActions';
import { publicPassPath } from '../../pass';
import { isPublished, publicPassUrl } from './passHelpers';
import { useSaleActionFlow } from './SaleControls';
import { useCopyLink } from './useCopyLink';

/** What can be done with a pass without opening it. `subject` brings its sales: without it they can't be paused. */
export function PassMenu({ pass, state, subject }: { pass: Pass; state: SaleState; subject?: SaleSubject }) {
  const flow = useSaleActionFlow(subject);
  const copyLink = useCopyLink(publicPassUrl(pass));
  const published = isPublished(pass);
  const label = hubPasses.list.actionsFor(pass.title || hubPasses.untitled);
  const { fix } = state;
  return (
    // A click in the dialog also reaches the row it was opened from, which would open the pass.
    <span onClick={(event) => event.stopPropagation()}>
      <Menu label={label} trigger={<IconButton label={label} size="sm" loading={flow.pending}><MoreHorizontal aria-hidden="true" /></IconButton>}>
        {fix?.kind === 'link' && !fix.external && <MenuLink to={fix.href} icon={<Wrench aria-hidden="true" />}>{fix.label}</MenuLink>}
        {flow.control.kind === 'pause' && <MenuItem icon={<Pause aria-hidden="true" />} onSelect={flow.requestPause}>{hubPasses.sale.pause}</MenuItem>}
        {flow.control.kind === 'resume' && <MenuItem icon={<Play aria-hidden="true" />} onSelect={flow.resume}>{hubPasses.sale.resume}</MenuItem>}
        {published && <MenuItem icon={<Link2 aria-hidden="true" />} onSelect={copyLink}>{hubPasses.page.copyLink}</MenuItem>}
        <MenuItem icon={<ExternalLink aria-hidden="true" />} onSelect={() => window.open(publicPassPath(pass), '_blank', 'noopener')}>
          {published ? hubPasses.openPage : hubPasses.previewPage}
        </MenuItem>
      </Menu>
      {flow.dialog}
    </span>
  );
}
