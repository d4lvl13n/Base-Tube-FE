import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import type { PassVideo } from '@basetube/api';
import { copy } from '../copy';
import { formatDuration } from '../lib/format';
import { colors, radius } from '../theme';
import { Picture, Txt } from '../ui';

/** A video of a pass: playable, or locked. */
export function PassVideoRow({ video, on, loading, onPress }: { video: PassVideo; on?: boolean; loading?: boolean; onPress?: () => void }) {
  const title = video.title || copy.untitled;
  return (
    <Pressable accessibilityRole={onPress ? 'button' : 'text'} accessibilityLabel={title} accessibilityState={{ selected: Boolean(on), busy: Boolean(loading) }} disabled={!onPress} onPress={onPress} style={({ pressed }) => [styles.row, on && styles.on, pressed && { opacity: 0.7 }]}>
      <Picture src={video.thumbnail_url} style={styles.thumb} />
      <View style={styles.words}>
        <Txt weight="medium" numberOfLines={2}>{title}</Txt>
        <View style={styles.facts}>
          {video.duration ? <Txt size="sm" tone="fg3" figures>{formatDuration(video.duration)}</Txt> : null}
          {onPress && (video.storage_tier ?? 'external') === 'external' && <Txt size="sm" tone="fg3">{copy.passes.external}</Txt>}
        </View>
      </View>
      {loading ? <ActivityIndicator color={colors.fg2} /> : <Feather name={video.has_access ? 'play' : 'lock'} size={18} color={colors.fg2} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 8, marginHorizontal: -8, borderRadius: radius.md },
  on: { backgroundColor: colors.fillActive },
  thumb: { width: 112, aspectRatio: 16 / 9, borderRadius: radius.sm },
  words: { flex: 1 },
  facts: { flexDirection: 'row', gap: 12, marginTop: 2 },
});
