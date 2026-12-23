import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { loadStudioCreateDraft } from '../../../utils/studioDraft';
import { PlanNext, PlanNumbers, PlanPeers, PlanVideos } from '..';
jest.mock('../../../hooks/useStudioAccount', () => ({ useStudioAccount: () => 'clerk:qa' }));

/** The four parts together: a fact that one part shows is not repeated by another. */
const show = (audit: any, extra?: React.ReactNode) => render(
  <MemoryRouter><PlanNext audit={audit} /><PlanVideos audit={audit} /><PlanNumbers audit={audit} /><PlanPeers audit={audit} />{extra}</MemoryRouter>,
);
/** Thumbnails that only repeat the text next to them are decorative: they are found by their source. */
const pictures = (src: string) => Array.from(document.querySelectorAll('img')).filter((image) => image.getAttribute('src')?.endsWith(src));
const section = (name: string) => screen.getByRole('heading', { level: 2, name }).closest('section')!;

it('does not present an arbitrary family example as a proposed test variant', () => {
  const usual = { videoId: 'three-panels', title: 'Usual three panels', thumbnailUrl: '/usual.jpg', views: 25000 };
  const standout = { videoId: 'map', title: 'Standout map', thumbnailUrl: '/map.jpg', views: 770000 };
  const audit: any = { perVideo: [usual, standout], reviewQueue: { medianViews: 25000 }, swipeFile: { examples: [] }, comparativeSummary: { standoutVideoId: 'map', contrasts: [{ dimension: 'Layout', exampleVideoId: 'three-panels', exampleFact: 'Three panels', standoutFact: 'A map', standoutVideoId: 'map' }] } };
  const plan: any = { diagnosis: 'Compare the layouts.', families: [{ name: 'Three panels', description: 'Recurring layout', evidence: [{ videoId: 'three-panels', observationIndex: 0 }] }], ideas: [], test: 'Try both on the same future video.', testCurrent: 'Two scenes with a face.', testNew: 'A single map and route.' };
  show({ ...audit, publicReview: { creatorPlan: plan } });
  const testSection = section('Test on one video');
  expect(within(testSection).getByText('Two scenes with a face.')).toBeVisible();
  expect(within(testSection).getByText('A single map and route.')).toBeVisible();
  expect(testSection.querySelector('img')).toBeNull();
  // Real source thumbnails remain in the evidence comparison and families.
  expect(pictures('/usual.jpg')).toHaveLength(2);
  expect(pictures('/map.jpg')).toHaveLength(1);
});

it('shows what the channel is about and its best video for an audit without a plan', () => {
  const videos = [
    { videoId: 'a', title: 'Usual review', thumbnailUrl: '/a.jpg', views: 30000 },
    { videoId: 'b', title: 'Most viewed review', thumbnailUrl: '/b.jpg', views: 60000 },
    { videoId: 'c', title: 'Small news', thumbnailUrl: '/c.jpg', views: 10000 },
  ];
  const audit: any = {
    channel: { title: 'Mag', subscribers: 427000, videosAnalyzed: 3 },
    positioning: 'Mag covers French gaming news.',
    headline: 'Titles name the game, thumbnails show a verdict.',
    perVideo: videos,
    reviewQueue: { medianViews: 30000 },
    swipeFile: { examples: [] },
  };
  show(audit);
  expect(screen.getByText('Mag covers French gaming news.')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /2× your usual views Most viewed review 60K views/ })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Your usual video Usual review 30K views/ })).toBeInTheDocument();
  expect(screen.queryByText(/broke out/)).not.toBeInTheDocument();
});

