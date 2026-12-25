import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import { AppIcon, type AppIconName } from '../common/AppIcon';
import { useReducedMotion } from '../motion';
import {
  useTheme,
  useThemedStyles,
  type ThemeColors,
  spacing,
  fontSize,
  borderRadius,
  shadows,
  fonts,
} from '../../theme';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface SettingsSectionCardProps {
  title: string;
  subtitle: string;
  icon?: AppIconName;
  customIcon?: React.ReactNode;
  expanded: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}

export function SettingsSectionCard({
  title,
  subtitle,
  icon,
  customIcon,
  expanded,
  onToggle,
  children,
}: SettingsSectionCardProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const reducedMotion = useReducedMotion();

  const handlePress = () => {
    if (!reducedMotion) {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    }
    onToggle();
  };

  return (
    <View style={styles.card}>
      <TouchableOpacity
        style={styles.headerRow}
        onPress={handlePress}
        activeOpacity={0.75}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={`${title}: ${subtitle}`}
      >
        <View style={styles.iconWrap}>
          {customIcon ?? <AppIcon name={icon ?? 'settings-outline'} size="md" color={colors.primaryDark} />}
        </View>
        <View style={styles.headerText}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        </View>
        <AppIcon
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size="sm"
          color={colors.textSecondary}
        />
      </TouchableOpacity>

      {expanded ? <View style={styles.body}>{children}</View> : null}
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.surface,
      borderRadius: borderRadius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: spacing.md,
      overflow: 'hidden',
      ...shadows.sm,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.md,
      minHeight: 64,
      gap: spacing.sm + 4,
    },
    iconWrap: {
      width: 38,
      height: 38,
      borderRadius: borderRadius.sm,
      backgroundColor: colors.surfaceMint,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerText: {
      flex: 1,
    },
    title: {
      fontSize: fontSize.md,
      fontFamily: fonts.heading,
      fontWeight: '700',
      color: colors.text,
    },
    subtitle: {
      fontSize: fontSize.xs + 1,
      fontFamily: fonts.body,
      color: colors.textSecondary,
      marginTop: 2,
    },
    body: {
      paddingHorizontal: spacing.md,
      paddingBottom: spacing.md,
      paddingTop: spacing.xs,
      borderTopWidth: 1,
      borderTopColor: colors.borderSoft,
    },
  });
