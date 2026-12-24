import React from 'react';
import { Image, View, StyleSheet } from 'react-native';
import { borderRadius, useTheme } from '../../theme';

const SONIA_AVATAR = require('../../../assets/sonia-avatar.png');

interface SoniaAvatarProps {
  size?: number;
  withBadge?: boolean;
  badgeBackground?: string;
}

export function SoniaAvatar({
  size = 24,
  withBadge = false,
  badgeBackground,
}: SoniaAvatarProps) {
  const { colors } = useTheme();

  if (!withBadge) {
    return (
      <Image
        source={SONIA_AVATAR}
        style={{ width: size, height: size }}
        resizeMode="contain"
        accessibilityLabel="SonIA"
      />
    );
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
      <Image
        source={SONIA_AVATAR}
        style={{ width: size, height: size }}
        resizeMode="contain"
        accessibilityLabel="SonIA"
      />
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
