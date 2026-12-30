import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { useLocation, useParams } from 'react-router-dom';
import { useBusinessCustomer } from '../../../hooks/useCreatorBusiness';
import { plainApiError } from '../../../utils/plainApiError';
import { hubBusiness } from '../../copy/hubBusiness';
import type { CustomerPassOpened, CustomerRow } from '../../../types/creatorBusiness';
import { PageArea } from '../../shell/AppFrame';
import { Avatar, Badge, Button, ButtonLink, cn, CopyField, EmptyState, Figure, Figures, InfoTip, LinkRow, Notice, Page, PageHeader, Panel, Row, Rows, Skeleton } from '../../ui';
import { PASSES_OPEN } from '../nav';
import { Amounts } from './Amounts';
import { ACCESS_LABELS, emailHiddenText, formatCount, formatMinor, formatMoment, formatMomentDate, holdingText, videosOpenedText } from './businessFormat';
import { formatDay } from './businessPeriod';
import { CustomerPurchases } from './CustomerPurchases';
import { Pager } from './Pager';
import { ScopedError, StaleNotice } from './shared';
import { useBusinessScope, type BusinessScope } from './useBusinessScope';

const words = hubBusiness.customer;
const LIST = '/creator-hub/business/customers';
const PURCHASES = 25;

/** Whether the creator may write to them, and to which address. The API decides both. */
function Contact({ customer }: { customer: CustomerRow }) {
  const { accountDeleted, email, canContact, canContactSince } = customer;
  return (
    <Panel title={words.contact} bodyClassName="space-y-4">
      {email && canContact ? <CopyField label={words.email} value={email} />
        : <p className="break-words text-ui text-st-fg">{email ?? emailHiddenText(customer.emailHidden)}</p>}
      {!accountDeleted && (
        <p className="text-ui-sm text-st-fg-2">
          {!canContact ? words.mayNotEmail : canContactSince ? words.mayEmailSince(formatMomentDate(canContactSince)) : words.mayEmail}
        </p>
      )}
    </Panel>
  );
}

function Facts({ customer, oneChannel }: { customer: CustomerRow; oneChannel: boolean }) {
  const { paidToYou } = customer;
  const holding = holdingText(customer);
  const [only] = paidToYou;
  return (
    <Panel bodyClassName="space-y-5">
      <Figures>
        <Figure
          size="lg"
          label={hubBusiness.earnings}
          info={oneChannel ? words.earningsInfoChannel : words.earningsInfo}
          value={paidToYou.length === 1 && !only.amountUnknownPurchases
            ? formatMinor(only.amount, only.currency, only.decimals)
            : <span className="text-heading"><Amounts lines={paidToYou} align="start" /></span>}
        />
      </Figures>
      <Rows>
        <Row label={words.purchases}>{formatCount(customer.purchases)}</Row>
        <Row label={words.passesBought}>{formatCount(customer.passesBought)}</Row>
        <Row label={words.holds}>{holding.main}{holding.note && <span className="block text-ui-xs font-normal text-st-warning-fg">{holding.note}</span>}</Row>
        <Row label={words.firstPurchase}>{formatMoment(customer.firstPurchaseAt)}</Row>
        <Row label={words.lastPurchase}>{formatMoment(customer.lastPurchaseAt)}</Row>
        <Row label={words.cameFrom}>{customer.firstSource.label}</Row>
      </Rows>
    </Panel>
  );
}

/** The first day they opened each pass, and how many videos. Never a time, never how long: that is theirs. */
const Opened = ({ passes, search }: { passes: readonly CustomerPassOpened[]; search: string }) => (
  <Panel title={<span className="flex items-center gap-1.5">{words.opened}<InfoTip label={words.opened}>{words.openedInfo}</InfoTip></span>} bodyClassName="px-2 pb-2 pt-3">
    {passes.length ? (
      <ul>
        {passes.map((pass) => (
          <li key={pass.passId}>
            <LinkRow
              to={`/creator-hub/passes/${encodeURIComponent(pass.passId)}${search}`}
              title={pass.passTitle || hubBusiness.untitledPass}
              detail={(
                <span className="flex flex-wrap gap-x-4">
                  <span>{videosOpenedText(pass.videosOpened, pass.videosInPass)}</span>
                  {pass.firstOpenedDay && <span>{words.firstOpened(formatDay(pass.firstOpenedDay))}</span>}
                  {!pass.hasAccess && <span className="text-st-warning-fg">{words.noAccess}</span>}
                </span>
              )}
            />
          </li>
        ))}
      </ul>
    ) : <p className="px-3 pb-3 text-ui-sm text-st-fg-2">{words.noPass}</p>}
  </Panel>
);

