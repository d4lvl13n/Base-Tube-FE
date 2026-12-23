import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { channel as copy } from '../copy/channel';
import { Button, ButtonLink } from '../ui';

const place = '-ml-2.5 mb-4 coarse:-ml-3';

/** Out of a report. An audit that is still running goes on. */
export const BackToForm = ({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) => (
  <Button variant="ghost" size="sm" className={place} disabled={disabled} onClick={onClick}>
    <ArrowLeft aria-hidden="true" />{copy.report.another}
  </Button>
);

/** Out of the wait, to the other reports. The audit goes on, and its page finds it again. */
export const BackToHistory = () => (
  <ButtonLink variant="ghost" size="sm" className={place} to="/ai-thumbnails/history">
    <ArrowLeft aria-hidden="true" />{copy.report.history}
  </ButtonLink>
);
