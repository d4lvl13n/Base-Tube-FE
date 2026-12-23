import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Palette, ScanSearch, Share2, Trash2 } from 'lucide-react';
import { OpenThumbnailProject } from '../../components/pages/CTREngine/components/studio/OpenThumbnailProject';
import { downloadGalleryThumbnail } from '../../api/galleryThumbnails';
import { common } from '../copy/common';
import { library } from '../copy/library';
import { Button, ButtonLink, IconButton, Notice, toast } from '../ui';
import { DownloadButton } from './DownloadButton';
import { imageShape, ownWords } from './images';
import { SaveLook } from './SaveLook';
import { ShareOptions } from './ShareOptions';
import { useDownload } from './useDownload';
import type { ImageStep } from './useOpenImage';

const quiet = 'w-full justify-start px-2.5 text-st-fg-2 [&_svg]:shrink-0 [&_svg]:text-st-fg-3';

export interface ImageActionsProps {
  image: { id: string | number; title?: string | null; prompt: string; studio?: boolean; projectId?: string; size?: string; /** Missing for a private image. */ shareUrl?: string | null };
  imageUrl: string;
  /** The account can make projects and styles from it. */
  signedIn: boolean;
  /** Missing when the image belongs to a project. */
  onDelete?: () => Promise<void>;
  step?: ImageStep;
}

/** What a creator does with a finished image: take it, change it, share it, or throw it away. */
export function ImageActions({ image, step: first = 'actions', onDelete, ...rest }: ImageActionsProps) {
  const [step, setStep] = useState(first);
  const panel = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  useEffect(() => { if (moved.current && !panel.current?.contains(document.activeElement)) panel.current?.focus(); }, [step]);
  const go = (next: ImageStep) => { moved.current = true; setStep(next); };
  const text = library.image;
  return (
    <div ref={panel} tabIndex={-1} className="outline-none">
      {step === 'share' ? (
        <Step title={library.share.title} onBack={() => go('actions')}><ShareOptions image={image} /></Step>
      ) : step === 'delete' && onDelete ? (
        <Step title={text.deleteTitle} onBack={() => go('actions')}><DeleteImage onDelete={onDelete} /></Step>
      ) : step === 'look' ? (
        <Step title={library.look.title} onBack={() => go('actions')}><SaveLook imageUrl={rest.imageUrl} onDone={() => go('actions')} /></Step>
      ) : (
        <Actions image={image} onDelete={onDelete} onStep={go} {...rest} />
      )}
    </div>
  );
}

function Actions({ image, imageUrl, signedIn, onDelete, onStep }: Omit<ImageActionsProps, 'step'> & { onStep: (step: ImageStep) => void }) {
  const text = library.image;
  const { status, failure, start } = useDownload();
  return (
    <>
      <div className="grid gap-2 sm:grid-flow-row-dense sm:grid-cols-2 lg:grid-cols-1">
        <DownloadButton status={status} onClick={() => void start(() => downloadGalleryThumbnail(image.id, image.title || ownWords(image)))} />
        {Boolean(failure) && <Notice tone="danger" className="col-span-full">{text.downloadFailed}</Notice>}
        {signedIn && <OpenThumbnailProject thumbnailId={image.id} prompt={image.prompt} title={image.title || ownWords(image)} shape={imageShape(image.size)} studio={image.studio} projectId={image.projectId} />}
      </div>
      <div className="mt-4 grid grid-cols-2 lg:grid-cols-1 lg:gap-0.5">
        {image.shareUrl && <Button variant="ghost" className={quiet} onClick={() => onStep('share')}><Share2 aria-hidden="true" />{text.share}</Button>}
        <ButtonLink variant="ghost" className={quiet} to={`/ai-thumbnails/audit?url=${encodeURIComponent(imageUrl)}`}><ScanSearch aria-hidden="true" />{text.audit}</ButtonLink>
        {/* A look is kept from an image made by the Studio, not from a composition. */}
        {signedIn && !image.projectId && <Button variant="ghost" className={quiet} onClick={() => onStep('look')}><Palette aria-hidden="true" />{library.look.title}</Button>}
        {onDelete && <Button variant="ghost" className={quiet} onClick={() => onStep('delete')}><Trash2 aria-hidden="true" />{text.delete}</Button>}
      </div>
    </>
  );
}

function DeleteImage({ onDelete }: { onDelete: () => Promise<void> }) {
  const text = library.image;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const remove = async () => {
    setBusy(true);
    setError(null);
    try {
      await onDelete();
      toast.success(text.deleted);
    } catch (failure) {
      const message = (failure as { response?: { data?: { error?: { message?: unknown } } } })?.response?.data?.error?.message;
      setError(typeof message === 'string' && message ? message : text.deleteFailed);
      setBusy(false);
    }
  };
  return (
    <div className="space-y-4">
      <p className="text-st-fg-2">{text.deleteWarning}</p>
      {error && <Notice tone="danger">{error}</Notice>}
      <Button block variant="danger" loading={busy} onClick={() => void remove()}>{text.deleteConfirm}</Button>
    </div>
  );
}

/** One short task in the place of the actions, never a dialog over the image. */
function Step({ title, onBack, children }: { title: string; onBack: () => void; children: React.ReactNode }) {
  return (
    <section aria-label={title}>
      <div className="mb-4 flex items-center gap-1.5">
        <IconButton size="sm" label={common.back} tooltip={false} className="-ml-2" onClick={onBack}><ArrowLeft aria-hidden="true" /></IconButton>
        <h3 className="font-medium text-st-fg">{title}</h3>
      </div>
      {children}
    </section>
  );
}
