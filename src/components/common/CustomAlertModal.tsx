import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TouchableWithoutFeedback,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAlertStore, type AlertButton } from '../../stores/useAlertStore';
import {
  useTheme,
  useThemedStyles,
  type ThemeColors,
  fonts,
  fontSize,
  borderRadius,
  shadows,
  spacing,
} from '../../theme';

function getAlertIoniconsName(icon?: string): keyof typeof Ionicons.glyphMap {
  if (!icon) return 'information-circle-outline';
  switch (icon) {
    case 'trash-outline':
    case '🗑️':
      return 'trash-outline';
    case 'alert-circle-outline':
    case '⚠️':
      return 'alert-circle-outline';
    case 'cloud-upload-outline':
    case 'cloud-outline':
    case '☁️':
      return 'cloud-upload-outline';
    case 'sparkles':
    case '✨':
      return 'sparkles';
    case 'download-outline':
    case '📥':
      return 'download-outline';
    case 'checkmark-circle-outline':
    case '✓':
      return 'checkmark-circle-outline';
    case 'information-circle-outline':
    case '✦':
    default:
      if (icon in Ionicons.glyphMap) {
        return icon as keyof typeof Ionicons.glyphMap;
      }
      return 'information-circle-outline';
  }
}

export function CustomAlertModal() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const visible = useAlertStore((s) => s.visible);
  const config = useAlertStore((s) => s.config);
  const hideAlert = useAlertStore((s) => s.hideAlert);

  if (!visible || !config) return null;

  const { title, message, icon, buttons = [{ text: 'Aceptar', style: 'primary' }] } = config;

  const handleButtonPress = (btn: AlertButton) => {
    hideAlert();
    if (btn.onPress) {
      // Small timeout to allow modal animation to dismiss cleanly
      setTimeout(() => {
        btn.onPress?.();
      }, 50);
    }
  };

  const isDestructive = buttons.some((b) => b.style === 'destructive');
  const isSingle = buttons.length === 1;
  const isTwoButtons = buttons.length === 2;
  const ioniconName = getAlertIoniconsName(icon);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={hideAlert}
    >
      <TouchableWithoutFeedback onPress={hideAlert}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback onPress={() => {}}>
            <View style={styles.card}>
              {/* Icon Badge */}
              <View
                style={[
                  styles.iconCircle,
                  isDestructive ? styles.iconCircleDestructive : styles.iconCircleDefault,
                ]}
              >
                <Ionicons
                  name={ioniconName}
                  size={26}
                  color={isDestructive ? colors.error : colors.primaryDark}
                />
              </View>

              {/* Title */}
              <Text style={styles.title}>{title}</Text>

              {/* Decorative flourish */}
              <Ionicons name="sparkles-outline" size={16} color={colors.primaryDark} />

              {/* Message */}
              {message ? <Text style={styles.message}>{message}</Text> : null}

              {/* Action Buttons */}
              <View
                style={[
                  styles.buttonsContainer,
                  isTwoButtons ? styles.buttonsRow : styles.buttonsColumn,
                ]}
              >
                {buttons.map((btn, index) => {
                  const isCancel = btn.style === 'cancel';
                  const isDestruct = btn.style === 'destructive';

                  return (
                    <TouchableOpacity
                      key={index}
                      style={[
                        styles.btn,
                        isSingle && styles.btnFull,
                        isTwoButtons && styles.btnHalf,
                        isCancel && styles.btnCancel,
                        isDestruct && styles.btnDestructive,
                        !isCancel && !isDestruct && styles.btnPrimary,
                      ]}
                      onPress={() => handleButtonPress(btn)}
                      activeOpacity={0.8}
                    >
                      <Text
                        style={[
                          styles.btnText,
                          isCancel && styles.btnTextCancel,
                          isDestruct && styles.btnTextDestructive,
                          !isCancel && !isDestruct && styles.btnTextPrimary,
                        ]}
                      >
                        {btn.text}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(38, 30, 24, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg + 4,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg + 4,
    paddingBottom: spacing.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borderSoft,
    ...shadows.lg,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.sm,
    borderWidth: 1,
  },
  iconCircleDefault: {
    backgroundColor: colors.surfaceMint,
    borderColor: 'rgba(74, 124, 89, 0.2)',
  },
  iconCircleDestructive: {
    backgroundColor: colors.surfaceRose,
    borderColor: 'rgba(192, 92, 70, 0.2)',
  },
  iconText: {
    fontSize: 24,
  },
  title: {
    fontSize: fontSize.lg + 1,
    fontFamily: fonts.heading,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  flourish: {
    fontSize: 10,
    color: colors.primary,
    marginTop: 2,
    marginBottom: spacing.xs,
    letterSpacing: 2,
  },
  message: {
    fontSize: fontSize.sm + 1,
    fontFamily: fonts.body,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: spacing.md,
    paddingHorizontal: spacing.xs,
  },
  buttonsContainer: {
    width: '100%',
    marginTop: spacing.xs,
  },
  buttonsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    justifyContent: 'center',
  },
  buttonsColumn: {
    flexDirection: 'column',
    gap: spacing.xs + 2,
  },
  btn: {
    paddingVertical: spacing.sm + 4,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.sm,
  },
  btnFull: {
    width: '100%',
  },
  btnHalf: {
    flex: 1,
  },
  btnPrimary: {
    backgroundColor: colors.primary,
  },
  btnDestructive: {
    backgroundColor: colors.error,
  },
  btnCancel: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    elevation: 0,
    shadowOpacity: 0,
  },
  btnText: {
    fontSize: fontSize.sm + 1,
    fontFamily: fonts.body,
    fontWeight: '700',
  },
  btnTextPrimary: {
    color: colors.white,
  },
  btnTextDestructive: {
    color: colors.white,
  },
  btnTextCancel: {
    color: colors.textSecondary,
  },
});
