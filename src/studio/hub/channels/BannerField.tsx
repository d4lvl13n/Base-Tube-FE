import React, { useEffect, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { hubChannels } from '../../copy/hubChannels';
import { ImageTile } from '../../settings/ImageTile';
import { bannerProblem } from './channelForm';
import type { ChannelForm } from './useChannelForm';

const text = hubChannels.fields;

/** The address of a chosen file, for as long as it is on screen. */
function usePreview(file: File | null): string | undefined {
  const [preview, setPreview] = useState<{ file: File; url: string }>();
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview({ file, url });
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return preview && preview.file === file ? preview.url : undefined;
}

/** The wide image at the top of the channel. A saved one can be replaced, not removed. */
export function BannerField({ form, saved }: { form: ChannelForm; saved?: string }) {
  const file = form.values.channel_image;
  const preview = usePreview(file);
  const error = form.errors.channel_image;
  const choose = (chosen: File) => {
    const problem = bannerProblem(chosen);
    if (problem) form.flag({ channel_image: problem });
    else form.set({ channel_image: chosen });
  };
  return (
    <div>
      <ImageTile
        label={text.banner}
        info={text.bannerInfo}
        action={text.bannerAdd}
        icon={<ImagePlus aria-hidden="true" />}
        filled={Boolean(file || saved)}
        src={file ? preview : saved}
        loading={Boolean(file) && !preview}
        disabled={form.busy}
        invalid={Boolean(error)}
        onFile={choose}
        onRemove={file ? () => form.set({ channel_image: null }) : undefined}
        removeLabel={text.bannerRemove}
        frameClassName="aspect-[4/1] min-h-20"
      />
      {error && <p role="alert" className="mt-1.5 text-ui-xs text-st-danger-fg">{error}</p>}
    </div>
  );
}
