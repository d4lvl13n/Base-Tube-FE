import React, { useState } from 'react';
import { hubBusiness } from '../../copy/hubBusiness';
import type { PassRow } from '../../../types/creatorBusiness';
import { CopyField, Field, InfoTip, Input, Panel, Select } from '../../ui';
import { ARRIVAL_CLASS } from './BusinessPage';
import { campaignSlug, taggedLink } from './businessFormat';

const words = hubBusiness.sources.tag;

export const TAG_LINKS_ID = 'tag-links';

/** What each place writes in its links, and what the server reads as its source. */
const PLACES = [
  { source: 'youtube', medium: 'video_description' },
  { source: 'instagram', medium: 'social' },
  { source: 'tiktok', medium: 'social' },
  { source: 'x', medium: 'social' },
  { source: 'facebook', medium: 'social' },
  { source: 'newsletter', medium: 'email' },
] as const;

/** Only a pass with a public page has a link to share. */
const hasPage = ({ status }: PassRow) => status === 'on_sale' || status === 'paused' || status === 'sold_out';

/** The same pass link once per place, so that each purchase says which place brought it. */
export function TagLinks({ passes }: { passes: readonly PassRow[] }) {
  const published = passes.filter(hasPage);
  const [passId, setPassId] = useState<string>();
  const [campaign, setCampaign] = useState('');
  const pass = published.find((row) => row.passId === passId) ?? published[0];
  const slug = campaignSlug(campaign);
  return (
    <Panel id={TAG_LINKS_ID} className={ARRIVAL_CLASS} title={<span className="flex items-center gap-1.5">{words.title}<InfoTip label={words.about}>{words.info}</InfoTip></span>}>
      {!pass ? <p className="text-ui-sm text-st-fg-2">{words.noPass}</p> : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            {published.length > 1 && (
              <Field label={words.pass}>
                <Select value={pass.passId} onChange={(event) => setPassId(event.target.value)}>
                  {published.map((row) => <option key={row.passId} value={row.passId}>{row.title || hubBusiness.untitledPass}</option>)}
                </Select>
              </Field>
            )}
            <Field label={words.campaign} info={words.campaignInfo} aside={slug && <span className="text-ui-xs text-st-fg-2">{words.campaignTag(slug)}</span>}>
              <Input value={campaign} maxLength={80} onChange={(event) => setCampaign(event.target.value)} />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {PLACES.map(({ source, medium }) => <CopyField key={source} label={words.places[source]} value={taggedLink(pass.publicUrl, { source, medium, campaign })} />)}
          </div>
        </div>
      )}
    </Panel>
  );
}
