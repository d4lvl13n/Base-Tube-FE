import React from 'react';
import { Redirect } from 'expo-router';
import { PASSES_OPEN } from '../config';

/** The pages of the passes answer only when the passes are open: a link to one leads home. */
export const passesOnly = (Screen: React.ComponentType) => function PassesOnly() {
  return PASSES_OPEN ? <Screen /> : <Redirect href="/" />;
};
