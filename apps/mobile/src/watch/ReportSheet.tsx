import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useMutation } from '@tanstack/react-query';
import { composeReportReason, reportFailureOf } from '@basetube/api';
import { copy } from '../copy';
import { api } from '../lib/client';
import { haptics } from '../lib/haptics';
import { colors, hairline, radius } from '../theme';
import { Button, Field, LoadError, Sheet, toast, Txt } from '../ui';

export interface ReportTarget { kind: 'video' | 'comment'; id: number | string }

const words = copy.report;
/** Room for the longest reason before it, inside the 1000 characters the server keeps. */
const DETAILS_MAX = 900;

/** One reason, a detail if there is one, and it goes to the team. */
export function ReportSheet({ target, onClose }: { target: ReportTarget | null; onClose: () => void }) {
  const [kind, setKind] = useState<ReportTarget['kind']>('video');
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const send = useMutation({
    mutationFn: ({ to, text }: { to: ReportTarget; text: string }) => (to.kind === 'video' ? api.reports.reportVideo(to.id, text) : api.reports.reportComment(to.id, text)),
    onSuccess: ({ alreadyReported }) => { haptics.success(); toast(alreadyReported ? words.already : words.sent); onClose(); },
    // A suspended account has its own page, which opens over this one.
    onError: (error) => { if (reportFailureOf(error) === 'account_restricted') onClose(); },
  });
  const { reset } = send;
  useEffect(() => {
    if (!target) return;
    setKind(target.kind);
    setReason('');
    setDetails('');
    reset();
  }, [target, reset]);
  const failure = send.isError ? reportFailureOf(send.error) : null;
  return (
    <Sheet open={target !== null} title={words.titles[kind]} onClose={() => { if (!send.isPending) onClose(); }}>
      <Txt size="sm" weight="medium" style={styles.label}>{words.reason}</Txt>
      <View accessibilityRole="radiogroup" accessibilityLabel={words.reason} style={styles.reasons}>
        {words.reasons.map((one) => (
          <Pressable key={one} accessibilityRole="radio" accessibilityState={{ checked: reason === one }} accessibilityLabel={one} onPress={() => { haptics.selection(); setReason(one); }} style={styles.reason}>
            <View style={[styles.mark, reason === one && styles.marked]}>{reason === one && <View style={styles.dot} />}</View>
            <Txt>{one}</Txt>
          </Pressable>
        ))}
      </View>
      <Field label={words.details} value={details} onChangeText={setDetails} maxLength={DETAILS_MAX} multiline />
      {failure && failure !== 'account_restricted' && <LoadError style={styles.error}>{words.failures[failure]}</LoadError>}
      <Button block variant="solid" label={words.send} disabled={!reason} loading={send.isPending} onPress={() => { if (target) send.mutate({ to: target, text: composeReportReason(reason, details) }); }} style={styles.send} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  label: { marginBottom: 6 },
  reasons: { marginBottom: 16, borderRadius: radius.md, backgroundColor: colors.fill, paddingHorizontal: 12 },
  reason: { minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 12 },
  mark: { width: 20, height: 20, borderRadius: 10, borderWidth: hairline * 3, borderColor: colors.fg3, alignItems: 'center', justifyContent: 'center' },
  marked: { borderColor: colors.fg },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.fg },
  error: { marginTop: 14 },
  send: { marginTop: 18 },
});
