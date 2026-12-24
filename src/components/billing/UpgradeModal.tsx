import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ScrollView,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@clerk/expo';
import { useSettingsStore } from '../../stores/useSettingsStore';
import {
  computeEntitlementStatus,
  subscriptionService,
} from '../../services/billing/SubscriptionService';
import { PRO_PLAN_FEATURES, TRIAL_DURATION_DAYS } from '../../config/managedTier';
import { showAlert } from '../../stores/useAlertStore';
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

interface UpgradeModalProps {
  visible: boolean;
  onClose: () => void;
  onSwitchToByok: () => void;
}

export function UpgradeModal({ visible, onClose, onSwitchToByok }: UpgradeModalProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { userId } = useAuth();
  const { trialStartedAt, trialExpiresAt, proExpiresAt } = useSettingsStore();
  const [purchasing, setPurchasing] = useState(false);

  const entitlement = computeEntitlementStatus(trialStartedAt, trialExpiresAt, proExpiresAt);

  const handleSubscribe = async () => {
    setPurchasing(true);
    try {
      const result = await subscriptionService.purchasePro(userId || 'guest');
      onClose();
      showAlert(
        result.status === 'purchased' ? '¡Plan Pro activado!' : 'Plan Pro próximamente',
        result.message || 'Pronto podrás activar tu suscripción directamente desde la app.',
        undefined,
        'sparkles',
      );
    } finally {
      setPurchasing(false);
    }
  };

  const statusCopy = (() => {
    if (entitlement.status === 'pro_active') {
      return `Plan Pro activo (${entitlement.daysRemaining} días restantes)`;
    }
    if (entitlement.status === 'trial_active') {
      const dayLabel = entitlement.daysRemaining === 1 ? 'día restante' : 'días restantes';
      return `Prueba gratuita activa · ${entitlement.daysRemaining} ${dayLabel}`;
    }
    if (entitlement.status === 'trial_expired') {
      return `Tu prueba de ${TRIAL_DURATION_DAYS} días ha finalizado`;
    }
    return `Incluye ${TRIAL_DURATION_DAYS} días de prueba gratuita con cuenta`;
  })();

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.handleBar}>
            <View style={styles.handle} />
          </View>

          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <View style={styles.header}>
              <View style={{ width: 44, height: 44, borderRadius: borderRadius.md, backgroundColor: colors.surfaceMint, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm }}>
                <Ionicons name="sparkles" size={22} color={colors.primaryDark} />
              </View>
              <Text style={styles.title}>Plan Pro — Todo Listo</Text>
              <Text style={styles.subtitle}>
                Cocina sin preocuparte por claves ni configuraciones técnicas.
              </Text>
            </View>

            <View
              style={[
                styles.statusBadge,
                entitlement.status === 'trial_expired' && styles.statusBadgeExpired,
              ]}
            >
              <Ionicons
                name={
                  entitlement.status === 'trial_expired'
                    ? 'time-outline'
                    : 'sparkles-outline'
                }
                size={16}
                color={
                  entitlement.status === 'trial_expired' ? colors.error : colors.primaryDark
                }
              />
              <Text
                style={[
                  styles.statusText,
                  entitlement.status === 'trial_expired' && styles.statusTextExpired,
                ]}
              >
                {statusCopy}
              </Text>
            </View>

            <View style={styles.featuresCard}>
              {PRO_PLAN_FEATURES.map((feature) => (
                <View key={feature} style={styles.featureRow}>
                  <Ionicons
                    name="checkmark-circle"
                    size={18}
                    color={colors.primaryDark}
                    style={styles.featureIcon}
                  />
                  <Text style={styles.featureText}>{feature}</Text>
                </View>
              ))}
            </View>

            <TouchableOpacity
              style={[styles.primaryBtn, purchasing && styles.btnDisabled]}
              onPress={handleSubscribe}
              disabled={purchasing}
              activeOpacity={0.85}
            >
              {purchasing ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.primaryBtnText}>Suscribirme al Plan Pro</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={() => {
                onClose();
                onSwitchToByok();
              }}
              activeOpacity={0.8}
            >
              <Ionicons
                name="key-outline"
                size={16}
                color={colors.text}
                style={{ marginRight: 6 }}
              />
              <Text style={styles.secondaryBtnText}>Usar mis propias claves (BYOK)</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.closeBtn} onPress={onClose} activeOpacity={0.7}>
              <Text style={styles.closeBtnText}>Cerrar</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: Platform.OS === 'ios' ? spacing.xxl : spacing.lg,
    maxHeight: '88%',
    ...shadows.lg,
  },
  handleBar: {
    alignItems: 'center',
    paddingVertical: spacing.xs + 2,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderSoft,
  },
  content: {
    paddingBottom: spacing.sm,
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  title: {
    fontSize: fontSize.xxl,
    fontFamily: fonts.display,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: fontSize.sm,
    fontFamily: fonts.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.xs,
    fontStyle: 'italic',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs + 2,
    backgroundColor: colors.surfaceMint,
    borderWidth: 1,
    borderColor: colors.primaryLight,
    borderRadius: borderRadius.full,
    paddingVertical: spacing.xs + 4,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  statusBadgeExpired: {
    backgroundColor: colors.errorBg,
    borderColor: colors.error,
  },
  statusText: {
    fontSize: fontSize.xs + 1,
    fontFamily: fonts.body,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  statusTextExpired: {
    color: colors.error,
  },
  featuresCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    padding: spacing.md,
    gap: spacing.sm + 2,
    marginBottom: spacing.lg,
    ...shadows.sm,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  featureIcon: {
    marginRight: spacing.sm,
    marginTop: 1,
  },
  featureText: {
    flex: 1,
    fontSize: fontSize.sm,
    fontFamily: fonts.body,
    color: colors.text,
    lineHeight: 20,
  },
  primaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.sm,
  },
  primaryBtnText: {
    color: colors.white,
    fontSize: fontSize.md,
    fontFamily: fonts.body,
    fontWeight: '700',
  },
  btnDisabled: {
    opacity: 0.6,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.sm + 4,
    marginTop: spacing.sm,
  },
  secondaryBtnText: {
    fontSize: fontSize.sm + 1,
    fontFamily: fonts.body,
    fontWeight: '600',
    color: colors.text,
  },
  closeBtn: {
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  closeBtnText: {
    fontSize: fontSize.xs + 1,
    fontFamily: fonts.body,
    color: colors.textSecondary,
    textDecorationLine: 'underline',
  },
});