const CustomerSkeleton = () => (
  <div aria-hidden="true">
    <div className="mb-6 flex items-center gap-4"><Skeleton className="size-11 rounded-full" /><Skeleton className="h-7 w-48" /></div>
    <div className="grid gap-6 lg:grid-cols-2"><Skeleton className="h-80 rounded-2xl" /><Skeleton className="h-56 rounded-2xl" /></div>
  </div>
);

function Content({ id, scope }: { id: string | undefined; scope: BusinessScope }) {
  const page = Math.max(1, Number(scope.params.get('page')) || 1);
  const query = useBusinessCustomer(id, { ...scope.apiParams, page, pageSize: PURCHASES });
  const { error, isError, isFetching, isPlaceholderData } = query;
  // While another customer loads, the answer kept on screen is still the last one's.
  const data = query.data?.customer.customerId === id ? query.data : undefined;
  const { channelId } = scope.scope;
  const retry = () => void query.refetch();

  if (!data) {
    if (!isError) return <CustomerSkeleton />;
    if (plainApiError(error).code !== 'CUSTOMER_NOT_FOUND') return <ScopedError error={error} onRetry={retry} retrying={isFetching} scope={scope} what={words.failed} />;
    return (
      <EmptyState
        heading="h1"
        title={channelId === null ? words.notYours : words.notOnChannel}
        action={channelId === null ? <ButtonLink to={`${LIST}${scope.linkSearch()}`}>{words.allCustomers}</ButtonLink> : <Button onClick={() => scope.setChannel(null)}>{hubBusiness.channel.showAll}</Button>}
      />
    );
  }
  const { customer, purchases, purchasesPagination } = data;
  const search = scope.linkSearch();
  return (
    <>
      <PageHeader
        title={(
          <span className="flex items-center gap-4">
            <Avatar name={customer.displayName} className="size-11 text-title" />
            <span className="min-w-0 break-words">{customer.displayName}</span>
            {customer.accessState !== 'active' && <Badge tone="warning">{ACCESS_LABELS[customer.accessState]}</Badge>}
          </span>
        )}
      />
      <div aria-busy={isFetching} className={cn('space-y-6 transition-opacity duration-150', isPlaceholderData && 'opacity-60')}>
        {isError && <StaleNotice onRetry={retry} retrying={isFetching} />}
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <Facts customer={customer} oneChannel={channelId !== null} />
          <div className="space-y-6"><Contact customer={customer} />{!customer.accountDeleted && <Opened passes={data.passes} search={search} />}</div>
        </div>
        <CustomerPurchases
          purchases={purchases}
          search={search}
          pager={purchasesPagination.total > PURCHASES && <Pager {...purchasesPagination} onPage={(next) => scope.update({ page: next > 1 ? next : null })} />}
        />
      </div>
    </>
  );
}

/** One customer: what they earned the creator, what they hold, whether they may be written to, and what they bought. */
export default function CustomerPage() {
  const { customerId } = useParams<{ customerId: string }>();
  const scope = useBusinessScope();
  const from = (useLocation().state as { back?: string } | null)?.back;
  return (
    <PageArea>
      <Page>
        {/* Back to the very list they came from: its search, filters and page. */}
        <ButtonLink variant="ghost" size="sm" className="-ml-2.5 mb-3" to={from ?? `${LIST}${scope.linkSearch()}`}><ArrowLeft aria-hidden="true" />{words.back}</ButtonLink>
        {PASSES_OPEN ? <Content id={customerId} scope={scope} /> : <Notice>{hubBusiness.passesClosed}</Notice>}
      </Page>
    </PageArea>
  );
}