it('leads with formats, findings and views per month when the backend sends them', () => {
  const v = (videoId: string, title: string, views: number, viewsPerMonth: number, publishedAt: string) =>
    ({ videoId, title, views, viewsPerMonth, publishedAt, thumbnailUrl: `/${videoId}.jpg`, videoUrl: '', observed: [], hypothesis: '', experimentId: null });
  const gta = v('gta', 'GTA 6 Is Secretly Red Dead 3', 1407, 740.8, '2026-08-31T19:34:03Z');
  const guide = v('guide', 'How to Beat Daidara', 30, 19.7, '2026-09-12T07:55:41Z');
  const skull = v('skull', 'Is Skull and Bones the Next Big Pirate Adventure?', 8091, 235.9, '2023-12-19T00:00:00Z');
  const group = (key: string, label: string, count: number, medianViews: number, medianViewsPerMonth: number, bestVideoId: string) =>
    ({ key, label, count, datedCount: count, videoIds: [], medianViews, medianViewsPerMonth, minViews: 1, maxViews: 2, bestVideoId });
  const audit: any = {
    channel: { title: 'FinalBoss', subscribers: 1000, videosAnalyzed: 30 },
    positioning: 'Guides: 4 videos with a median of 33 views.',
    headline: 'Guides: 4 videos with a median of 33 views.',
    perVideo: [guide, gta, skull],
    reviewQueue: { medianViews: 484, basis: 'views_per_month', medianViewsPerMonth: 19.7, usualVideoId: 'guide', standoutVideoId: 'gta', high: [], low: [] },
    swipeFile: { examples: [] },
    publicResearch: {
      statistics: {
        version: '1', asOf: '2026-10-28T15:01:48Z', medianViews: 484, medianViewsPerMonth: 19.7, usualVideoId: 'guide', standoutVideoId: 'gta',
        formats: [
          group('gameplay_replay', 'Gameplay replays', 4, 72, 1.96, 'guide'),
          group('one_game_preview_opinion', 'One-game previews/opinions', 5, 1407, 141.33, 'gta'),
          group('review', 'Reviews', 1, 963, 27.1, 'skull'),
        ],
        publicationYears: [], sample: { datedCount: 27, undatedVideoIds: [], spanMonths: 35.4, maxUploadGapMonths: 18.8, flags: [] },
      },
    },
    publicReview: {
      findings: [
        { headline: 'Guides: 4 videos with a median of 33 views.', detail: 'Gameplay replays: 58 to 83 lifetime views, median 72 views. Reviews: 963 to 963 lifetime views.', videoIds: ['a', 'b', 'c', 'd', 'e'], action: 'For the next video, develop a one-game opinion.' },
        { headline: '“GTA 6 Is Secretly Red Dead 3” averages 740.8 views per month.', detail: 'The lifetime-view leader, “Is Skull and Bones the Next Big Pirate Adventure? Exclusive Beta Insight”, has 8091 views. It averages 235.9 views per month.', videoIds: ['gta', 'guide', 'skull'], action: 'Compare their subject and format.' },
      ],
    },
  };
  show(audit);
  expect(screen.getByText('Your one-game previews/opinions get 141 views a month. Your gameplay replays get 2.')).toBeInTheDocument();
  // 740.8 views a month against a median of 19.7.
  expect(screen.getByRole('link', { name: /38× your usual views a month GTA 6 Is Secretly Red Dead 3 741 views a month/ })).toBeInTheDocument();
  expect(section('What your numbers show').querySelectorAll('details')).toHaveLength(2);
  const table = screen.getByRole('table', { name: 'Views by format' });
  expect(within(table).getByText('One-game previews/opinions')).toBeInTheDocument();
  expect(within(table).getByRole('row', { name: /One-game previews\/opinions 141 1.4K/ })).toBeInTheDocument();
  // A median of one video is hardly one, and the table says so.
  expect(within(table).getByRole('row', { name: /Reviews Only 1 video 27.1 963/ })).toBeInTheDocument();
  // Sentences already in the format table are not repeated under the finding.
  expect(screen.queryByText(/Gameplay replays: 58 to 83/)).not.toBeInTheDocument();
  expect(screen.getByText('The lifetime-view leader, “Is Skull and Bones the Next Big Pirate Adventure? Exclusive Beta Insight”, has 8091 views.')).toBeInTheDocument();
  expect(screen.getByText('Develop a one-game opinion.')).toBeInTheDocument();
  // The positioning repeated as headline is not shown twice.
  expect(screen.queryAllByText('Guides: 4 videos with a median of 33 views.')).toHaveLength(1);
});

