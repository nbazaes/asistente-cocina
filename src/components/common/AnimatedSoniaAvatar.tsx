import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { useReducedMotion } from '../motion';

// Official brand palette matching assets/sonia-logo.svg and assets/splash-icon.png
const MARK_SAGE = '#4A6B4E';
const MARK_SAGE_DARK = '#2E4A32';
const MARK_PAPER = '#FFFDF8';
const MARK_WALNUT = '#8C6D46';

const VIEWBOX_CONFIG = {
  splash: {
    viewBox: '0 0 1024 1024',
    extent: 1024,
    centerY: 512,
  },
  tight: {
    viewBox: '140 120 744 744',
    extent: 744,
    centerY: 492,
  },
} as const;

export interface AnimatedSoniaAvatarProps {
  /** Rendered square size in dp. Matches expo-splash-screen imageWidth when framing="splash". */
  size?: number;
  /**
   * "splash" uses the full 1024x1024 viewBox to align 1:1 with assets/splash-icon.png.
   * "tight" frames the character closely to match assets/sonia-avatar.png inside badges.
   */
  framing?: 'splash' | 'tight';
  /** Pause animations externally if needed (still respects system Reduce Motion). */
  paused?: boolean;
}

export function AnimatedSoniaAvatar({
  size = 200,
  framing = 'tight',
  paused = false,
}: AnimatedSoniaAvatarProps) {
  const reducedMotion = useReducedMotion();
  const isStatic = reducedMotion || paused;

  const floatProgress = useRef(new Animated.Value(0)).current;
  const eyeScaleY = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (isStatic) {
      floatProgress.setValue(0);
      eyeScaleY.setValue(1);
      return;
    }

    const floatAnim = Animated.loop(
      Animated.sequence([
        Animated.timing(floatProgress, {
          toValue: 1,
          duration: 1400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatProgress, {
          toValue: 0,
          duration: 1400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );

    const blinkLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(eyeScaleY, {
          toValue: 0.1,
          duration: 95,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(eyeScaleY, {
          toValue: 1,
          duration: 115,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.delay(2850),
      ]),
    );

    // Trigger the first blink early (~420ms) so users catch it during a ~1s splash
    const blinkSequence = Animated.sequence([Animated.delay(420), blinkLoop]);

    floatAnim.start();
    blinkSequence.start();

    return () => {
      floatAnim.stop();
      blinkSequence.stop();
    };
  }, [isStatic, floatProgress, eyeScaleY]);

  const { viewBox, extent, centerY } = VIEWBOX_CONFIG[framing];
  const scale = size / extent;

  const hatPivotOffset = (340 - centerY) * scale;
  const eyesPivotOffset = (578 - centerY) * scale;

  const headTranslateY = floatProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -16 * scale],
  });

  const hatTranslateY = floatProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -19 * scale],
  });

  const hatRotate = floatProgress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '-2.8deg'],
  });

  return (
    <View
      style={[styles.container, { width: size, height: size }]}
      accessible
      accessibilityRole="image"
      accessibilityLabel="SonIA"
    >
      {/* Layer 1: Chef bun / moño */}
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          !isStatic && {
            transform: [
              { translateY: hatTranslateY },
              { translateY: hatPivotOffset },
              { rotate: hatRotate },
              { translateY: -hatPivotOffset },
            ],
          },
        ]}
      >
        <Svg width={size} height={size} viewBox={viewBox}>
          <Path
            d="M424 345C395 325 382 302 382 272C382 215 438 173 512 173S642 215 642 272C642 302 629 325 600 345Z"
            fill={MARK_SAGE}
            stroke={MARK_SAGE_DARK}
            strokeWidth={20}
            strokeLinejoin="round"
          />
          <Path
            d="M424 345C435 305 589 305 600 345M462 305C432 265 440 205 480 178M562 305C592 265 584 205 544 178"
            fill="none"
            stroke={MARK_SAGE_DARK}
            strokeWidth={16}
            strokeLinecap="round"
          />
        </Svg>
      </Animated.View>

      {/* Layer 2: Head, screen, glasses & smile (with nested blinking eyes) */}
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          !isStatic && {
            transform: [{ translateY: headTranslateY }],
          },
        ]}
      >
        <Svg width={size} height={size} viewBox={viewBox}>
          <Rect
            x="200"
            y="336"
            width="624"
            height="496"
            rx="100"
            fill={MARK_PAPER}
            stroke={MARK_SAGE_DARK}
            strokeWidth={22}
          />
          <Rect
            x="268"
            y="440"
            width="488"
            height="312"
            rx="60"
            fill="none"
            stroke={MARK_SAGE_DARK}
            strokeWidth={16}
          />
          <G fill="none" stroke={MARK_WALNUT} strokeWidth={20} strokeLinecap="round">
            <Circle cx="401" cy="578" r="78" />
            <Circle cx="623" cy="578" r="78" />
            <Path d="M479 570Q512 548 545 570M306 574H323M701 574H718" />
            <Path d="M454 694Q512 740 570 694" />
          </G>
        </Svg>

        {/* Layer 3: Eyes (inherits head float, blinks around eye center y=578) */}
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            !isStatic && {
              transform: [
                { translateY: eyesPivotOffset },
                { scaleY: eyeScaleY },
                { translateY: -eyesPivotOffset },
              ],
            },
          ]}
        >
          <Svg width={size} height={size} viewBox={viewBox}>
            <Path
              d="M376 592C384 558 426 558 434 592M590 592C598 558 640 558 648 592"
              fill="none"
              stroke={MARK_WALNUT}
              strokeWidth={20}
              strokeLinecap="round"
            />
          </Svg>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    overflow: 'visible',
  },
});
