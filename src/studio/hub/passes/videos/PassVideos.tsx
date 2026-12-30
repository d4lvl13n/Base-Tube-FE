import React, { useMemo, useState } from 'react';
import { useCheckPassVideo, useCreatorPassVideos, usePassVideoWatch } from '../../../../hooks/useCreatorBusiness';
import { useArrange, useDescribePassVideo, useOrderPassVideos } from '../../../../hooks/usePassSpaceCreator';
import type { CreatorPassVideo, PassVideoStat } from '../../../../types/creatorBusiness';
import type { Pass } from '../../../../types/pass';
import { hubPasses } from '../../../copy/hubPasses';
import { shortDay } from '../../../time';
import { Button, EmptyState, InfoTip, LoadError, Panel, toast } from '../../../ui';
import { hubError } from '../../hubError';
import { ARRIVAL_CLASS } from '../../business/BusinessPage';
import { orderRefusal, placeOf } from '../order';
import { AddVideos } from './AddVideos';
import { RemoveVideo } from './RemoveVideo';
import { ReplaceVideo } from './ReplaceVideo';
import { videoLines, VideoTable, type VideoLine } from './VideoTable';
import { youtubeIdOf } from './youtube';

const words = hubPasses.videos;

/** The links that say "Fix the videos" end here. */
export const VIDEOS_ID = 'pass-videos';

export interface PassVideosProps {
  pass: Pass;
  /** The channel of a pass that sells: its plays are read. */
  channelId?: number;
  /** Who opened each video. Missing when it could not be read. */
  stats?: readonly PassVideoStat[];
}

/** The videos of the pass: whether each one can be sold, who watched it, and how to change them. */
export function PassVideos({ pass, channelId, stats }: PassVideosProps) {
  const list = useCreatorPassVideos(pass.id);
  const watch = usePassVideoWatch(channelId, { period: 'all', passId: pass.id });
  const { mutateAsync: check } = useCheckPassVideo();
  const [adding, setAdding] = useState(false);
  const [checking, setChecking] = useState<string>();
  const [replacing, setReplacing] = useState<VideoLine>();
  const [removing, setRemoving] = useState<VideoLine>();
  /** Read aloud: where the video that was moved is now. */
  const [moved, setMoved] = useState('');

  const holders = list.data?.buyersWithAccess;
  const known = videoLines(list.data?.videos, pass.videos ?? []);
  const { mutateAsync: saveOrder } = useOrderPassVideos(pass.id);
  const { mutateAsync: describe } = useDescribePassVideo(pass.id);
  const { arranged: lines, move } = useArrange(known, ({ id }) => id, saveOrder, (error) => { setMoved(''); toast.error(orderRefusal(error)); });
  const taken = new Set(lines.flatMap((line) => youtubeIdOf(line.thumbnail) ?? []));
  const opened = useMemo(() => stats && new Map(stats.map((stat) => [stat.videoId, stat])), [stats]);
  const plays = useMemo(() => watch.data && new Map(watch.data.videos.map((row) => [row.passVideoId, row])), [watch.data]);

  const onMove = (line: VideoLine, by: -1 | 1) => { move(line.id, by); setMoved(placeOf(line.title, lines.indexOf(line) + by, lines.length)); };
  const onCheck = async ({ videoId }: CreatorPassVideo) => {
    setChecking(videoId);
    try {
      const { outcome, video } = await check({ passId: pass.id, videoId });
      if (video.problem && (outcome === 'ok' || outcome === 'problem')) toast.warning(words.problems[video.problem]);
      else (outcome === 'ok' ? toast.success : toast.info)(words.answers[outcome]);
    } catch (error) {
      toast.error(hubError(error, words.checkFailed));
    }
    setChecking(undefined);
  };

  const missing = [list, watch].find((query) => query.isError && !query.data);
  const about = [
    words.info.promise,
    opened && words.info.opened,
    plays && words.info.finished,
    (opened || plays) && words.info.own,
    watch.data && words.info.average(watch.data.minBuyersForAverages),
    watch.data?.measuredSince && words.info.since(shortDay(watch.data.measuredSince)),
  ].filter((line): line is string => Boolean(line));

  return (
    <Panel
      id={VIDEOS_ID}
      className={ARRIVAL_CLASS}
      title={<span className="flex items-center gap-1.5">{words.title}{about.length > 0 && <InfoTip label={words.title}><span className="flex flex-col gap-2">{about.map((line) => <span key={line}>{line}</span>)}</span></InfoTip>}</span>}
      actions={lines.length > 0 && <Button size="sm" onClick={() => setAdding(true)}>{hubPasses.add.open}</Button>}
    >
      {/* One at a time: when both fail, it is the same connection. */}
      {missing && <LoadError className="mb-4" retrying={missing.isFetching} onRetry={() => void missing.refetch()}>{missing === list ? words.failed : words.failedPlays}</LoadError>}
      {lines.length > 0
        ? <VideoTable lines={lines} opened={opened} plays={plays} checking={checking} onCheck={(video) => void onCheck(video)} onReplace={setReplacing} onRemove={setRemoving} onMove={onMove} onDescribe={(line, description) => describe({ videoId: line.id, description })} />
        : <EmptyState className="py-10" title={words.empty} action={<Button onClick={() => setAdding(true)}>{hubPasses.add.open}</Button>} />}

      <p role="status" className="sr-only">{moved}</p>

      <AddVideos open={adding} onClose={() => setAdding(false)} passId={pass.id} holders={holders} taken={taken} />
      {replacing && <ReplaceVideo passId={pass.id} video={{ videoId: replacing.id, title: replacing.title }} taken={taken} onClose={() => setReplacing(undefined)} />}
      {removing && holders !== undefined && (
        <RemoveVideo
          passId={pass.id}
          video={{ videoId: removing.id, title: removing.title }}
          holders={holders}
          onClose={() => setRemoving(undefined)}
          onReplace={removing.own?.problem && removing.own.canReplace ? () => { setRemoving(undefined); setReplacing(removing); } : undefined}
        />
      )}
    </Panel>
  );
}
