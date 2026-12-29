import React, { useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, fonts, shades } from '../theme';
import { Txt } from './Txt';

/** The grey figure the server sends for a person without a picture. The first letter of a name says more. */
const STAND_IN = /^https?:\/\/([a-z]+\.)?gravatar\.com\/avatar\/?\?d=mp/;
export const ownPicture = (src?: string | null): string | undefined => (src && !STAND_IN.test(src) ? src : undefined);

/** The address of an image without its signature: a new signature is not a new image. */
const keyOf = (src: string) => src.split('?')[0];

export interface PictureProps {
  src?: string | null;
  /** In its place when there is none, or when it does not load. */
  fallback?: React.ReactNode;
  /** Out of focus: a ground, not a picture to look at. */
  blur?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** An image that fills its place. */
export function Picture({ src, fallback, blur, style }: PictureProps) {
  const [failed, setFailed] = useState<string | null>(null);
  const shown = src && failed !== src ? src : null;
  return (
    <View style={[styles.well, style]}>
      {shown ? (
        <Image
          source={{ uri: shown, cacheKey: keyOf(shown) }}
          recyclingKey={keyOf(shown)}
          transition={150}
          contentFit="cover"
          blurRadius={blur ? 40 : 0}
          onError={() => setFailed(shown)}
          style={[StyleSheet.absoluteFill, blur && styles.blurred]}
          accessible={false}
        />
      ) : fallback}
    </View>
  );
}

/** A person or a channel, or the first letter of its name. The name stands beside it. */
export function Avatar({ src, name, size = 28 }: { src?: string | null; name: string; size?: number }) {
  return (
    <Picture
      src={ownPicture(src)}
      style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}
      fallback={<Txt accessible={false} style={{ fontFamily: fonts.semibold, fontSize: size * 0.4, lineHeight: size * 0.52 }}>{name.trim().slice(0, 1).toUpperCase()}</Txt>}
    />
  );
}

/** Dark behind words that stand on a picture. */
export function Shade({ of = 'stage', height = '100%' }: { of?: 'stage' | 'tile' | 'end'; height?: `${number}%` }) {
  return <LinearGradient pointerEvents="none" colors={shades[of]} locations={[0, 0.55, 1]} style={[styles.shade, { height }]} />;
}

/** The clock and the battery stay readable over any picture. */
export const StatusShade = ({ height }: { height: number }) => (
  <LinearGradient pointerEvents="none" colors={shades.status} style={[styles.status, { height: height + 12 }]} />
);

const styles = StyleSheet.create({
  well: { overflow: 'hidden', backgroundColor: colors.well, alignItems: 'center', justifyContent: 'center' },
  blurred: { opacity: 0.55, transform: [{ scale: 1.25 }] },
  avatar: { backgroundColor: colors.letter },
  shade: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  status: { position: 'absolute', left: 0, right: 0, top: 0 },
});
