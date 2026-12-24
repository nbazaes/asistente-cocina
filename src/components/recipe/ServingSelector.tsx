import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  useTheme,
  useThemedStyles,
  type ThemeColors,
  borderRadius,
  fonts,
  shadows,
  spacing,
} from '../../theme';

interface ServingSelectorProps {
  value: number;
  onChange: (value: number) => void;
  baseServing: number;
  min?: number;
  max?: number;
}

export function ServingSelector({
  value,
  onChange,
  baseServing,
  min = 1,
  max = 24,
}: ServingSelectorProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const decrease = () => {
    if (value > min) onChange(value - 1);
  };

  const increase = () => {
    if (value < max) onChange(value + 1);
  };

  const isScaled = value !== baseServing;
  const ratio = (value / baseServing).toFixed(1);

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[styles.btn, value <= min && styles.btnDisabled]}
        onPress={decrease}
        disabled={value <= min}
        activeOpacity={0.7}
      >
        <Ionicons
          name="remove"
          size={18}
          color={value <= min ? colors.textLight : colors.white}
        />
      </TouchableOpacity>

      <View style={styles.valueContainer}>
        <Text style={[styles.value, isScaled && styles.valueScaled]}>{value}</Text>
        <Text style={styles.label}>
          {value === 1 ? 'porción' : 'porciones'}
        </Text>
        {isScaled ? (
          <View style={styles.ratioPill}>
            <Text style={styles.ratioText}>×{ratio}</Text>
          </View>
        ) : (
          <Text style={styles.baseLabel}>(base original)</Text>
        )}
      </View>

      <TouchableOpacity
        style={[styles.btn, value >= max && styles.btnDisabled]}
        onPress={increase}
        disabled={value >= max}
        activeOpacity={0.7}
      >
        <Ionicons
          name="add"
          size={18}
          color={value >= max ? colors.textLight : colors.white}
        />
      </TouchableOpacity>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
    paddingVertical: spacing.xs,
  },
  btn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.sm,
  },
  btnDisabled: {
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.borderSoft,
  },
  btnText: {
    color: colors.white,
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 24,
  },
  btnTextDisabled: {
    color: colors.textLight,
  },
  valueContainer: {
    alignItems: 'center',
    minWidth: 90,
  },
  value: {
    fontSize: 34,
    fontWeight: '700',
    fontFamily: fonts.heading,
    color: colors.text,
  },
  valueScaled: {
    color: colors.primaryDark,
  },
  label: {
    fontSize: 12,
    fontFamily: fonts.body,
    color: colors.textSecondary,
    marginTop: -2,
    fontWeight: '500',
  },
  ratioPill: {
    marginTop: 3,
    backgroundColor: colors.surfaceMint,
    paddingHorizontal: 8,
    paddingVertical: 1,
    borderRadius: borderRadius.full,
  },
  ratioText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primaryDark,
    fontFamily: fonts.body,
  },
  baseLabel: {
    fontSize: 10,
    fontFamily: fonts.body,
    color: colors.textLight,
    marginTop: 3,
  },
});
