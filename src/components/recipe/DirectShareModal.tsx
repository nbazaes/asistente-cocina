import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Share,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import type { RecipeWithDetails } from '../../data/models';
import { useRepositories } from '../../data/repositories/RepositoryProvider';
import { useRecipeStore } from '../../stores/useRecipeStore';
import type { ShareResult } from '../../services/sync/CloudSyncService';
import { isValidShareCode } from '../../services/sync/recipeShareCodec';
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
  onShareCodeUpdated?: (shareCode: string) => void;
}

export function DirectShareModal({
  visible,
  recipe,
  onClose,
  onShareCodeUpdated,
}: DirectShareModalProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { recipeRepository } = useRepositories();
  const { shareRecipe } = useRecipeStore();
  const { user } = useUser();
  const { getToken } = useAuth();
  const [shareResult, setShareResult] = useState<ShareResult | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedAll, setCopiedAll] = useState(false);

  const authorName = user?.fullName || user?.firstName || 'Chef';

  useEffect(() => {
    if (!visible || !recipe) {
      setShareResult(null);
      setPreparing(false);
      setCopiedCode(false);
      setCopiedAll(false);
      return;
    }

    let cancelled = false;
    setPreparing(true);

    (async () => {
      try {
        const token = await getToken().catch(() => null);
        const result = await shareRecipe(recipe, authorName, token, recipeRepository);
        if (cancelled) return;
        setShareResult(result);
        if (result.shareCode && result.shareCode !== recipe.shareCode) {
          onShareCodeUpdated?.(result.shareCode);
        }
      } catch (e) {
        console.warn('Error preparing share recipe:', e);
      } finally {
        if (!cancelled) {
          setPreparing(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [visible, recipe?.id]);

  if (!recipe) return null;

  const ensureShareResult = async (): Promise<ShareResult> => {
    if (shareResult) return shareResult;
    const token = await getToken().catch(() => null);
    const result = await shareRecipe(recipe, authorName, token, recipeRepository);
    setShareResult(result);
    if (result.shareCode && result.shareCode !== recipe.shareCode) {
      onShareCodeUpdated?.(result.shareCode);
    }
    return result;
  };

  const handleCopyCode = async () => {
    const result = await ensureShareResult();
    await Clipboard.setStringAsync(result.shareCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2500);
  };

  const handleCopyFull = async () => {
    const result = await ensureShareResult();
    await Clipboard.setStringAsync(result.shareText);
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 2500);
  };

  const handleNativeShare = async () => {
    const result = await ensureShareResult();
    try {
      await Share.share({
        title: `Receta: ${recipe.name}`,
        message: result.shareText,
      });
    } catch (e) {
      console.warn('Error sharing recipe:', e);
    }
  };

  const displayedCode =
    shareResult?.shareCode ||
    (isValidShareCode(recipe.shareCode) ? recipe.shareCode.trim().toUpperCase() : null);
  const canUseShortCode = shareResult ? shareResult.cloudSynced : Boolean(displayedCode);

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
            {preparing && !displayedCode ? (
              <View style={styles.loadingRow}>
                <ActivityIndicator size="small" color={colors.primaryDark} />
                <Text style={styles.codeHint}>Preparando receta para compartir...</Text>
              </View>
            ) : canUseShortCode && displayedCode ? (
              <>
                <Text style={styles.codeLabel}>Código de 6 Caracteres</Text>
                <Text style={styles.codeText}>{displayedCode}</Text>
                <Text style={styles.codeHint}>
                  Quien reciba este código puede escribirlo en "Importar Receta" o pegar el mensaje completo.
                </Text>
              </>
            ) : (
              <>
                <Text style={styles.codeLabel}>Compartir sin conexión</Text>
                <Text style={styles.codeHint}>
                  El código corto requiere conexión a la nube. Envía o copia el mensaje completo para que otra persona pueda importarlo directamente en su app.
                </Text>
              </>
            )}
          </View>

          <View style={styles.actions}>
            <TouchableOpacity
              style={[styles.shareBtn, preparing && styles.btnDisabled]}
              onPress={handleNativeShare}
              disabled={preparing}
              activeOpacity={0.85}
            >
              <Ionicons name="share-social-outline" size={18} color={colors.white} style={{ marginRight: 8 }} />
              <Text style={styles.shareBtnText}>Compartir por WhatsApp u otras Apps</Text>
            </TouchableOpacity>

            {canUseShortCode && displayedCode && (
              <TouchableOpacity
                style={[styles.copyBtn, preparing && styles.btnDisabled]}
                onPress={handleCopyCode}
                disabled={preparing}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={copiedCode ? 'checkmark-circle' : 'copy-outline'}
                  size={18}
                  color={colors.primaryDark}
                  style={{ marginRight: 8 }}
                />
                <Text style={styles.copyBtnText}>
                  {copiedCode ? '¡Código copiado al portapapeles!' : 'Copiar código de 6 caracteres'}
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[canUseShortCode ? styles.copySecondaryBtn : styles.copyBtn, preparing && styles.btnDisabled]}
              onPress={handleCopyFull}
              disabled={preparing}
              activeOpacity={0.75}
            >
              <Ionicons
                name={copiedAll ? 'checkmark-circle' : 'document-text-outline'}
                size={canUseShortCode ? 15 : 18}
                color={canUseShortCode ? colors.textSecondary : colors.primaryDark}
                style={{ marginRight: canUseShortCode ? 6 : 8 }}
              />
              <Text style={canUseShortCode ? styles.copySecondaryBtnText : styles.copyBtnText}>
                {copiedAll ? '¡Mensaje completo copiado!' : 'Copiar mensaje completo'}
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
  loadingRow: {
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
  },
  btnDisabled: {
    opacity: 0.6,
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
