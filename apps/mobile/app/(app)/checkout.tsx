import React from 'react';
import { ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { copy } from '../../src/copy';
import { api } from '../../src/lib/client';
import { passesOnly } from '../../src/passes/PassesOnly';
import { colors } from '../../src/theme';
import { Button, EmptyState, Page } from '../../src/ui';

const words = copy.passes;
const PAID = ['pending', 'minting', 'minted', 'claiming', 'claimed', 'completed'];
const LOST = ['failed', 'expired'];

/** Back from the payment page: the server says when the pass is there. */
function CheckoutScreen() {
  const { purchaseId, sessionId, passId } = useLocalSearchParams<{ purchaseId?: string; sessionId?: string; passId?: string }>();
  const router = useRouter();
  const { data: status = '', isError, refetch } = useQuery({
    queryKey: ['checkout-status', purchaseId, sessionId],
    queryFn: async (): Promise<string> => (purchaseId ? (await api.purchases.status(purchaseId)).status : (await api.passes.checkoutStatus(sessionId!)).status),
    enabled: Boolean(purchaseId || sessionId),
    refetchInterval: ({ state }) => (PAID.includes(state.data ?? '') || LOST.includes(state.data ?? '') ? false : 3000),
  });
  const mine = <Button label={words.mine} onPress={() => router.replace('/library')} />;
  if (PAID.includes(status)) return <Page title={words.bought}><EmptyState title={words.bought} action={<>{passId && <Button variant="solid" label={words.watch} onPress={() => router.replace(`/watch/${passId}`)} />}{mine}</>} /></Page>;
  if (LOST.includes(status) || isError || !(purchaseId || sessionId)) return <Page title={words.title}><EmptyState title={words.notConfirmed} body={words.notConfirmedBody} action={<><Button variant="solid" label={copy.common.retry} onPress={() => void refetch()} />{mine}</>} /></Page>;
  return <Page title={words.confirming}><ActivityIndicator color={colors.fg2} style={{ marginTop: 40 }} /></Page>;
}

export default passesOnly(CheckoutScreen);
