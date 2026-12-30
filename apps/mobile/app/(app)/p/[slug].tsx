import React, { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as WebBrowser from 'expo-web-browser';
import { Feather } from '@expo/vector-icons';
import { useMutation, useQuery } from '@tanstack/react-query';
import { isTieredPricing, type Pass } from '@basetube/api';
import { useWhenSignedIn } from '../../../src/auth/session';
import { WEB_URL } from '../../../src/config';
import { copy } from '../../../src/copy';
import { api } from '../../../src/lib/client';
import { formatPrice, plainText } from '../../../src/lib/format';
import { passesOnly } from '../../../src/passes/PassesOnly';
import { PassVideoRow } from '../../../src/passes/PassVideoRow';
import { creatorOf } from '../../../src/site/PassTile';
import { Rising } from '../../../src/site/Rising';
import { colors, GUTTER, hairline } from '../../../src/theme';
import { Button, FloatingBack, LoadError, Picture, Shade, Skeleton, StatusShade, Txt } from '../../../src/ui';

const words = copy.passes;

/**
 * The two sentences a buyer accepts, for a server that does not send them. They are legal texts: the
 * same words as the server's (passConsent.ts).
 */
const CONSENT = {
  termsVersion: '2026-12-30.1',
  withdrawalVersion: '2026-08-31.1',
  terms: 'I accept the Terms of Sale and the Creator Pass Terms.',
  withdrawal: 'I expressly request immediate access to this digital content and acknowledge that, once delivery or streaming begins, I lose my 14-day right of withdrawal.',
};

function PassScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { height } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const [buyHeight, setBuyHeight] = useState(160);
  const { data: pass, isPending, isFetching, refetch } = useQuery({ queryKey: ['pass', slug], queryFn: () => api.passes.getById(slug), enabled: Boolean(slug) });
  const stageHeight = Math.round(height * 0.5);
  if (!pass) {
    return (
      <View style={styles.page}>
        {isPending ? <Skeleton style={{ height: stageHeight, borderRadius: 0 }} /> : <LoadError retrying={isFetching} onRetry={() => void refetch()} style={{ margin: GUTTER, marginTop: top + 72 }}>{words.one}</LoadError>}
        <FloatingBack />
      </View>
    );
  }
  const pricing = isTieredPricing(pass) ? pass.pricing : null;
  const about = plainText(pass.description);
  return (
    <View style={styles.page}>
      <Rising
        stageHeight={stageHeight}
        bottom={buyHeight + 24}
        stage={(
          <View style={StyleSheet.absoluteFill}>
            <Picture src={pass.videos?.[0]?.thumbnail_url} style={StyleSheet.absoluteFill} />
            <Shade height="85%" />
            <StatusShade height={top} />
            <View style={styles.words}>
              <Txt size="stage" weight="semibold" accessibilityRole="header" numberOfLines={3}>{pass.title || words.untitled}</Txt>
              <View style={styles.facts}><Txt tone="fg2">{creatorOf(pass)}</Txt>{pass.supply_cap ? <Txt tone="fg2" figures>{words.supply(pass.minted_count ?? 0, pass.supply_cap)}</Txt> : null}</View>
            </View>
          </View>
        )}
        header={(
          <View style={styles.parts}>
            {about !== '' && <Txt tone="fg2">{about}</Txt>}
            {pricing && (
              <View>
                <Txt size="heading" weight="semibold" accessibilityRole="header">{words.prices}</Txt>
                {pricing.state === 'on_sale' && (
                  <View style={styles.facts}>
                    {pricing.leftAtCurrentPrice != null && <Txt tone="fg2" figures>{words.left(pricing.leftAtCurrentPrice)}</Txt>}
                    {pricing.nextPriceCents != null && <Txt tone="fg2" figures>{words.then(formatPrice(pricing.nextPriceCents, pass.currency))}</Txt>}
                  </View>
                )}
                {pricing.tiers.map((tier, index) => (
                  <View key={index} style={styles.tier}>
                    <Txt tone={tier.state === 'current' ? 'fg' : 'fg3'} figures style={styles.fill}>{words.size(tier.size)}</Txt>
                    {tier.state !== 'upcoming' && <Txt tone={tier.state === 'current' ? 'fg' : 'fg3'}>{tier.state === 'current' ? words.now : words.sold}</Txt>}
                    <Txt weight="medium" tone={tier.state === 'current' ? 'fg' : 'fg3'} figures style={styles.price}>{formatPrice(tier.priceCents, pass.currency)}</Txt>
                  </View>
                ))}
              </View>
            )}
            {Boolean(pass.videos?.length) && <View><Txt size="heading" weight="semibold" accessibilityRole="header" style={styles.title}>{words.videos}</Txt>{pass.videos.map((video) => <PassVideoRow key={video.id} video={video} />)}</View>}
          </View>
        )}
      />
      <Buy pass={pass} onHeight={setBuyHeight} />
      <FloatingBack />
    </View>
  );
}

