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
import * as Clipboard from 'expo-clipboard';
import type { RecipeWithDetails } from '../../data/models';
import { useRecipeStore } from '../../stores/useRecipeStore';
import { useUser, useAuth } from '@clerk/expo';
import { colors, spacing, fontSize, borderRadius, fonts, shadows } from '../../theme';

interface DirectShareModalProps {
  visible: boolean;
  recipe: RecipeWithDetails | null;
  onClose: () => void;
}

export function DirectShareModal({ visible, recipe, onClose }: DirectShareModalProps) {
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
          <View style={styles.header}>
            <Text style={styles.title}>Compartir Receta</Text>
            <Text style={styles.subtitle}>
              Envía "{recipe.name}" a tus amigos o familiares
            </Text>
          </View>

          <View style={styles.codeCard}>
            <Text style={styles.codeLabel}>Código de Receta</Text>
            <Text style={styles.codeText}>{recipe.shareCode || 'COCINA-...'}</Text>
            <Text style={styles.codeHint}>
              Tu contacto puede ingresar este código en su app para importar la receta directamente.
            </Text>
          </View>

          <View style={styles.actions}>
            <TouchableOpacity style={styles.shareBtn} onPress={handleNativeShare}>
              <Text style={styles.shareBtnText}>Compartir por WhatsApp / Apps</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.copyBtn} onPress={handleCopyCode}>
              <Text style={styles.copyBtnText}>
                {copiedCode ? '✓ ¡Código copiado!' : 'Copiar solo el código'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.copySecondaryBtn} onPress={handleCopyFull}>
              <Text style={styles.copySecondaryBtnText}>
                {copiedAll ? '✓ ¡Datos completos copiados!' : 'Copiar código con datos completos'}
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Text style={styles.closeBtnText}>Cerrar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: colors.background,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: Platform.OS === 'ios' ? spacing.xxl : spacing.lg,
    ...shadows.lg,
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing.lg,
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
  },
  codeCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    marginBottom: spacing.lg,
    ...shadows.sm,
  },
  codeLabel: {
    fontSize: fontSize.xs,
    fontFamily: fonts.body,
    fontWeight: '600',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.xs,
  },
  codeText: {
    fontSize: fontSize.xxl,
    fontFamily: fonts.display,
    fontWeight: '700',
    color: colors.primary,
    letterSpacing: 2,
    marginVertical: spacing.xs,
  },
  codeHint: {
    fontSize: fontSize.xs,
    fontFamily: fonts.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  actions: {
    gap: spacing.sm,
  },
  shareBtn: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.md,
    alignItems: 'center',
    ...shadows.sm,
  },
  shareBtnText: {
    color: colors.surface,
    fontSize: fontSize.md,
    fontFamily: fonts.body,
    fontWeight: '600',
  },
  copyBtn: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  copyBtnText: {
    color: colors.primary,
    fontSize: fontSize.md,
    fontFamily: fonts.body,
    fontWeight: '600',
  },
  copySecondaryBtn: {
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  copySecondaryBtnText: {
    fontSize: fontSize.xs,
    fontFamily: fonts.body,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  closeBtn: {
    alignItems: 'center',
    marginTop: spacing.md,
    paddingVertical: spacing.sm,
  },
  closeBtnText: {
    fontSize: fontSize.sm,
    fontFamily: fonts.body,
    color: colors.textSecondary,
  },
});