it('shows what we saw in the videos, with quotes linked to their moment', () => {
  const quote = { id: 'gta:0', videoId: 'gta', kind: 'quote', quote: "I don't think Rockstar is making a bigger GTA 5", atSeconds: 3.4, note: 'A thesis in the first sentence.' };
  const frame = { id: 'gta:1', videoId: 'gta', kind: 'frame', atSeconds: 65, image: 'data:image/jpeg;base64,AAAA', note: 'Trailer footage with the channel mark.' };
  const audit: any = {
    channel: { title: 'FinalBoss', subscribers: 1000, videosAnalyzed: 30 },
    positioning: 'FinalBoss covers games.',
    headline: '',
    perVideo: [{ videoId: 'gta', title: 'GTA 6 Is Secretly Red Dead 3', views: 1407, thumbnailUrl: '/gta.jpg', videoUrl: '', observed: [], hypothesis: '', experimentId: null }],
    reviewQueue: { medianViews: 484, high: [], low: [] },
    swipeFile: { examples: [] },
    channelUnderstanding: {
      version: '1',
      generatedAt: '2026-10-28T18:00:00Z',
      limitations: ['No transcript for "Ryu vs Ken"; it was read from its frames only.'],
      findings: [
        { headline: 'Your fastest videos open on your own verdict.', explanation: 'The GTA 6 video states its thesis at once.', confidence: 'clear', action: 'Open on your verdict.', videoIds: ['gta'], evidence: [quote, frame] },
      ],
      videos: [
        { videoId: 'gta', title: 'GTA 6 Is Secretly Red Dead 3', views: 1407, viewsPerMonth: 740.8, publishedAt: '2026-08-31T19:34:03Z', durationSeconds: 582, roles: ['fastest'], transcript: 'read', framesSeen: 27, format: 'Opinion on an upcoming game', summary: 'An argument about GTA 6.', hook: quote, ownContribution: 'own_voice_over_other_footage', ownContributionNote: 'Own voice over trailer footage.', firstHand: null, delivery: 'Voice, no face.', evidence: [quote, frame] },
      ],
    },
  };
  show(audit);
  const findings = section('What we saw in your videos');
  expect(within(findings).getByText('Your fastest videos open on your own verdict.')).toBeInTheDocument();
  // Several videos is the normal case; only a finding from one video says so.
  expect(screen.queryByText('Seen in one video')).not.toBeInTheDocument();
  const said = within(findings).getByRole('link', { name: /0:03 “I don't think Rockstar is making a bigger GTA 5”/ });
  expect(said).toHaveAttribute('href', 'https://www.youtube.com/watch?v=gta&t=3s');
  const seen = within(findings).getByRole('link', { name: /1:05 Trailer footage with the channel mark\./ });
  expect(seen.querySelector('img')).toHaveAttribute('src', 'data:image/jpeg;base64,AAAA');
  const watched = section('Videos we watched');
  expect(within(watched).getByText('How it opens')).toBeInTheDocument();
  expect(within(watched).getByText('Own voice over trailer footage.')).toBeInTheDocument();
  fireEvent.click(within(watched).getByRole('button', { name: 'About videos we watched' }));
  expect(screen.getByText(/read from its frames only/)).toBeInTheDocument();
});

it('puts Shorts and long videos side by side, never in one median', () => {
  const group = (videos: any[], medianViews: number, medianViewsPerMonth: number, standoutVideoId: string) =>
    ({ version: '1', asOf: '2026-10-28', videos, formats: [], publicationYears: [], medianViews, medianViewsPerMonth, usualVideoId: null, standoutVideoId, sample: { datedCount: videos.length, undatedVideoIds: [], spanMonths: null, maxUploadGapMonths: null, flags: [] } });
  const longVideos = [{ videoId: 'gta', title: 'GTA 6 Is Secretly Red Dead 3', views: 1407, publishedAt: '2026-08-31T00:00:00Z', monthsOnline: 2, viewsPerMonth: 740.8, format: 'one_game_preview_opinion' }];
  const shortVideos = [{ videoId: 'discsShort1', title: 'The father of PlayStation is fine with Sony killing discs', views: 33000, publishedAt: '2026-09-01T00:00:00Z', monthsOnline: 1.9, viewsPerMonth: 17368, format: 'news' }];
  const audit: any = {
    channel: { title: 'FinalBoss', subscribers: 1000, videosAnalyzed: 30 },
    positioning: '', headline: '',
    perVideo: [{ videoId: 'gta', title: 'GTA 6 Is Secretly Red Dead 3', views: 1407, thumbnailUrl: '/gta.jpg', videoUrl: '', observed: [], hypothesis: '', experimentId: null }],
    reviewQueue: { medianViews: 484, high: [], low: [] },
    swipeFile: { examples: [] },
    publicResearch: { statistics: group(longVideos, 484, 24.7, 'gta'), shorts: { totalCount: null, statistics: group(shortVideos, 1000, 1050, 'discsShort1') } },
    channelUnderstanding: { version: '1', generatedAt: '', limitations: [], findings: [], videos: [
      { videoId: 'discsShort1', kind: 'short', title: 'The father of PlayStation is fine with Sony killing discs', views: 33000, viewsPerMonth: 17368, publishedAt: '2026-09-01T00:00:00Z', durationSeconds: 50, roles: ['most_viewed'], transcript: 'read', framesSeen: 9, format: 'news', summary: '', hook: null, ownContribution: 'own_voice_and_opinion', ownContributionNote: '', firstHand: null, delivery: '', evidence: [] },
      { videoId: 'gta', kind: 'long', title: 'GTA 6 Is Secretly Red Dead 3', views: 1407, viewsPerMonth: 740.8, publishedAt: '2026-08-31T00:00:00Z', durationSeconds: 582, roles: ['fastest'], transcript: 'read', framesSeen: 27, format: 'opinion', summary: '', hook: null, ownContribution: 'own_voice_and_opinion', ownContributionNote: '', firstHand: null, delivery: '', evidence: [] },
    ] },
  };
  show(audit);
  expect(screen.getByText('Your Shorts get 1,050 views a month. Your long videos get 24.7.')).toBeInTheDocument();
  const table = screen.getByRole('table', { name: 'Views by format' });
  expect(within(table).getByRole('row', { name: /Shorts Only 1 video 1,050 1K/ })).toBeInTheDocument();
  expect(within(table).getByRole('row', { name: /Long videos Only 1 video 24.7 484/ })).toBeInTheDocument();
  expect(within(section('Videos we watched')).getByText('Short, most viewed')).toBeInTheDocument();
  const shortLink = screen.getAllByRole('link').find((a) => a.getAttribute('href')?.includes('/shorts/discsShort1'));
  expect(shortLink).toBeTruthy();
});

it('leads with precise moves, including a creator of the same size, and drops thumbnail sections', () => {
  const quote = { id: 'gta:0', videoId: 'gta', kind: 'quote', quote: 'The showcase proved the world.', atSeconds: 514, note: 'verdict' };
  const audit: any = {
    channel: { title: 'FinalBoss', subscribers: 1020, videosAnalyzed: 30 },
    positioning: '', headline: '',
    perVideo: [
      { videoId: 'gta', title: 'GTA 6 Is Secretly Red Dead 3', views: 1407, thumbnailUrl: '/gta.jpg', videoUrl: '', observed: [], hypothesis: '', experimentId: null },
      { videoId: 'ifuu', title: 'How to Beat Ifuu', views: 17, thumbnailUrl: '/ifuu.jpg', videoUrl: '', observed: [], hypothesis: '', experimentId: null },
    ],
    reviewQueue: { medianViews: 484, high: [], low: [] },
    swipeFile: { examples: [] },
    experiments: [{ id: 'e1', title: 'T', hypothesis: 'h', variantBrief: { thumbnail: 'A new thumbnail brief.' }, method: 'm', priority: 1, videoIds: ['gta'] }],
    channelUnderstanding: {
      version: '1', generatedAt: '', limitations: [], videos: [], findings: [],
      peers: [{ videoId: 'peer1', title: 'How to Beat Ifuu & Burai on CARNAGE | Full Breakdown', url: 'https://www.youtube.com/watch?v=peer1', thumbnailUrl: '/peer.jpg', channelId: 'UCp', channelTitle: 'tateyou', channelSubscribers: 3570, views: 5118, durationSeconds: 374, publishedText: '1 month ago', yourVideoIds: ['ifuu'], yourMedianViews: 30, multiple: 171, channelRecent: [{ title: 'How to Beat Yoshitsune on CARNAGE with ZERO skill', views: 120000, url: 'u1' }], channelRecentMedianViews: 15500 }],
      recommendations: [
        { kind: 'peer', title: 'Rework the next Onimusha guide as a difficulty-specific breakdown.', why: 'tateyou got 5118 views on the same boss.', how: 'Name the difficulty in the title.', videoIds: ['ifuu'], evidence: [], peerVideoId: 'peer1' },
        { kind: 'hooks', title: 'Open on your verdict.', why: 'Your fastest video opens on a thesis.', how: 'Say it in the first sentence.', videoIds: ['gta'], evidence: [quote] },
      ],
    },
  };
  show(audit);
  // The first move leads the page; the others open from a row.
  const lead = section('For your next upload');
  expect(within(lead).getByRole('heading', { name: 'Rework the next Onimusha guide as a difficulty-specific breakdown.' })).toBeInTheDocument();
  expect(within(lead).getByRole('link', { name: /171× your usual views on this topic .* tateyou 3.6K subscribers 5.1K views/ })).toHaveAttribute('href', 'https://www.youtube.com/watch?v=peer1');
  expect(within(lead).getByText('Your usual views on this topic: 30')).toBeInTheDocument();
  expect(within(lead).getByRole('link', { name: /How to Beat Yoshitsune on CARNAGE with ZERO skill 120K views/ })).toBeInTheDocument();
  const others = section('More to try');
  expect(within(others).getByText('Open on your verdict.')).toBeInTheDocument();
  expect(within(others).getByRole('link', { name: /8:34 “The showcase proved the world\.”/ })).toBeInTheDocument();
  expect(screen.queryByText('A new thumbnail brief.')).not.toBeInTheDocument();
});

it("uses the channel's own formats for the headline and the table", () => {
  const g = (key: string, label: string, count: number, medianViews: number, medianViewsPerMonth: number) =>
    ({ key, label, count, datedCount: count, videoIds: [], medianViews, medianViewsPerMonth, minViews: 1, maxViews: 2, bestVideoId: null });
  const audit: any = {
    channel: { title: 'Réflexion JV', subscribers: 956, videosAnalyzed: 30 }, positioning: '', headline: '',
    perVideo: [], reviewQueue: { medianViews: 800, high: [], low: [] }, swipeFile: { examples: [] },
    publicResearch: { statistics: { version: '1', asOf: '', videos: [], formats: [g('unknown', 'Unclassified videos', 30, 869, 26)], publicationYears: [], medianViews: 869, medianViewsPerMonth: 26, usualVideoId: null, standoutVideoId: null, sample: { datedCount: 30, undatedVideoIds: [], spanMonths: null, maxUploadGapMonths: null, flags: [] } } },
    channelUnderstanding: { version: '1', generatedAt: '', limitations: [], videos: [], findings: [], formats: [g('rants', 'Rants', 4, 3500, 120), g('game reviews', 'Game reviews', 20, 700, 18), g('other uploads', 'Other uploads', 6, 300, 5)] },
  };
  show(audit);
  expect(screen.getByText('Your rants get 120 views a month. Your game reviews get 18.')).toBeInTheDocument();
  const table = screen.getByRole('table', { name: 'Views by format' });
  expect(within(table).getByText('Rants')).toBeInTheDocument();
  expect(within(table).queryByText('Unclassified videos')).not.toBeInTheDocument();
});

it('never presents 32 views against 14 as a breakout', () => {
  const vid = (videoId: string, views: number, viewsPerMonth: number) =>
    ({ videoId, title: `Aerial ${videoId}`, views, viewsPerMonth, publishedAt: '2026-06-01T00:00:00Z', thumbnailUrl: `/${videoId}.jpg`, videoUrl: '', observed: [], hypothesis: '', experimentId: null });
  const videos = [vid('dubai', 32, 32), vid('ph', 25, 13.4), vid('amalfi', 5, 5)];
  const audit: any = {
    channel: { title: 'Amazing Aerial TV', subscribers: 10, videosAnalyzed: 3 },
    positioning: '“Dubai” averages 32 views per month; the sample median is 14.1 views per month.', headline: '',
    perVideo: videos,
    reviewQueue: { medianViews: 21, basis: 'views_per_month', medianViewsPerMonth: 14.1, usualVideoId: 'ph', standoutVideoId: 'dubai', high: [], low: [] },
    swipeFile: { examples: [] },
    publicResearch: { statistics: { version: '1', asOf: '', videos, formats: [], publicationYears: [], medianViews: 21, medianViewsPerMonth: 14.1, usualVideoId: 'ph', standoutVideoId: 'dubai', sample: { datedCount: 3, undatedVideoIds: [], spanMonths: null, maxUploadGapMonths: null, flags: [] } } },
  };
  show(audit);
  expect(screen.getByText('Your videos get 5 to 32 views. That is too few to tell which ones work better yet.')).toBeInTheDocument();
  expect(screen.queryByText(/broke out/)).not.toBeInTheDocument();
  expect(screen.queryByText(/\d×/)).not.toBeInTheDocument();
  expect(screen.queryByText('Your usual video')).not.toBeInTheDocument();
});

it('leads with one video idea and starts it in the Studio, the others open from a row', () => {
  const Where = () => <output>{useLocation().pathname + useLocation().search}</output>;
  const audit: any = {
    perVideo: [{ videoId: 'a', title: 'Fastest video', thumbnailUrl: '/a.jpg', views: 900 }], reviewQueue: { medianViews: 800 }, swipeFile: { examples: [] },
    publicReview: { creatorPlan: { diagnosis: 'Prices win.', families: [], test: '', ideas: [
      { title: '$3 Ramen vs $300 Ramen', thumbnailBrief: 'Two bowls.', rationale: 'It repeats your fastest video.', evidenceVideoIds: ['gone', 'a'] },
      { title: 'Second idea', thumbnailBrief: 'One bowl.', rationale: 'A smaller step.', evidenceVideoIds: [] },
    ] } },
  };
  show(audit, <Where />);
  const lead = section('Your next video');
  expect(within(lead).getByRole('heading', { name: '$3 Ramen vs $300 Ramen' })).toBeInTheDocument();
  expect(within(lead).getByText('Based on “Fastest video”')).toBeInTheDocument();
  expect(within(section('More video ideas')).getByText('Second idea')).toBeInTheDocument();
  fireEvent.click(within(lead).getByRole('button', { name: 'Create this thumbnail' }));
  expect(screen.getByRole('status')).toHaveTextContent('/ai-thumbnails/generate');
  expect(loadStudioCreateDraft('clerk:qa')?.brief).toMatchObject({ videoTitle: '$3 Ramen vs $300 Ramen', visualDirection: 'Two bowls.' });
});
