import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { copy } from '../copy';
import { haptics } from '../lib/haptics';
import { colors, floatShadow } from '../theme';
import type { IconName } from '../ui';

const PLACES: Record<string, { label: string; icon: IconName }> = {
  index: { label: copy.nav.home, icon: 'home' },
  discover: { label: copy.nav.discover, icon: 'compass' },
  search: { label: copy.nav.search, icon: 'search' },
  subscriptions: { label: copy.nav.subscriptions, icon: 'tv' },
  profile: { label: copy.nav.profile, icon: 'user' },
};

const BAR = 58;
/** From the bottom of the screen to the top of the bar. */
export const useBarTop = () => Math.max(useSafeAreaInsets().bottom - 6, 12) + BAR;

/** The menu floats: the pictures of the pages go on behind it. */
export function FloatingTabBar({ state, navigation }: BottomTabBarProps) {
  const top = useBarTop();
  return (
    <View pointerEvents="box-none" style={[styles.place, { bottom: top - BAR }]}>
      <View accessibilityRole="tablist" style={styles.bar}>
        {state.routes.map((route, index) => {
          const place = PLACES[route.name];
          if (!place) return null;
          const here = state.index === index;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={place.label}
              accessibilityState={{ selected: here }}
              onPress={() => {
                haptics.selection();
                const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!here && !event.defaultPrevented) navigation.navigate(route.name);
              }}
              style={({ pressed }) => [styles.entry, here && styles.here, pressed && styles.pressed]}
            >
              <Feather name={place.icon} size={22} color={here ? colors.fg : colors.fg3} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** What changes the page floats at the bottom, over the menu when there is one. */
export function FloatingBar({ tab, children }: { tab?: boolean; children: React.ReactNode }) {
  const barTop = useBarTop();
  const { bottom } = useSafeAreaInsets();
  return <View pointerEvents="box-none" style={[styles.place, { bottom: tab ? barTop + 10 : Math.max(bottom, 16) }]}>{children}</View>;
}

const styles = StyleSheet.create({
  place: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 20 },
  bar: { height: BAR, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 6, borderRadius: BAR / 2, backgroundColor: colors.overlay, ...floatShadow },
  entry: { width: 58, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  here: { backgroundColor: colors.fillActive },
  pressed: { opacity: 0.7 },
});
