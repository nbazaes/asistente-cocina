import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Modal,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { AI_PROVIDERS, getProvider } from '../../services/AIProviderConfig';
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

interface ByokConfigFormProps {
  showSerperField?: boolean;
  showDescription?: boolean;
  saveButtonLabel?: string;
  onSaved?: () => void;
}

export function ByokConfigForm({
  showSerperField = false,
  showDescription = true,
  saveButtonLabel = 'Guardar',
  onSaved,
}: ByokConfigFormProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const {
    apiKey,
    providerId,
    modelId,
    serperApiKey,
    setApiKey,
    clearApiKey,
    setProviderId,
    setModelId,
    setSerperApiKey,
    setAiMode,
    setSearchMode,
  } = useSettingsStore();

  const [keyInput, setKeyInput] = useState(apiKey);
  const [serperInput, setSerperInput] = useState(serperApiKey);
  const [showProviderPicker, setShowProviderPicker] = useState(false);
  const [showModelPicker, setShowModelPicker] = useState(false);

  useEffect(() => {
    setKeyInput(apiKey);
  }, [apiKey]);

  useEffect(() => {
    setSerperInput(serperApiKey);
  }, [serperApiKey]);

  const provider = getProvider(providerId);
  const activeModelId = modelId || provider.defaultModel;
  const currentModel = provider.models.find((m) => m.id === activeModelId);

  const handleSave = () => {
    const trimmedKey = keyInput.trim();
    setAiMode('byok');
    setApiKey(trimmedKey);

    if (showSerperField) {
      setSearchMode('byok');
      setSerperApiKey(serperInput.trim());
    }

    if (onSaved) {
      onSaved();
      return;
    }

    showAlert(
      'Guardado',
      `API key configurada correctamente para ${provider.name}.`,
      undefined,
      'sparkles',
    );
  };

  const handleClear = () => {
    clearApiKey();
    setKeyInput('');
    showAlert('Eliminado', 'API key eliminada correctamente.', undefined, 'trash-outline');
  };

  return (
    <View>
      {showDescription ? (
        <Text style={styles.description}>
          Configura tu API key de IA para usar el asistente de cocina. Soporta OpenAI, OpenRouter,
          DeepSeek, Groq, Mistral, Gemini, Together y xAI.
        </Text>
      ) : null}

      <Text style={styles.label}>Proveedor de IA</Text>
      <TouchableOpacity
        style={styles.picker}
        onPress={() => setShowProviderPicker(true)}
        activeOpacity={0.7}
      >
        <Text style={styles.pickerText}>{provider.name}</Text>
        <Ionicons name="chevron-down" size={16} color={colors.textSecondary} />
      </TouchableOpacity>

      <Text style={styles.label}>Modelo</Text>
      <TouchableOpacity
        style={styles.picker}
        onPress={() => setShowModelPicker(true)}
        activeOpacity={0.7}
      >
        <Text style={styles.pickerText}>{currentModel?.name ?? activeModelId}</Text>
        <Ionicons name="chevron-down" size={16} color={colors.textSecondary} />
      </TouchableOpacity>

      <Text style={styles.label}>API Key de {provider.name}</Text>
      <TextInput
        style={styles.input}
        placeholder="sk-... / gsk_... / xai-..."
        placeholderTextColor={colors.textLight}
        value={keyInput}
        onChangeText={setKeyInput}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
      />
      <Text style={styles.linkHint}>
        Puedes obtener una en <Text style={styles.link}>{provider.websiteURL}</Text>
      </Text>

      {showSerperField ? (
        <>
          <Text style={styles.label}>Serper API Key (opcional — búsqueda web)</Text>
          <TextInput
            style={styles.input}
            placeholder="Clave de serper.dev..."
            placeholderTextColor={colors.textLight}
            value={serperInput}
            onChangeText={setSerperInput}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
          />
          <Text style={styles.linkHint}>
            Opcional para buscar recetas en la web. Gratis en{' '}
            <Text style={styles.link}>https://serper.dev</Text>
          </Text>
        </>
      ) : null}

      <View style={styles.btnRow}>
        <TouchableOpacity style={styles.saveBtn} onPress={handleSave} activeOpacity={0.85}>
          <Text style={styles.saveBtnText}>{saveButtonLabel}</Text>
        </TouchableOpacity>
        {!onSaved && apiKey ? (
          <TouchableOpacity style={styles.clearBtn} onPress={handleClear} activeOpacity={0.8}>
            <Text style={styles.clearBtnText}>Eliminar</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {!onSaved ? (
        apiKey ? (
          <View style={styles.statusRow}>
            <Ionicons name="checkmark-circle" size={16} color={colors.primaryDark} />
            <Text style={styles.statusOk}>API key configurada</Text>
          </View>
        ) : (
          <Text style={styles.statusMissing}>Sin API key configurada</Text>
        )
      ) : null}

      <Modal visible={showProviderPicker} transparent animationType="fade">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowProviderPicker(false)}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Seleccionar proveedor</Text>
            <FlatList
              data={AI_PROVIDERS}
              keyExtractor={(p) => p.id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[styles.modalItem, item.id === providerId && styles.modalItemSelected]}
                  onPress={() => {
                    setProviderId(item.id);
                    setShowProviderPicker(false);
                  }}
                >
                  <Text
                    style={[
                      styles.modalItemText,
                      item.id === providerId && styles.modalItemTextSelected,
                    ]}
                  >
                    {item.name}
                  </Text>
                  {item.id === providerId ? (
                    <Ionicons name="checkmark" size={18} color={colors.primaryDark} />
                  ) : null}
                </TouchableOpacity>
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal visible={showModelPicker} transparent animationType="fade">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowModelPicker(false)}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Seleccionar modelo</Text>
            <FlatList
              data={provider.models}
              keyExtractor={(m) => m.id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[styles.modalItem, item.id === activeModelId && styles.modalItemSelected]}
                  onPress={() => {
                    setModelId(item.id);
                    setShowModelPicker(false);
                  }}
                >
                  <Text
                    style={[
                      styles.modalItemText,
                      item.id === activeModelId && styles.modalItemTextSelected,
                    ]}
                  >
                    {item.name}
                  </Text>
                  {item.id === activeModelId ? (
                    <Ionicons name="checkmark" size={18} color={colors.primaryDark} />
                  ) : null}
                </TouchableOpacity>
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  description: {
    fontSize: fontSize.sm,
    fontFamily: fonts.body,
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: spacing.sm,
  },
  label: {
    fontSize: fontSize.xs + 1,
    fontFamily: fonts.body,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  picker: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
  },
  pickerText: {
    fontSize: fontSize.sm + 1,
    fontFamily: fonts.body,
    color: colors.text,
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    fontSize: fontSize.sm + 1,
    fontFamily: fonts.body,
    color: colors.text,
  },
  linkHint: {
    fontSize: fontSize.xs,
    fontFamily: fonts.body,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  link: {
    color: colors.primaryDark,
    textDecorationLine: 'underline',
  },
  btnRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  saveBtn: {
    flex: 1,
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.sm + 4,
    alignItems: 'center',
    ...shadows.sm,
  },
  saveBtnText: {
    color: colors.white,
    fontSize: fontSize.sm + 1,
    fontFamily: fonts.body,
    fontWeight: '700',
  },
  clearBtn: {
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    alignItems: 'center',
  },
  clearBtnText: {
    color: colors.error,
    fontSize: fontSize.sm,
    fontFamily: fonts.body,
    fontWeight: '700',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.sm,
  },
  statusOk: {
    fontSize: fontSize.xs + 1,
    fontFamily: fonts.body,
    color: colors.primaryDark,
    fontWeight: '600',
  },
  statusMissing: {
    fontSize: fontSize.xs + 1,
    fontFamily: fonts.body,
    color: colors.textSecondary,
    marginTop: spacing.sm,
    fontStyle: 'italic',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalContent: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    maxHeight: '70%',
    ...shadows.lg,
  },
  modalTitle: {
    fontSize: fontSize.lg,
    fontFamily: fonts.heading,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  modalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm + 4,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.sm,
  },
  modalItemSelected: {
    backgroundColor: colors.surfaceMint,
  },
  modalItemText: {
    fontSize: fontSize.md,
    fontFamily: fonts.body,
    color: colors.text,
  },
  modalItemTextSelected: {
    fontWeight: '700',
    color: colors.primaryDark,
  },
});
