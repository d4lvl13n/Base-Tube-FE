import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import type { Pass } from '@basetube/api';
import { copy } from '../copy';
import { formatPrice } from '../lib/format';
import { GUTTER, radius } from '../theme';
import { Picture, Shade, Txt } from '../ui';

const words = copy.passes;
export const passHref = ({ slug, id }: Pick<Pass, 'slug' | 'id'>) => `/p/${encodeURIComponent(slug || id)}` as const;
export const creatorOf = ({ channel }: Pass) => channel?.name || channel?.user?.username || words.creator;

/** A pass on the picture of its first video. */
export function PassTile({ pass, inRail }: { pass: Pass; inRail?: boolean }) {
  const router = useRouter();
  const title = pass.title || words.untitled;
  const facts = [creatorOf(pass), pass.has_access ? words.owned : formatPrice(pass.price_cents, pass.currency, pass.formatted_price)];
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={[title, ...facts].join(', ')} onPress={() => router.push(passHref(pass))} style={({ pressed }) => [styles.tile, inRail ? styles.small : styles.wide, pressed && styles.pressed]}>
      <Picture src={pass.videos?.[0]?.thumbnail_url} style={StyleSheet.absoluteFill} />
      <Shade of="tile" height="80%" />
      <View style={styles.words}>
        <Txt size={inRail ? 'title' : 'heading'} weight="semibold" numberOfLines={2}>{title}</Txt>
        <View style={styles.facts}><Txt size="sm" tone="fg2" numberOfLines={1} style={styles.creator}>{facts[0]}</Txt><Txt size="sm" weight="medium" figures>{facts[1]}</Txt></View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: { overflow: 'hidden', borderRadius: radius.md },
  small: { width: 250, aspectRatio: 16 / 10 },
  wide: { width: '100%', aspectRatio: 16 / 9 },
  pressed: { opacity: 0.8 },
  words: { position: 'absolute', left: GUTTER - 2, right: GUTTER - 2, bottom: 12 },
  facts: { flexDirection: 'row', gap: 12, marginTop: 4 },
  creator: { flex: 1 },
});
