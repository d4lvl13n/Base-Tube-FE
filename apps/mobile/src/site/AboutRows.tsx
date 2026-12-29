import React from 'react';
import { Linking } from 'react-native';
import Constants from 'expo-constants';
import * as WebBrowser from 'expo-web-browser';
import { PRIVACY_URL, SUPPORT_EMAIL, TERMS_URL } from '../config';
import { copy } from '../copy';
import { Row, Rows, toast } from '../ui';

const words = copy.settings;

/** Opens the mail app, or gives the address to a phone without one. */
export const writeToSupport = (subject?: string) => Linking.openURL(`mailto:${SUPPORT_EMAIL}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`).catch(() => toast(copy.suspended.write(SUPPORT_EMAIL)));

export function AboutRows() {
  return (
    <Rows title={words.about}>
      <Row leaves label={words.terms} onPress={() => void WebBrowser.openBrowserAsync(TERMS_URL)} />
      <Row leaves label={words.privacy} onPress={() => void WebBrowser.openBrowserAsync(PRIVACY_URL)} />
      <Row leaves label={words.support} onPress={() => void writeToSupport()} />
      <Row label={words.version} value={Constants.expoConfig?.version} />
    </Rows>
  );
}
