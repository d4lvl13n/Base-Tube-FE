import React, { useCallback, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth, useReverification, useSession, useUser } from '@clerk/clerk-expo';
import { isReverificationCancelledError } from '@clerk/clerk-react/errors';
import { useTry } from '../../src/auth/useTry';
import { copy } from '../../src/copy';
import { api } from '../../src/lib/client';
import { codeOf } from '../../src/lib/errors';
import { haptics } from '../../src/lib/haptics';
import { queryClient } from '../../src/lib/query';
import { colors } from '../../src/theme';
import { Button, Field, LoadError, Page, Sheet, toast, Txt } from '../../src/ui';

const words = copy.removal;

/** The accounts service wants to be sure who asks: what it needs, and what to tell it. */
interface Check { strategy: 'password' | 'email_code'; email?: string; complete: () => void; cancel: () => void }

/** The server erases everything. When it first wants to know who is there, its answer goes to Clerk. */
async function askDeletion() {
  try {
    return await api.profile.deleteAccount();
  } catch (error) {
    const answer = (error as { response?: { data?: { clerk_error?: unknown } } }).response?.data;
    if (answer?.clerk_error) return answer;
    throw error;
  }
}

export default function DeleteAccountScreen() {
  const { user } = useUser();
  const { session } = useSession();
  const { signOut } = useAuth();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [check, setCheck] = useState<Check | null>(null);

  const askWho = useCallback(({ complete, cancel }: { complete: () => void; cancel: () => void }) => {
    void (async () => {
      try {
        const { supportedFirstFactors } = await session!.startVerification({ level: 'first_factor' });
        const factors = supportedFirstFactors ?? [];
        if (factors.some(({ strategy }) => strategy === 'password')) return setCheck({ strategy: 'password', complete, cancel });
        const mail = factors.find((factor) => factor.strategy === 'email_code');
        if (mail?.strategy !== 'email_code') throw new Error('No way to check who asks');
        await session!.prepareFirstFactorVerification({ strategy: 'email_code', emailAddressId: mail.emailAddressId });
        setCheck({ strategy: 'email_code', email: mail.safeIdentifier, complete, cancel });
      } catch {
        setFailed(words.impossible);
        cancel();
      }
    })();
  }, [session]);
  const remove = useReverification(askDeletion, { onNeedsReverification: askWho });

  const run = async () => {
    setFailed(null);
    setBusy(true);
    try {
      const answer = await remove();
      // Clerk asked who is there, and was still not satisfied: nothing was erased.
      if ((answer as { clerk_error?: unknown } | undefined)?.clerk_error) throw new Error('Not deleted');
      // Nothing of this account stays in the app.
      await signOut().catch(() => undefined);
      queryClient.clear();
      haptics.success();
      toast(words.done);
      router.dismissTo('/');
    } catch (error) {
      if (!isReverificationCancelledError(error)) setFailed(words.refusals[codeOf(error) ?? ''] ?? words.failed);
    } finally {
      setBusy(false);
    }
  };
  const confirm = () => Alert.alert(words.confirmTitle, words.confirmBody, [
    { text: copy.common.cancel, style: 'cancel' },
    { text: words.action, style: 'destructive', onPress: () => void run() },
  ]);

  return (
    <Page title={words.title}>
      <Txt size="title" weight="medium">{words.what}</Txt>
      <View style={styles.list}>{words.list.map((one) => <View key={one} style={styles.line}><View style={styles.dot} /><Txt tone="fg2" style={styles.fill}>{one}</Txt></View>)}</View>
      <Txt tone="fg2" style={styles.plan}>{words.plan}</Txt>
      {failed && <LoadError style={styles.error}>{failed}</LoadError>}
      <Button block variant="danger" label={words.action} loading={busy} disabled={!user} onPress={confirm} />
      <CheckSheet check={check} onDone={() => { check?.complete(); setCheck(null); }} onCancel={() => { check?.cancel(); setCheck(null); }} />
    </Page>
  );
}

function CheckSheet({ check, onDone, onCancel }: { check: Check | null; onDone: () => void; onCancel: () => void }) {
  const { session } = useSession();
  const { busy, error, setError, attempt } = useTry();
  const [answer, setAnswer] = useState('');
  const byPassword = check?.strategy !== 'email_code';
  const close = () => { setAnswer(''); setError(null); onCancel(); };
  const submit = () => {
    if (!check || !answer || busy) return;
    void attempt(async () => {
      const { status } = await session!.attemptFirstFactorVerification(byPassword ? { strategy: 'password', password: answer } : { strategy: 'email_code', code: answer.trim() });
      if (status !== 'complete') return setError(words.impossible);
      setAnswer('');
      // The next request must carry the check that was just passed.
      await session!.getToken({ skipCache: true });
      onDone();
    });
  };
  return (
    <Sheet open={check !== null} title={words.checkTitle} onClose={close}>
      <View style={styles.check}>
        <Txt tone="fg2">{byPassword ? words.checkPassword : words.checkCode(check?.email ?? '')}</Txt>
        {byPassword
          ? <Field key="password" label={copy.join.password} value={answer} onChangeText={setAnswer} autoFocus secureTextEntry autoComplete="current-password" textContentType="password" onSubmitEditing={submit} />
          : <Field key="code" label={copy.join.code} value={answer} onChangeText={setAnswer} autoFocus keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" maxLength={6} />}
        {error && <LoadError>{error}</LoadError>}
        <Button block variant="danger" label={words.action} loading={busy} disabled={!answer} onPress={submit} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  list: { gap: 10, marginTop: 14 },
  line: { flexDirection: 'row', gap: 12 },
  dot: { width: 5, height: 5, borderRadius: 3, marginTop: 8, backgroundColor: colors.fg3 },
  plan: { marginTop: 18, marginBottom: 28 },
  error: { marginBottom: 16 },
  check: { gap: 16, paddingTop: 4 },
});
