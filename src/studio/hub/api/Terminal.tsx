import React from 'react';
import { ExternalLink } from 'lucide-react';
import { hubApi } from '../../copy/hubApi';
import { buttonClass, CopyField, InfoTip, Panel } from '../../ui';
import { ADD_COMMAND, API_ADDRESS, SIGN_IN_COMMAND, SKILL_URL } from './addresses';

const words = hubApi.terminal;

/** The two commands that add a video with a key, and the address a developer needs. */
export function Terminal() {
  return (
    <Panel
      title={<span className="flex items-center gap-1.5">{words.title}<InfoTip label={words.title}>{words.info}</InfoTip></span>}
      actions={SKILL_URL && <a href={SKILL_URL} target="_blank" rel="noopener noreferrer" className={buttonClass({ variant: 'ghost', size: 'sm' })}>{words.skill}<ExternalLink aria-hidden="true" /></a>}
      bodyClassName="space-y-4"
    >
      <CopyField mono label={words.signIn} info={words.signInInfo} value={SIGN_IN_COMMAND} />
      <CopyField mono label={words.add} info={words.addInfo} value={ADD_COMMAND} />
      <CopyField mono label={words.address} value={API_ADDRESS} />
    </Panel>
  );
}
