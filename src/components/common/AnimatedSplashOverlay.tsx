import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';
import { useTheme } from '../../theme';
import { useReducedMotion } from '../motion';
import { AnimatedSoniaAvatar } from './AnimatedSoniaAvatar';

// Matches expo-splash-screen imageWidth in app.config.js for a seamless handoff
export const SPLASH_AVATAR_SIZE = 200;

interface AnimatedSplashOverlayProps {
  /** Becomes true once DB migrations, seed, store hydration, and AI init finish. */
  appReady: boolean;
  /** Called once the overlay has laid out so the native Expo splash can hide seamlessly. */
  onReadyToHideNative: () => void;
  /** Called once the exit transition finishes so the overlay can be unmounted. */
  onFinish: () => void;
  /** Minimum display time (ms) when motion is enabled so the avatar blink is visible. */
  minDurationMs?: number;
}

export function AnimatedSplashOverlay({
  appReady,
  onReadyToHideNative,
  onFinish,
  minDurationMs = 1100,
}: AnimatedSplashOverlayProps) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();

  const [minDurationDone, setMinDurationDone] = useState(false);
  const [exiting, setExiting] = useState(false);

  const layoutNotifiedRef = useRef(false);
  const exitStartedRef = useRef(false);
  const finishCalledRef = useRef(false);
  const opacity = useRef(new Animated.Value(1)).current;
  const scale = useRef(new Animated.Value(1)).current;

  const completeExit = useCallback(() => {
    if (finishCalledRef.current) return;
    finishCalledRef.current = true;
    onFinish();
  }, [onFinish]);

  useEffect(() => {
    if (reducedMotion) {
      setMinDurationDone(true);
      return;
    }
    const timer = setTimeout(() => {
      setMinDurationDone(true);
    }, minDurationMs);
    return () => clearTimeout(timer);
  }, [minDurationMs, reducedMotion]);

  const handleLayout = useCallback(() => {
    if (layoutNotifiedRef.current) return;
    layoutNotifiedRef.current = true;
    onReadyToHideNative();
  }, [onReadyToHideNative]);

  useEffect(() => {
    if (!appReady || !minDurationDone || exitStartedRef.current) return;
    exitStartedRef.current = true;
    setExiting(true);

    if (reducedMotion) {
      Animated.timing(opacity, {
        toValue: 0,
        duration: 150,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }).start(() => {
        completeExit();
      });
      return;
    }

    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 0,
        duration: 280,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 1.045,
        duration: 280,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(() => {
      completeExit();
    });
  }, [appReady, completeExit, minDurationDone, opacity, reducedMotion, scale]);

  return (
    <Animated.View
      onLayout={handleLayout}
      pointerEvents={exiting ? 'none' : 'auto'}
      accessibilityElementsHidden={exiting}
      importantForAccessibility={exiting ? 'no-hide-descendants' : 'yes'}
      style={[
        StyleSheet.absoluteFill,
        styles.overlay,
        {
          backgroundColor: colors.background,
          opacity,
        },
      ]}
    >
      <Animated.View style={!reducedMotion && { transform: [{ scale }] }}>
        <AnimatedSoniaAvatar size={SPLASH_AVATAR_SIZE} framing="splash" />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    zIndex: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
