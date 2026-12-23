import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAudienceAvailability } from '../../../hooks/useAnalyticsData';
import { hubAnalytics } from '../../copy/hubAnalytics';
import { BarList, type BarRow, Panel } from '../../ui';
import type { Period } from './address';
import { countryLabel, formatCalendarDate, readCount } from './metrics';
import { FailedRequests, Previous, TitleWithInfo } from './parts';
import { statistics } from './queries';

const words = hubAnalytics.audience;
const row = (key: string, label: string, value: number): BarRow => ({ key, label, value, text: hubAnalytics.viewCount(value) });

/** Where people watch from. Drawn only once the server says since when it has counted it. */
export function Places({ channelId, period }: { channelId: string; period: Period }) {
  const { measuredSince } = useAudienceAvailability(channelId);
  const places = useQuery({ ...statistics.places(channelId, period), enabled: measuredSince !== null });
  if (measuredSince === null) return null;
  if (places.isError) return <FailedRequests className="mt-3" requests={[places]}>{words.failedPlaces}</FailedRequests>;

  const { geoDistribution = [], deviceUsage = [], totalViews } = places.data ?? {};
  const countries = geoDistribution.map((place) => row(place.countryCode, countryLabel(place), place.viewCount));
  // The server names five countries and counts them all.
  const others = (readCount(totalViews) ?? 0) - countries.reduce((sum, { value }) => sum + value, 0);
  if (countries.length && others > 0) countries.push(row('others', words.otherCountries, others));
  const devices = deviceUsage.map(({ type, viewCount }) => row(type, type, viewCount));
  if (!countries.length && !devices.length) return null;

  const date = formatCalendarDate(measuredSince);
  const since = date && words.countedSince(date);
  return (
    <Previous shown={places.isPlaceholderData} className="mt-3 grid gap-3 lg:grid-cols-2">
      {countries.length > 0 && <Panel title={<TitleWithInfo title={words.countries}>{since}</TitleWithInfo>}><BarList label={words.countries} rows={countries} /></Panel>}
      {devices.length > 0 && <Panel title={<TitleWithInfo title={words.devices}>{since}</TitleWithInfo>}><BarList label={words.devices} rows={devices} /></Panel>}
    </Previous>
  );
}
