import React, { useCallback } from 'react';
import { Stack, useNavigation, useRouter } from 'expo-router';
import { FinishContext } from '../../src/auth/finish';
import { colors } from '../../src/theme';

/** The account pages open over the page the person was on, and give it back. */
export default function AuthLayout() {
  const navigation = useNavigation();
  const router = useRouter();
  // This page is one entry of the root: going back from here closes them all.
  const finish = useCallback(() => { if (navigation.canGoBack()) navigation.goBack(); else router.replace('/'); }, [navigation, router]);
  return (
    <FinishContext.Provider value={finish}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.surface } }}>
        <Stack.Screen name="username" options={{ gestureEnabled: false }} />
      </Stack>
    </FinishContext.Provider>
  );
}