/** The way to the pass, always under the thumb. */
function Buy({ pass, onHeight }: { pass: Pass; onHeight: (height: number) => void }) {
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const whenSignedIn = useWhenSignedIn();
  const [terms, setTerms] = useState(false);
  const [withdrawal, setWithdrawal] = useState(false);
  const { sale_consent: sale } = pass;
  const price = formatPrice(pass.price_cents, pass.currency, pass.formatted_price);
  const checkout = useMutation({
    // The price on the button: the server takes it, or says that it changed.
    mutationFn: () => api.passes.checkout(pass.id, {
      accepted_terms: terms,
      accepted_withdrawal: withdrawal,
      terms_version: sale?.terms_version ?? CONSENT.termsVersion,
      withdrawal_version: sale?.withdrawal_version ?? CONSENT.withdrawalVersion,
      terms_hash: sale?.terms_hash,
      withdrawal_hash: sale?.withdrawal_hash,
    }, undefined, pass.price_cents),
    onSuccess: async (session) => {
      if (!session.url) return;
      await WebBrowser.openBrowserAsync(session.url);
      router.push({ pathname: '/checkout', params: { purchaseId: session.purchase_id ?? '', sessionId: session.session_id ?? '', passId: pass.id } });
    },
  });
  const action = () => {
    if (pass.has_access) return <Button block variant="solid" label={words.watch} onPress={() => router.push(`/watch/${pass.id}`)} />;
    if (pass.can_purchase === false) return <Button block disabled label={pass.pricing?.state === 'all_reserved' ? words.lastReserved : words.unavailable} onPress={() => undefined} />;
    // A price that goes up is bought on the website, which says when it changed before the payment.
    if (isTieredPricing(pass)) return <Button block variant="primary" icon="arrow-up-right" label={words.buyWeb(price)} onPress={() => void WebBrowser.openBrowserAsync(pass.checkout_url || `${WEB_URL}/p/${pass.slug || pass.id}`)} />;
    return (
      <>
        <Tick on={terms} onChange={setTerms}>{sale?.terms_text ?? CONSENT.terms}</Tick>
        <Tick on={withdrawal} onChange={setWithdrawal}>{sale?.withdrawal_text ?? CONSENT.withdrawal}</Tick>
        <Button block variant="primary" label={words.buy(price)} disabled={!terms || !withdrawal} loading={checkout.isPending} onPress={() => whenSignedIn(() => checkout.mutate())} />
      </>
    );
  };
  return (
    <View onLayout={({ nativeEvent }) => onHeight(nativeEvent.layout.height)} style={[styles.buy, { paddingBottom: Math.max(bottom, 16) }]}>
      {checkout.isError && <LoadError>{words.checkoutFailed}</LoadError>}
      {action()}
    </View>
  );
}

function Tick({ on, onChange, children }: { on: boolean; onChange: (on: boolean) => void; children: string }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={children} onPress={() => onChange(!on)} style={styles.tick}>
      <Feather name={on ? 'check-square' : 'square'} size={20} color={on ? colors.fg : colors.fg3} />
      <Txt size="xs" tone="fg2" style={styles.fill}>{children}</Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.surface },
  fill: { flex: 1 },
  words: { position: 'absolute', left: GUTTER, right: GUTTER, bottom: 48 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, marginTop: 6 },
  parts: { gap: 28, paddingHorizontal: GUTTER },
  title: { marginBottom: 8 },
  tier: { minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 16 },
  price: { minWidth: 64, textAlign: 'right' },
  buy: { position: 'absolute', left: 0, right: 0, bottom: 0, gap: 12, paddingTop: 14, paddingHorizontal: GUTTER, borderTopWidth: hairline, borderTopColor: colors.line, backgroundColor: colors.raised },
  tick: { flexDirection: 'row', gap: 10, minHeight: 32 },
});

export default passesOnly(PassScreen);
