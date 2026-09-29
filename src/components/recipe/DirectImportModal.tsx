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
  Alert,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useRepositories } from '../../data/repositories/RepositoryProvider';
import { useRecipeStore } from '../../stores/useRecipeStore';
import { useUser, useAuth } from '@clerk/expo';
import { colors, spacing, fontSize, borderRadius, fonts, shadows } from '../../theme';

interface DirectImportModalProps {
  visible: boolean;
  onClose: () => void;
  onImportSuccess?: (recipeId: string) => void;
}

export function DirectImportModal({ visible, onClose, onImportSuccess }: DirectImportModalProps) {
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

      Alert.alert(
        '¡Receta Importada!',
        `"${imported.name}" se ha añadido correctamente a tus recetas.`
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
          <View style={styles.header}>
            <Text style={styles.title}>Importar Receta</Text>
            <Text style={styles.subtitle}>
              Introduce el código de 6 dígitos o pega el texto compartido
            </Text>
          </View>

          {errorMessage && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          )}

          <View style={styles.form}>
            <Text style={styles.label}>Código o Texto de Receta</Text>
            <TextInput
              style={styles.input}
              placeholder="Ej. COCINA-8A2F o pega el código"
              placeholderTextColor={colors.textSecondary}
              value={inputCode}
              onChangeText={(text) => {
                setInputCode(text);
                setErrorMessage(null);
              }}
              autoCapitalize="characters"
              autoCorrect={false}
            />

            <TouchableOpacity style={styles.pasteBtn} onPress={handlePasteClipboard}>
              <Text style={styles.pasteBtnText}>📋 Pegar desde el portapapeles</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.primaryBtn, loading && styles.btnDisabled]}
              onPress={handleImport}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={colors.surface} />
              ) : (
                <Text style={styles.primaryBtnText}>Importar a mis Recetas</Text>
              )}
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Text style={styles.closeBtnText}>Cancelar</Text>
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
  errorBox: {
    backgroundColor: '#FEE2E2',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
  },
  errorText: {
    color: colors.error,
    fontSize: fontSize.sm,
    fontFamily: fonts.body,
    textAlign: 'center',
  },
  form: {
    gap: spacing.sm,
  },
  label: {
    fontSize: fontSize.sm,
    fontFamily: fonts.body,
    fontWeight: '600',
    color: colors.text,
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: fontSize.md,
    fontFamily: fonts.body,
    color: colors.text,
  },
  pasteBtn: {
    alignSelf: 'flex-start',
    paddingVertical: spacing.xs,
  },
  pasteBtnText: {
    fontSize: fontSize.xs,
    fontFamily: fonts.body,
    fontWeight: '600',
    color: colors.primary,
  },
  primaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.md,
    ...shadows.sm,
  },
  primaryBtnText: {
    color: colors.surface,
    fontSize: fontSize.md,
    fontFamily: fonts.body,
    fontWeight: '700',
  },
  btnDisabled: {
    opacity: 0.6,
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
