import React, { useRef, useState } from 'react';
import { Check, Copy, Mail } from 'lucide-react';
import { FaFacebook, FaLinkedin, FaWhatsapp, FaXTwitter } from 'react-icons/fa6';
import { library } from '../copy/library';
import { Button, buttonClass, Field, Input, Tooltip } from '../ui';
import { networkLink, type Network, type SharedImage, shareLink } from './shareLink';

const NETWORKS: ReadonlyArray<[Network, React.ElementType]> = [
  ['X', FaXTwitter], ['Facebook', FaFacebook], ['LinkedIn', FaLinkedin], ['WhatsApp', FaWhatsapp], ['email', Mail],
];

/** The link to an image: copy it, or post it. */
export function ShareOptions({ image }: { image: SharedImage }) {
  const text = library.share;
  const url = shareLink(image);
  const field = useRef<HTMLInputElement>(null);
  const [copy, setCopy] = useState<'idle' | 'done' | 'failed'>('idle');
  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopy('done');
      window.setTimeout(() => setCopy('idle'), 2000);
    } catch {
      setCopy('failed');
      field.current?.select();
    }
  };
  return (
    <div className="space-y-3">
      <Field label={text.link} hideLabel error={copy === 'failed' && text.copyFailed}>
        <Input ref={field} readOnly value={url} onFocus={(event) => event.currentTarget.select()} />
      </Field>
      <Button block variant="solid" onClick={() => void onCopy()}>
        {copy === 'done' ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
        {copy === 'done' ? text.copied : text.copy}
      </Button>
      <p role="status" className="sr-only">{copy === 'done' && text.copied}</p>
      <div className="flex justify-between gap-2 pt-1">
        {NETWORKS.map(([network, Logo]) => {
          const label = network === 'email' ? text.byEmail : text.on(network);
          const elsewhere = network !== 'email' && { target: '_blank', rel: 'noopener noreferrer' };
          return (
            <Tooltip key={network} label={label}>
              <a href={networkLink(network, url)} aria-label={label} {...elsewhere} className={buttonClass({ variant: 'secondary' }, 'flex-1 px-0')}><Logo aria-hidden="true" /></a>
            </Tooltip>
          );
        })}
      </div>
    </div>
  );
}
