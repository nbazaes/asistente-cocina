import React from 'react';
import { Image, View, StyleSheet } from 'react-native';
import { borderRadius, useTheme } from '../../theme';
import { AnimatedSoniaAvatar } from './AnimatedSoniaAvatar';

const SONIA_AVATAR = require('../../../assets/sonia-avatar.png');

interface SoniaAvatarProps {
  size?: number;
  withBadge?: boolean;
  badgeBackground?: string;
  animated?: boolean;
}

export function SoniaAvatar({
  size = 24,
  withBadge = false,
  badgeBackground,
  animated = false,
}: SoniaAvatarProps) {
  const { colors } = useTheme();

  const avatar = animated ? (
    <AnimatedSoniaAvatar size={size} framing="tight" />
  ) : (
    <Image
      source={SONIA_AVATAR}
      style={{ width: size, height: size }}
      resizeMode="contain"
      accessibilityLabel="SonIA"
    />
  );

  if (!withBadge) {
    return avatar;
  }

  const containerSize = Math.round(size * 1.38);
  return (
    <View
      style={[
        styles.badge,
        {
          width: containerSize,
          height: containerSize,
          borderRadius: Math.min(borderRadius.xl, Math.round(containerSize * 0.28)),
          backgroundColor: badgeBackground ?? colors.surfaceMint,
          borderColor: colors.surfaceSageStrong,
        },
      ]}
    >
      {avatar}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
});
