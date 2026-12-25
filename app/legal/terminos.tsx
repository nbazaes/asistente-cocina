import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppIcon } from '../../src/components/common/AppIcon';
import {
  TERMS_INTRO,
  TERMS_SECTIONS,
  TERMS_UPDATED_AT,
} from '../../src/constants/legalContent';
import {
  useTheme,
  useThemedStyles,
  type ThemeColors,
  spacing,
  fontSize,
  fonts,
} from '../../src/theme';

export default function TerminosScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
          activeOpacity={0.75}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityLabel="Volver"
        >
          <AppIcon name="arrow-back" size="md" color={colors.primaryDark} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Términos y Condiciones</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + spacing.xl }]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Términos y Condiciones</Text>
        <Text style={styles.updated}>Última actualización: {TERMS_UPDATED_AT}</Text>

        <View style={styles.section}>
          <Text style={styles.text}>{TERMS_INTRO}</Text>
        </View>

        {TERMS_SECTIONS.map((sec) => (
          <View key={sec.heading} style={styles.section}>
            <Text style={styles.heading}>{sec.heading}</Text>
            <Text style={styles.text}>{sec.body}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderSoft,
    },
    backBtn: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.borderSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerTitle: {
      fontSize: fontSize.md,
      fontFamily: fonts.heading,
      fontWeight: '700',
      color: colors.text,
    },
    scrollContent: {
      padding: spacing.lg,
    },
    title: {
      fontSize: fontSize.xxl,
      fontFamily: fonts.display,
      fontWeight: '700',
      color: colors.text,
      marginBottom: spacing.xs,
    },
    updated: {
      fontSize: fontSize.xs,
      fontFamily: fonts.body,
      color: colors.textLight,
      marginBottom: spacing.lg,
    },
    section: {
      marginBottom: spacing.lg,
    },
    heading: {
      fontSize: fontSize.md,
      fontFamily: fonts.heading,
      fontWeight: '700',
      color: colors.primaryDark,
      marginBottom: spacing.xs,
    },
    text: {
      fontSize: fontSize.sm + 1,
      fontFamily: fonts.body,
      color: colors.textSecondary,
      lineHeight: 22,
    },
  });
