import React, { useEffect, useRef } from 'react';
import { Tabs } from 'expo-router';
import { Animated, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppIcon, type AppIconName } from '../../src/components/common/AppIcon';
import { useReducedMotion } from '../../src/components/motion';
import { useTheme, useThemedStyles, type ThemeColors, fonts, borderRadius } from '../../src/theme';

type TabName = 'home' | 'recipes' | 'settings';

const TAB_ICON_MAP: Record<TabName, { active: AppIconName; inactive: AppIconName }> = {
  home: { active: 'home', inactive: 'home-outline' },
  recipes: { active: 'book', inactive: 'book-outline' },
  settings: { active: 'options', inactive: 'options-outline' },
};

function TabIcon({ name, focused }: { name: TabName; focused: boolean }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const reducedMotion = useReducedMotion();
  const anim = useRef(new Animated.Value(focused ? 1 : 0)).current;
  const iconConfig = TAB_ICON_MAP[name];
  const iconName = focused ? iconConfig.active : iconConfig.inactive;

  useEffect(() => {
    if (reducedMotion) {
      anim.setValue(focused ? 1 : 0);
      return;
    }
    Animated.spring(anim, {
      toValue: focused ? 1 : 0,
      useNativeDriver: true,
      speed: 24,
      bounciness: 5,
    }).start();
  }, [focused, anim, reducedMotion]);

  const scale = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.92, 1.04],
  });

  return (
    <Animated.View
      style={[
        styles.iconPill,
        focused && styles.iconPillFocused,
        !reducedMotion && { transform: [{ scale }] },
      ]}
    >
      <AppIcon
        name={iconName}
        size="md"
        color={focused ? colors.primaryDark : colors.textSecondary}
      />
    </Animated.View>
  );
}

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primaryDark,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 64 + insets.bottom,
          paddingBottom: Math.max(8, insets.bottom),
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          fontFamily: fonts.body,
          marginTop: 2,
          letterSpacing: 0.1,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Inicio',
          tabBarIcon: ({ focused }) => <TabIcon name="home" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="recipes"
        options={{
          title: 'Recetario',
          tabBarIcon: ({ focused }) => <TabIcon name="recipes" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Ajustes',
          tabBarIcon: ({ focused }) => <TabIcon name="settings" focused={focused} />,
        }}
      />
    </Tabs>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  iconPill: {
    width: 52,
    height: 30,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconPillFocused: {
    backgroundColor: colors.surfaceMint,
    borderWidth: 1,
    borderColor: colors.surfaceSageStrong,
  },
});
