import React from 'react';
import { Check, Download } from 'lucide-react';
import { library } from '../copy/library';
import { Button } from '../ui';

/** The main thing to do with a finished image. */
export function DownloadButton({ status, disabled, onClick }: { status: 'idle' | 'busy' | 'done'; disabled?: boolean; onClick: () => void }) {
  return (
    <Button block variant="solid" disabled={disabled} loading={status === 'busy'} onClick={onClick}>
      {status === 'done' ? <Check aria-hidden="true" /> : <Download aria-hidden="true" />}
      {status === 'done' ? library.image.downloaded : library.image.download}
    </Button>
  );
}
