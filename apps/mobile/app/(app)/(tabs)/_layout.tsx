import React from 'react';
import { Tabs } from 'expo-router';
import { FloatingTabBar } from '../../../src/site/bars';
import { colors } from '../../../src/theme';

export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <FloatingTabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.surface } }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="discover" />
      <Tabs.Screen name="search" />
      <Tabs.Screen name="subscriptions" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
