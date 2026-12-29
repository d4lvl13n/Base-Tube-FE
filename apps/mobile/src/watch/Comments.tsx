import React, { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Comment } from '@basetube/api';
import { SIGN_IN, useMember, useWhenSignedIn } from '../auth/session';
import { copy } from '../copy';
import { api } from '../lib/client';
import { timeAgo } from '../lib/format';
import { haptics } from '../lib/haptics';
import { ME_QUERY_KEY } from '../lib/query';
import { goOn, WallEnd } from '../site/Wall';
import { colors, fonts, GUTTER, hairline, radius } from '../theme';
import { Avatar, Button, IconButton, LoadError, toast, Txt } from '../ui';
import type { ReportTarget } from './ReportSheet';

const words = copy.comments;
const MAX = 1000;
const LIMIT = 20;

export const useComments = (videoId: string) => useInfiniteQuery({
  queryKey: ['comments', videoId],
  queryFn: ({ pageParam }) => api.engagement.listComments(videoId, pageParam, LIMIT),
  initialPageParam: 1,
  getNextPageParam: (last) => (last.currentPage < last.totalPages ? last.currentPage + 1 : undefined),
  enabled: Boolean(videoId),
});

/** The person who reads, as the server knows them: their comments are theirs to change. */
export const useMe = () => useQuery({ queryKey: ME_QUERY_KEY, queryFn: () => api.profile.me(), staleTime: 5 * 60_000, retry: false, enabled: useMember() });

export function Comments({ videoId, onReport }: { videoId: string; onReport: (target: ReportTarget) => void }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { bottom } = useSafeAreaInsets();
  const member = useMember();
  const whenSignedIn = useWhenSignedIn();
  const me = useMe().data;
  const pages = useComments(videoId);
  const input = useRef<TextInput>(null);
  const [text, setText] = useState('');
  const [editing, setEditing] = useState<number | null>(null);
  const [typing, setTyping] = useState(false);

  const comments = useMemo(() => {
    const seen = new Set<number>();
    return (pages.data?.pages.flatMap((page) => page.comments ?? []) ?? []).filter(({ id }) => !seen.has(id) && Boolean(seen.add(id)));
  }, [pages.data]);
  const again = () => queryClient.invalidateQueries({ queryKey: ['comments', videoId] });
  const clear = () => { setText(''); setEditing(null); };
  const write = useMutation({
    mutationFn: ({ id, content }: { id: number | null; content: string }) => (id === null ? api.engagement.addComment(videoId, content) : api.engagement.updateComment(id, content)),
    onSuccess: () => { haptics.success(); clear(); input.current?.blur(); return again(); },
    onError: (_error, { id }) => toast(id === null ? words.notSent : words.notSaved),
  });
  const remove = useMutation({
    mutationFn: (id: number) => api.engagement.deleteComment(id),
    onSuccess: (_none, id) => { if (editing === id) clear(); return again(); },
    onError: () => toast(words.notDeleted),
  });
  const askRemoval = (id: number) => Alert.alert(words.removeTitle, copy.removal.confirmBody, [
    { text: copy.common.cancel, style: 'cancel' },
    { text: words.removeAction, style: 'destructive', onPress: () => remove.mutate(id) },
  ]);

  const line = ({ item }: { item: Comment }) => {
    const name = item.commenter?.username || words.unnamed;
    const own = me?.id != null && String(item.commenter?.id) === String(me.id);
    return (
      <View style={styles.comment}>
        <Avatar src={item.commenter?.profile_image_url} name={name} size={32} />
        <View style={styles.fill}>
          <View style={styles.who}><Txt size="sm" weight="medium" numberOfLines={1} style={styles.name}>{name}</Txt><Txt size="xs" tone="fg3">{timeAgo(item.createdAt)}</Txt></View>
          <Txt selectable>{item.content}</Txt>
          <View style={styles.actions}>
            {own ? (
              <>
                <Button variant="ghost" label={words.edit} onPress={() => whenSignedIn(() => { setEditing(item.id); setText(item.content); input.current?.focus(); })} style={styles.action} />
                <Button variant="ghost" label={words.remove} onPress={() => whenSignedIn(() => askRemoval(item.id))} style={styles.action} />
              </>
            ) : <Button variant="ghost" label={words.report} accessibilityLabel={words.reportBy(name)} onPress={() => onReport({ kind: 'comment', id: item.id })} style={styles.action} />}
          </View>
        </View>
      </View>
    );
  };

  return (
    <>
      <FlatList
        data={comments}
        keyExtractor={({ id }) => String(id)}
        renderItem={line}
        style={styles.fill}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        onEndReached={goOn(pages)}
        ListEmptyComponent={pages.isPending ? <ActivityIndicator color={colors.fg2} style={styles.wait} /> : pages.isError ? <LoadError retrying={pages.isFetching} onRetry={() => void pages.refetch()}>{words.failed}</LoadError> : null}
        ListFooterComponent={comments.length ? <WallEnd pages={pages} failed={words.moreFailed} /> : null}
      />
      <View style={[styles.write, { paddingBottom: typing ? 10 : Math.max(bottom, 10) }]}>
        {!member ? <Button block variant="solid" label={words.signIn} onPress={() => router.push(SIGN_IN)} /> : (
          <>
            {editing !== null && <IconButton icon="x" label={copy.common.cancel} onPress={clear} />}
            <TextInput
              ref={input}
              value={text}
              onChangeText={setText}
              onFocus={() => setTyping(true)}
              onBlur={() => setTyping(false)}
              maxLength={MAX}
              multiline
              accessibilityLabel={editing === null ? words.add : words.editing}
              placeholder={editing === null ? words.add : words.editing}
              placeholderTextColor={colors.fg3}
              selectionColor={colors.accent}
              keyboardAppearance="dark"
              maxFontSizeMultiplier={1.4}
              style={styles.input}
            />
            <Button
              variant="solid"
              label={editing === null ? words.send : copy.common.save}
              accessibilityLabel={editing === null ? words.send : words.save}
              disabled={!text.trim()}
              loading={write.isPending}
              onPress={() => whenSignedIn(() => write.mutate({ id: editing, content: text.trim() }))}
            />
          </>
        )}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  list: { paddingHorizontal: GUTTER, paddingBottom: 16, gap: 14 },
  wait: { marginTop: 32 },
  comment: { flexDirection: 'row', gap: 12 },
  who: { flexDirection: 'row', alignItems: 'baseline', gap: 10, marginBottom: 2 },
  name: { flexShrink: 1 },
  actions: { flexDirection: 'row', marginLeft: -10 },
  action: { minHeight: 36, paddingHorizontal: 10 },
  write: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingTop: 10, paddingHorizontal: 12, borderTopWidth: hairline, borderTopColor: colors.line, backgroundColor: colors.raised },
  input: { flex: 1, minHeight: 44, maxHeight: 120, paddingHorizontal: 14, paddingTop: 12, paddingBottom: 12, borderRadius: radius.md, backgroundColor: colors.fill, color: colors.fg, fontFamily: fonts.regular, fontSize: 16 },
});
