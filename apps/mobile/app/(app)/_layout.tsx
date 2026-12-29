import React from 'react';
import { Stack } from 'expo-router';
import { colors } from '../../src/theme';

/** The pages of the menu, and those that open over them. Each page draws its own way back. */
export default function AppLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.surface } }} />;
}
