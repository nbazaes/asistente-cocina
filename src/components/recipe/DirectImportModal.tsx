import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useRepositories } from '../../data/repositories/RepositoryProvider';
import { useRecipeStore } from '../../stores/useRecipeStore';
import { useAlertStore, showAlert } from '../../stores/useAlertStore';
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

interface DirectImportModalProps {
  visible: boolean;
  onClose: () => void;
  onImportSuccess?: (recipeId: string) => void;
}

export function DirectImportModal({ visible, onClose, onImportSuccess }: DirectImportModalProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { recipeRepository } = useRepositories();
  const { importRecipe } = useRecipeStore();
  const { user } = useUser();
  const { getToken } = useAuth();

  const [inputCode, setInputCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handlePasteClipboard = async () => {
    try {
      const text = await Clipboard.getStringAsync();
      if (text) {
        setInputCode(text.trim());
        setErrorMessage(null);
      }
    } catch (e) {
      console.warn('Error reading clipboard:', e);
    }
  };

  const handleImport = async () => {
    if (!inputCode.trim()) {
      setErrorMessage('Por favor introduce un código o texto de receta.');
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    try {
      const token = await getToken();
      const imported = await importRecipe(
        recipeRepository,
        inputCode.trim(),
        user?.id ?? null,
        token
      );

      setLoading(false);
      setInputCode('');
      onClose();

      showAlert(
        '¡Receta importada!',
        `"${imported.name}" se ha añadido correctamente a tu recetario.`,
        undefined,
        'sparkles',
      );

      if (onImportSuccess) {
        onImportSuccess(imported.id);
      }
    } catch (err: any) {
      setLoading(false);
      setErrorMessage(
        err.message || 'No se pudo importar la receta. Revisa que el código sea correcto.'
      );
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
            <Ionicons name="cloud-download-outline" size={20} color={colors.primaryDark} style={{ marginBottom: spacing.xs }} />
            <Text style={styles.title}>Importar Receta</Text>
            <Text style={styles.subtitle}>
              Introduce el código de 6 caracteres o pega el mensaje completo compartido
            </Text>
          </View>

          {errorMessage && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          )}

          <View style={styles.form}>
            <Text style={styles.label}>Código o Mensaje Compartido</Text>
            <TextInput
              style={styles.input}
              placeholder="Ej. 927F4A o pega el mensaje completo"
              placeholderTextColor={colors.textLight}
              value={inputCode}
              onChangeText={(text) => {
                setInputCode(text);
                setErrorMessage(null);
              }}
              autoCapitalize="none"
              autoCorrect={false}
              multiline
              textAlignVertical="top"
            />

            <TouchableOpacity style={styles.pasteBtn} onPress={handlePasteClipboard} activeOpacity={0.7}>
              <Ionicons name="clipboard-outline" size={14} color={colors.primaryDark} style={{ marginRight: 6 }} />
              <Text style={styles.pasteBtnText}>Pegar desde el portapapeles</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.primaryBtn, loading && styles.btnDisabled]}
              onPress={handleImport}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <>
                  <Ionicons name="cloud-download-outline" size={18} color={colors.white} style={{ marginRight: 8 }} />
                  <Text style={styles.primaryBtnText}>Importar a mis Recetas</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.closeBtn} onPress={onClose} activeOpacity={0.7}>
            <Text style={styles.closeBtnText}>Cancelar</Text>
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
  errorBox: {
    backgroundColor: colors.errorBg,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.error,
  },
  errorText: {
    color: colors.error,
    fontSize: fontSize.sm,
    fontFamily: fonts.body,
    fontWeight: '600',
    textAlign: 'center',
  },
  form: {
    gap: spacing.xs + 2,
  },
  label: {
    fontSize: fontSize.xs + 1,
    fontFamily: fonts.body,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.xs,
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    minHeight: 76,
    maxHeight: 140,
    fontSize: fontSize.md,
    fontFamily: fonts.body,
    color: colors.text,
  },
  pasteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.xs + 2,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    marginTop: 2,
  },
  pasteBtnText: {
    fontSize: fontSize.xs,
    fontFamily: fonts.body,
    fontWeight: '600',
    color: colors.primaryDark,
  },
  primaryBtn: {
    flexDirection: 'row',
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
    ...shadows.sm,
  },
  primaryBtnText: {
    color: colors.white,
    fontSize: fontSize.sm + 1,
    fontFamily: fonts.body,
    fontWeight: '700',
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
