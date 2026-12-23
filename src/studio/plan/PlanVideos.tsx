import React from 'react';
import type { ChannelPackagingAuditV2, WatchedVideo } from '../../types/ctr';
import { plan as copy } from '../copy/plan';
import { Thumb } from '../ui';
import { ContrastTable } from './ContrastTable';
import { Evidence, EvidenceList } from './Evidence';
import { isShort, upperFirst, youtubeUrl } from './format';
import { OpenRow, RowThumb } from './OpenRow';
import { pictureOf } from './readNumbers';
import type { PlanModel, ThumbnailStyle } from './readPlan';
import { Point, Section, ShortList } from './Section';
import { usePlan } from './usePlan';

/** What the videos themselves show: findings with their proof, each video watched, the recurring styles. */
export function PlanVideos({ audit }: { audit: ChannelPackagingAuditV2 }) {
  const model = usePlan(audit);
  const { findings, watched, limitations, contrasts, styles } = model;
  if (!findings.length && !watched.length && !contrasts.length && !styles.length) return null;
  return (
    <div className="space-y-10">
      {findings.length > 0 && (
        <Section title={copy.videos.findings}>
          <ul>
            {findings.map((finding) => (
              <OpenRow
                key={finding.headline}
                image={<RowThumb video={model.find(finding.videoIds[0])} />}
                title={finding.headline}
                trailing={finding.confidence === 'clear' ? undefined : copy.videos.oneVideo}
              >
                <p className="text-ui text-st-fg-2">{finding.explanation}</p>
                <dl className="mt-3"><Point label={copy.videos.nextVideo} strong>{finding.action}</Point></dl>
                {finding.evidence.length > 0 && <div className="mt-4"><EvidenceList items={finding.evidence} model={model} /></div>}
              </OpenRow>
            ))}
          </ul>
        </Section>
      )}
      {watched.length > 0 && (
        <Section title={copy.videos.watched} info={[copy.videos.watchedInfo(watched.length), ...limitations].join(' ')}>
          <ShortList limit={6}>{watched.map((video) => <WatchedRow key={video.videoId} watched={video} model={model} />)}</ShortList>
        </Section>
      )}
      {contrasts.length > 0 && <Section title={copy.videos.contrast}><ContrastTable rows={contrasts} /></Section>}
      {styles.length > 0 && (
        <Section title={copy.videos.styles}>
          <ul className="space-y-6">{styles.map((style) => <StyleRow key={style.name} style={style} />)}</ul>
        </Section>
      )}
    </div>
  );
}

function WatchedRow({ watched, model }: { watched: WatchedVideo; model: PlanModel }) {
  const short = watched.kind === 'short';
  const video = model.find(watched.videoId) ?? pictureOf(watched.videoId, short);
  const roles = [short && copy.videos.short, ...watched.roles.map((role) => copy.videos.roles[role])].filter(Boolean).join(', ');
  const own = [watched.ownContributionNote, watched.firstHand].filter(Boolean).join(' ');
  return (
    <OpenRow image={<RowThumb video={video} short={short} />} title={watched.title} trailing={upperFirst(roles)}>
      {watched.summary && <p className="text-ui text-st-fg">{watched.summary}</p>}
      {watched.transcript === 'unavailable' && <p className="mt-2 text-ui-sm text-st-fg-2">{copy.videos.noTranscript}</p>}
      <dl className="mt-3 space-y-3 empty:hidden">
        {watched.hook && <Point label={copy.videos.opening}><Evidence item={watched.hook} model={model} inVideo /></Point>}
        {own && <Point label={copy.videos.own}>{own}</Point>}
      </dl>
    </OpenRow>
  );
}

const StyleRow = ({ style }: { style: ThumbnailStyle }) => (
  <li className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
    <div className="min-w-0 sm:w-64 sm:shrink-0">
      <h3 className="text-ui font-medium text-st-fg">{style.name}</h3>
      <p className="mt-0.5 text-ui-sm text-st-fg-2">{style.description}</p>
    </div>
    <ul className="grid min-w-0 flex-1 grid-cols-3 gap-3 sm:max-w-xl">
      {style.videos.map((video) => (
        <li key={video.videoId}>
          <a href={youtubeUrl(video)} target="_blank" rel="noopener noreferrer" aria-label={copy.watchOn(video.title)} className="block rounded-lg">
            <Thumb src={video.thumbnailUrl} alt={video.title} fit={isShort(video) ? 'contain' : 'cover'} />
          </a>
        </li>
      ))}
    </ul>
  </li>
);
