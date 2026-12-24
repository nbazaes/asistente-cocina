import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Share,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import type { RecipeWithDetails } from '../../data/models';
import { useRecipeStore } from '../../stores/useRecipeStore';
import { useUser, useAuth } from '@clerk/expo';
import {
  useTheme,
  useThemedStyles,
  type ThemeColors,
  spacing,
  fontSize,
  borderRadius,
  fonts,
  shadows,
} from '../../theme';

interface DirectShareModalProps {
  visible: boolean;
  recipe: RecipeWithDetails | null;
  onClose: () => void;
}

export function DirectShareModal({ visible, recipe, onClose }: DirectShareModalProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { shareRecipe } = useRecipeStore();
  const { user } = useUser();
  const { getToken } = useAuth();
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedAll, setCopiedAll] = useState(false);

  if (!recipe) return null;

  const authorName = user?.fullName || user?.firstName || 'Chef';

  const handleCopyCode = async () => {
    const token = await getToken();
    const result = await shareRecipe(recipe, authorName, token);
    await Clipboard.setStringAsync(result.shareCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2500);
  };

  const handleCopyFull = async () => {
    const token = await getToken();
    const result = await shareRecipe(recipe, authorName, token);
    await Clipboard.setStringAsync(result.payloadString);
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 2500);
  };

  const handleNativeShare = async () => {
    const token = await getToken();
    const result = await shareRecipe(recipe, authorName, token);
    try {
      await Share.share({
        title: `Receta: ${recipe.name}`,
        message: result.shareText,
      });
    } catch (e) {
      console.warn('Error sharing recipe:', e);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <View style={styles.topHandleBar}>
            <View style={styles.topHandle} />
          </View>
          <View style={styles.header}>
            <Ionicons name="share-social-outline" size={20} color={colors.primaryDark} style={{ marginBottom: spacing.xs }} />
            <Text style={styles.title}>Compartir Receta</Text>
            <Text style={styles.subtitle}>
              Envía "{recipe.name}" a tus contactos directamente
            </Text>
          </View>

          <View style={styles.codeCard}>
            <Text style={styles.codeLabel}>Código de Receta</Text>
            <Text style={styles.codeText}>{recipe.shareCode || 'COCINA-...'}</Text>
            <Text style={styles.codeHint}>
              Cualquier usuario con la app puede ingresar este código para importar la receta completa con sus ingredientes y pasos.
            </Text>
          </View>

          <View style={styles.actions}>
            <TouchableOpacity style={styles.shareBtn} onPress={handleNativeShare} activeOpacity={0.85}>
              <Ionicons name="share-social-outline" size={18} color={colors.white} style={{ marginRight: 8 }} />
              <Text style={styles.shareBtnText}>Compartir por WhatsApp u otras Apps</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.copyBtn} onPress={handleCopyCode} activeOpacity={0.8}>
              <Ionicons
                name={copiedCode ? 'checkmark-circle' : 'copy-outline'}
                size={18}
                color={colors.primaryDark}
                style={{ marginRight: 8 }}
              />
              <Text style={styles.copyBtnText}>
                {copiedCode ? '¡Código copiado al portapapeles!' : 'Copiar solo el código'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.copySecondaryBtn} onPress={handleCopyFull} activeOpacity={0.7}>
              <Ionicons
                name={copiedAll ? 'checkmark-circle' : 'document-text-outline'}
                size={15}
                color={colors.textSecondary}
                style={{ marginRight: 6 }}
              />
              <Text style={styles.copySecondaryBtnText}>
                {copiedAll ? '¡Datos completos copiados!' : 'Copiar receta con texto completo'}
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.closeBtn} onPress={onClose} activeOpacity={0.7}>
            <Text style={styles.closeBtnText}>Cerrar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: colors.background,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: Platform.OS === 'ios' ? spacing.xxl : spacing.lg,
    ...shadows.lg,
  },
  topHandleBar: {
    alignItems: 'center',
    paddingVertical: spacing.xs + 2,
  },
  topHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderSoft,
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  flourish: {
    fontSize: 16,
    color: colors.primaryLight,
    marginBottom: 2,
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
  codeCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    alignItems: 'center',
    marginBottom: spacing.md,
    ...shadows.sm,
  },
  codeLabel: {
    fontSize: 11,
    fontFamily: fonts.body,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.xs,
  },
  codeText: {
    fontSize: fontSize.xxl + 2,
    fontFamily: fonts.heading,
    fontWeight: '700',
    color: colors.primaryDark,
    letterSpacing: 2,
    marginVertical: spacing.xs,
  },
  codeHint: {
    fontSize: fontSize.xs,
    fontFamily: fonts.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.xs,
    lineHeight: 16,
  },
  actions: {
    gap: spacing.sm,
  },
  shareBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    ...shadows.sm,
  },
  shareBtnText: {
    color: colors.white,
    fontSize: fontSize.sm + 1,
    fontFamily: fonts.body,
    fontWeight: '700',
  },
  copyBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
  },
  copyBtnText: {
    color: colors.primaryDark,
    fontSize: fontSize.sm + 1,
    fontFamily: fonts.body,
    fontWeight: '700',
  },
  copySecondaryBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  copySecondaryBtnText: {
    fontSize: fontSize.xs + 1,
    fontFamily: fonts.body,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  closeBtn: {
    alignItems: 'center',
    marginTop: spacing.sm,
    paddingVertical: spacing.sm,
  },
  closeBtnText: {
    fontSize: fontSize.xs + 1,
    fontFamily: fonts.body,
    color: colors.textSecondary,
    textDecorationLine: 'underline',
  },
});
