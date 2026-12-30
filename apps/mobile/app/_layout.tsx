import React, { useEffect, useRef } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { Geist_400Regular } from '@expo-google-fonts/geist/400Regular';
import { Geist_500Medium } from '@expo-google-fonts/geist/500Medium';
import { Geist_600SemiBold } from '@expo-google-fonts/geist/600SemiBold';
import { DarkTheme, ThemeProvider } from '@react-navigation/native';
import { QueryClientProvider, useQuery } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ClerkLoaded, ClerkProvider, useAuth } from '@clerk/clerk-expo';
import { markAccountScreenPresented, setAccountSession, useAccountStatus } from '../src/lib/accountStatus';
import { setTokenGetter } from '../src/lib/auth';
import { api } from '../src/lib/client';
import { forgetMember, ME_QUERY_KEY, queryClient } from '../src/lib/query';
import { tokenCache } from '../src/lib/tokenCache';
import { colors } from '../src/theme';
import { ToastHost } from '../src/ui';

const navigationTheme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: colors.surface, card: colors.surface, border: colors.line, text: colors.fg, primary: colors.fg },
};

const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;

/** Gives the live session token to the client of the server. */
function AuthBridge() {
  const { getToken } = useAuth();
  useEffect(() => { setTokenGetter(() => getToken()); }, [getToken]);
  return null;
}

/**
 * Follows the account. What was read for one person is forgotten when another comes, or none.
 *
 * A suspended or banned account (403, reported by the client through src/lib/accountStatus.ts) opens
 * the page that explains it, once. The account query finds out when the app opens, and asks again
 * when it comes back to the front, so that a restored account clears itself.
 */
function AccountGate() {
  const { isLoaded, isSignedIn, userId } = useAuth();
  const router = useRouter();
  const status = useAccountStatus();
  const person = isLoaded && isSignedIn ? userId ?? null : null;
  const before = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    if (!isLoaded) return;
    setAccountSession(person);
    if (before.current !== undefined && before.current !== person) forgetMember(before.current !== null);
    before.current = person;
  }, [isLoaded, person]);

  const { refetch } = useQuery({ queryKey: ME_QUERY_KEY, queryFn: () => api.profile.me(), enabled: person !== null, staleTime: 5 * 60_000, retry: false });

  useEffect(() => {
    if (!person || !status.restriction || status.presented || status.dismissed) return;
    markAccountScreenPresented();
    router.push('/account-suspended');
  }, [person, status, router]);

  useEffect(() => {
    if (!person || !status.restriction) return;
    const listener = AppState.addEventListener('change', (next) => { if (next === 'active') void refetch(); });
    return () => listener.remove();
  }, [person, status.restriction, refetch]);

  return null;
}

export default function RootLayout() {
  if (!publishableKey) throw new Error('Missing EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY. Set it in apps/mobile/.env (it goes with the Clerk instance of the server).');
  // Without the font, the words are still there: the app does not wait for it for ever.
  const [loaded, failed] = useFonts({ Geist_400Regular, Geist_500Medium, Geist_600SemiBold });
  if (!loaded && !failed) return <View style={styles.page} />;
  return (
    <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
      <QueryClientProvider client={queryClient}>
        <SafeAreaProvider style={styles.page}>
          <ThemeProvider value={navigationTheme}>
            <StatusBar style="light" />
            <ClerkLoaded>
              <AuthBridge />
              <AccountGate />
              {/* Anyone can watch: the account pages open over the others, when something needs one. */}
              <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.surface } }}>
                <Stack.Screen name="(app)" />
                <Stack.Screen name="(auth)" options={{ animation: 'slide_from_bottom' }} />
                <Stack.Screen name="account-suspended" options={{ gestureEnabled: false }} />
              </Stack>
              <ToastHost />
            </ClerkLoaded>
          </ThemeProvider>
        </SafeAreaProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

const styles = StyleSheet.create({ page: { flex: 1, backgroundColor: colors.shell } });
