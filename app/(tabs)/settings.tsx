import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Modal,
  FlatList,
  Linking,
} from 'react-native';
import { useRouter } from 'expo-router';
import Constants from 'expo-constants';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSettingsStore } from '../../src/stores/useSettingsStore';
import { AI_PROVIDERS, getProvider } from '../../src/services/AIProviderConfig';
import { FREE_SEARCH_WEEKLY_LIMIT } from '../../src/config/freeTier';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, fontSize, borderRadius, shadows, fonts } from '../../src/theme';

import { useUser, useAuth, useClerk } from '@clerk/expo';
import { AuthModal } from '../../src/components/auth/AuthModal';
import { useRepositories } from '../../src/data/repositories/RepositoryProvider';
import { useRecipeStore } from '../../src/stores/useRecipeStore';
import { showAlert } from '../../src/stores/useAlertStore';

type Mode = 'free' | 'byok';

function ModeToggle({
  mode,
  onChange,
  freeLabel,
  byokLabel,
}: {
  mode: Mode;
  onChange: (mode: Mode) => void;
  freeLabel: string;
  byokLabel: string;
}) {
  return (
    <View style={styles.modeRow}>
      <TouchableOpacity
        style={[styles.modeBtn, mode === 'free' && styles.modeBtnActive]}
        onPress={() => onChange('free')}
        activeOpacity={0.7}
      >
        <Text style={[styles.modeBtnText, mode === 'free' && styles.modeBtnTextActive]}>
          {freeLabel}
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.modeBtn, mode === 'byok' && styles.modeBtnActive]}
        onPress={() => onChange('byok')}
        activeOpacity={0.7}
      >
        <Text style={[styles.modeBtnText, mode === 'byok' && styles.modeBtnTextActive]}>
          {byokLabel}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { recipeRepository } = useRepositories();
  const { isSyncing, lastSyncedAt, syncError, syncWithCloud } = useRecipeStore();
  const { isSignedIn, user } = useUser();
  const { getToken } = useAuth();
  const { signOut } = useClerk();

  const [authModalVisible, setAuthModalVisible] = React.useState(false);
  const {
    apiKey,
    providerId,
    modelId,
    serperApiKey,
    aiMode,
    searchMode,
    freeSearchesUsed,
    setApiKey,
    clearApiKey,
    setProviderId,
    setModelId,
    setSerperApiKey,
    setAiMode,
    setSearchMode,
    resetFreeSearchIfNewWeek,
  } = useSettingsStore();
  const [keyInput, setKeyInput] = React.useState(apiKey);
  const [serperKeyInput, setSerperKeyInput] = React.useState(serperApiKey);
  const [showProviderPicker, setShowProviderPicker] = React.useState(false);
  const [showModelPicker, setShowModelPicker] = React.useState(false);

  React.useEffect(() => {
    setKeyInput(apiKey);
  }, [apiKey]);

  React.useEffect(() => {
    setSerperKeyInput(serperApiKey);
  }, [serperApiKey]);

  React.useEffect(() => {
    resetFreeSearchIfNewWeek();
  }, [resetFreeSearchIfNewWeek]);

  const freeSearchRemaining = Math.max(0, FREE_SEARCH_WEEKLY_LIMIT - freeSearchesUsed);

  const provider = getProvider(providerId);
  const activeModelId = modelId || provider.defaultModel;
  const currentModel = provider.models.find(m => m.id === activeModelId);

  const handleManualSync = async () => {
    if (!isSignedIn || !user) return;
    const token = await getToken();
    const res = await syncWithCloud(recipeRepository, user.id, token);
    if (res.errors === 0) {
      showAlert('Sincronizado', 'Tus recetas están completamente actualizadas en la nube.', undefined, 'cloud-upload-outline');
    } else {
      showAlert('Sincronización con avisos', `Se completó la sincronización con ${res.errors} advertencia(s).`, undefined, 'alert-circle-outline');
    }
  };

  const handleSignOut = () => {
    showAlert(
      'Cerrar sesión',
      '¿Deseas cerrar tu sesión de Clerk? Tus recetas locales seguirán estando disponibles en tu dispositivo.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Cerrar sesión',
          style: 'destructive',
          onPress: async () => {
            await signOut();
          },
        },
      ],
      'log-out-outline',
    );
  };

  const handleSave = () => {
    setApiKey(keyInput.trim());
    showAlert('Guardado', `API key configurada correctamente para ${provider.name}.`, undefined, 'sparkles');
  };

  const handleClear = () => {
    clearApiKey();
    setKeyInput('');
    showAlert('Eliminado', 'API key eliminada correctamente.', undefined, 'trash-outline');
  };

  const handleSelectProvider = (id: string) => {
    setProviderId(id);
    setShowProviderPicker(false);
  };

  const handleSelectModel = (id: string) => {
    setModelId(id);
    setShowModelPicker(false);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.title}>Ajustes</Text>

        {/* Account & Cloud Sync Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionBullet}>◆</Text>
            <Text style={styles.sectionTitle}>Cuenta y Sincronización</Text>
          </View>
          <Text style={styles.description}>
            Sincroniza tus recetas entre dispositivos y comparte con tus amigos mediante Clerk.
          </Text>

          {isSignedIn && user ? (
            <View style={styles.accountCard}>
              <View style={styles.accountHeader}>
                <View style={styles.avatarCircle}>
                  <Text style={styles.avatarText}>
                    {(user.fullName || user.firstName || user.primaryEmailAddress?.emailAddress || 'U')
                      .charAt(0)
                      .toUpperCase()}
                  </Text>
                </View>
                <View style={styles.accountDetails}>
                  <Text style={styles.accountName}>
                    {user.fullName || user.firstName || 'Chef'}
                  </Text>
                  <Text style={styles.accountEmail}>
                    {user.primaryEmailAddress?.emailAddress || ''}
                  </Text>
                </View>
                <View style={styles.authProviderBadge}>
                  <Text style={styles.authProviderText}>Clerk</Text>
                </View>
              </View>

              <View style={styles.syncInfoRow}>
                <View style={styles.syncStatusLeft}>
                  <View style={[styles.statusDot, isSyncing ? styles.statusDotSyncing : styles.statusDotActive]} />
                  <Text style={styles.syncInfoLabel}>Sincronización en la nube:</Text>
                </View>
                <Text style={styles.syncInfoValue}>
                  {isSyncing
                    ? 'Sincronizando...'
                    : lastSyncedAt
                    ? `Al día (${lastSyncedAt})`
                    : 'Activa'}
                </Text>
              </View>

              {syncError && <Text style={styles.syncErrorText}>{syncError}</Text>}

              <View style={styles.accountActions}>
                <TouchableOpacity
                  style={[styles.syncBtn, isSyncing && { opacity: 0.6 }]}
                  onPress={handleManualSync}
                  disabled={isSyncing}
                  activeOpacity={0.85}
                >
                  <Ionicons name="refresh-outline" size={15} color={colors.white} style={{ marginRight: 6 }} />
                  <Text style={styles.syncBtnText}>
                    {isSyncing ? 'Sincronizando...' : 'Sincronizar ahora'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.signOutBtn} onPress={handleSignOut} activeOpacity={0.7}>
                  <Ionicons name="log-out-outline" size={15} color={colors.error} style={{ marginRight: 4 }} />
                  <Text style={styles.signOutBtnText}>Cerrar Sesión</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View style={styles.guestCard}>
              <View style={styles.guestIconCircle}>
                <Ionicons name="cloud-outline" size={28} color={colors.primaryDark} />
              </View>
              <Text style={styles.guestTitle}>Modo Local / Invitado</Text>
              <Text style={styles.guestSubtitle}>
                Inicia sesión con tu cuenta de Clerk para respaldar tus recetas en la nube, compartirlas mediante códigos y sincronizar tus dispositivos.
              </Text>
              <TouchableOpacity
                style={styles.loginBtn}
                onPress={() => setAuthModalVisible(true)}
                activeOpacity={0.85}
              >
                <Text style={styles.loginBtnText}>Iniciar Sesión / Crear Cuenta</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionBullet}>◆</Text>
            <Text style={styles.sectionTitle}>Chef IA</Text>
          </View>
          <Text style={styles.description}>
            Elige cómo quieres usar el asistente de cocina: en modo gratuito o con tu propia clave.
          </Text>

          <Text style={styles.label}>Modo</Text>
          <ModeToggle
            mode={aiMode}
            onChange={setAiMode}
            freeLabel="Gratis"
            byokLabel="Mi clave (BYOK)"
          />

          {aiMode === 'free' ? (
            <>
              <Text style={styles.freeInfo}>
                Usas el modo gratuito: no necesitas ninguna API key. El asistente funciona con un
                servicio compartido y tiene límites de uso.
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: spacing.sm }}>
                <Ionicons name="checkmark-circle" size={16} color={colors.primaryDark} />
                <Text style={styles.statusOk}>Modo gratis activo</Text>
              </View>
            </>
          ) : (
            <>
              <Text style={styles.description}>
                Configura tu API key de IA para usar el asistente de cocina.
                Soporta OpenAI, OpenRouter, DeepSeek, Groq, Mistral, Gemini, Together y xAI.
              </Text>

              <Text style={styles.label}>Proveedor</Text>
          <TouchableOpacity
            style={styles.picker}
            onPress={() => setShowProviderPicker(true)}
            activeOpacity={0.7}
          >
            <Text style={styles.pickerText}>{provider.name}</Text>
            <Ionicons name="chevron-down" size={16} color={colors.textSecondary} />
          </TouchableOpacity>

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
                  keyExtractor={p => p.id}
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      style={[
                        styles.modalItem,
                        item.id === providerId && styles.modalItemSelected,
                      ]}
                      onPress={() => handleSelectProvider(item.id)}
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
                        <Text style={styles.modalItemCheck}>✓</Text>
                      ) : null}
                    </TouchableOpacity>
                  )}
                />
              </View>
            </TouchableOpacity>
          </Modal>

          <Text style={styles.label}>Modelo</Text>
          <TouchableOpacity
            style={styles.picker}
            onPress={() => setShowModelPicker(true)}
            activeOpacity={0.7}
          >
            <Text style={styles.pickerText}>
              {currentModel?.name ?? activeModelId}
            </Text>
            <Text style={styles.pickerArrow}>▼</Text>
          </TouchableOpacity>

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
                  keyExtractor={m => m.id}
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      style={[
                        styles.modalItem,
                        item.id === activeModelId && styles.modalItemSelected,
                      ]}
                      onPress={() => handleSelectModel(item.id)}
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
                        <Text style={styles.modalItemCheck}>✓</Text>
                      ) : null}
                    </TouchableOpacity>
                  )}
                />
              </View>
            </TouchableOpacity>
          </Modal>

          <Text style={styles.label}>API Key</Text>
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
            Puedes obtener una en{' '}
            <Text style={styles.link}>{provider.websiteURL}</Text>
          </Text>

          <View style={styles.btnRow}>
            <TouchableOpacity
              style={styles.saveBtn}
              onPress={handleSave}
              activeOpacity={0.8}
            >
              <Text style={styles.saveBtnText}>Guardar</Text>
            </TouchableOpacity>
            {apiKey ? (
              <TouchableOpacity
                style={styles.clearBtn}
                onPress={handleClear}
                activeOpacity={0.8}
              >
                <Text style={styles.clearBtnText}>Eliminar</Text>
              </TouchableOpacity>
            ) : null}
          </View>
          {apiKey ? (
            <Text style={styles.statusOk}>✓ API key configurada</Text>
          ) : (
            <Text style={styles.statusMissing}>Sin API key configurada</Text>
          )}
            </>
          )}
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionBullet}>◆</Text>
            <Text style={styles.sectionTitle}>Búsqueda Web</Text>
          </View>
          <Text style={styles.description}>
            Elige cómo buscar recetas online desde el chat.
          </Text>

          <Text style={styles.label}>Modo</Text>
          <ModeToggle
            mode={searchMode}
            onChange={setSearchMode}
            freeLabel="Gratis"
            byokLabel="Mi clave (Serper)"
          />

          {searchMode === 'free' ? (
            <>
              <Text style={styles.freeInfo}>
                Usas la búsqueda gratuita: {freeSearchRemaining} de {FREE_SEARCH_WEEKLY_LIMIT} búsquedas
                restantes esta semana.
              </Text>
              <Text style={styles.statusOk}>✓ Búsqueda gratuita activa</Text>
            </>
          ) : (
            <>
              <Text style={styles.description}>
                Configura tu API key de Serper.dev para buscar recetas online desde el chat.
                Se busca solo en: recetas.elperiodico.com y divinacocina.es.
              </Text>

              <Text style={styles.label}>Serper API Key</Text>
              <TextInput
                style={styles.input}
                placeholder="Clave de Serper.dev..."
                placeholderTextColor={colors.textLight}
                value={serperKeyInput}
                onChangeText={setSerperKeyInput}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
              />
              <Text style={styles.linkHint}>
                Puedes obtener una gratis en{' '}
                <Text style={styles.link}>https://serper.dev</Text>
              </Text>

              <View style={styles.btnRow}>
                <TouchableOpacity
                  style={styles.saveBtn}
                  onPress={() => {
                    setSerperApiKey(serperKeyInput.trim());
                    showAlert('Guardado', 'API key de Serper configurada correctamente.', undefined, 'sparkles');
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={styles.saveBtnText}>Guardar</Text>
                </TouchableOpacity>
                {serperApiKey ? (
                  <TouchableOpacity
                    style={styles.clearBtn}
                    onPress={() => {
                      setSerperApiKey('');
                      setSerperKeyInput('');
                      showAlert('Eliminado', 'API key de Serper eliminada.', undefined, 'trash-outline');
                    }}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.clearBtnText}>Eliminar</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
              {serperApiKey ? (
                <Text style={styles.statusOk}>✓ Serper API key configurada</Text>
              ) : (
                <Text style={styles.statusMissing}>Sin Serper API key. El chat no podrá buscar recetas online.</Text>
              )}
            </>
          )}
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionBullet}>◆</Text>
            <Text style={styles.sectionTitle}>Acerca de</Text>
          </View>
          <Text style={styles.description}>
            Asistente de Cocina es una app libre y gratuita para gestionar
            recetas, escalar porciones y recibir sugerencias según los
            ingredientes que tienes en casa. Incluye un asistente con
            inteligencia artificial. Código abierto bajo licencia MIT.
          </Text>
          <Text style={styles.version}>
            Versión {Constants.expoConfig?.version ?? '1.0.0'}
          </Text>
          <View style={styles.aboutLinks}>
            <TouchableOpacity
              style={styles.aboutLink}
              onPress={() => router.push('/legal/politica-privacidad')}
              activeOpacity={0.7}
            >
              <Text style={styles.aboutLinkText}>Política de Privacidad</Text>
              <Text style={styles.aboutLinkArrow}>→</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.aboutLink}
              onPress={() =>
                Linking.openURL('https://github.com/nbazaes/asistente-cocina')
              }
              activeOpacity={0.7}
            >
              <Text style={styles.aboutLinkText}>GitHub</Text>
              <Text style={styles.aboutLinkArrow}>→</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      <AuthModal
        visible={authModalVisible}
        onClose={() => setAuthModalVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  accountCard: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderSoft,
  },
  accountHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: colors.white,
    fontSize: fontSize.lg,
    fontWeight: '700',
    fontFamily: fonts.body,
  },
  accountDetails: {
    flex: 1,
  },
  authProviderBadge: {
    backgroundColor: '#EBF3E6',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: '#D4E2CC',
  },
  authProviderText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#5D7C4A',
    fontFamily: fonts.body,
  },
  accountName: {
    fontSize: fontSize.md,
    fontWeight: '700',
    fontFamily: fonts.body,
    color: colors.text,
  },
  accountEmail: {
    fontSize: fontSize.xs,
    fontFamily: fonts.body,
    color: colors.textSecondary,
    marginTop: 2,
  },
  syncInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs + 2,
    borderTopWidth: 1,
    borderTopColor: colors.borderSoft,
    marginTop: spacing.xs,
  },
  syncStatusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusDotActive: {
    backgroundColor: colors.success,
  },
  statusDotSyncing: {
    backgroundColor: colors.warning,
  },
  syncInfoLabel: {
    fontSize: fontSize.xs,
    fontFamily: fonts.body,
    color: colors.textSecondary,
  },
  syncInfoValue: {
    fontSize: fontSize.xs,
    fontFamily: fonts.body,
    fontWeight: '600',
    color: colors.primaryDark,
  },
  syncErrorText: {
    fontSize: fontSize.xs,
    fontFamily: fonts.body,
    color: colors.error,
    marginTop: spacing.xs,
  },
  accountActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  syncBtn: {
    flex: 1,
    backgroundColor: colors.primary,
    borderRadius: borderRadius.full,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.sm,
  },
  syncBtnText: {
    color: colors.white,
    fontSize: fontSize.sm,
    fontWeight: '700',
    fontFamily: fonts.body,
  },
  signOutBtn: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signOutBtnText: {
    color: colors.error,
    fontSize: fontSize.xs,
    fontWeight: '600',
    fontFamily: fonts.body,
  },
  guestCard: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    alignItems: 'center',
  },
  guestIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.surfaceButter,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  guestIcon: {
    fontSize: 28,
  },
  guestTitle: {
    fontSize: fontSize.md + 1,
    fontFamily: fonts.heading,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.xs,
  },
  guestSubtitle: {
    fontSize: fontSize.xs + 1,
    fontFamily: fonts.body,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: spacing.md,
  },
  loginBtn: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm + 4,
    alignItems: 'center',
    ...shadows.sm,
  },
  loginBtnText: {
    color: colors.white,
    fontSize: fontSize.sm + 1,
    fontWeight: '700',
    fontFamily: fonts.body,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: spacing.md,
  },
  title: {
    fontSize: fontSize.xxl,
    fontFamily: fonts.display,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.lg,
  },
  section: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.borderSoft,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  sectionBullet: {
    fontSize: 12,
    color: colors.primary,
  },
  sectionTitle: {
    fontSize: fontSize.lg,
    fontFamily: fonts.heading,
    fontWeight: '700',
    color: colors.text,
  },
  description: {
    fontSize: fontSize.sm,
    fontFamily: fonts.body,
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: spacing.md,
  },
  label: {
    fontSize: fontSize.sm,
    fontWeight: '600',
    fontFamily: fonts.body,
    color: colors.text,
    marginBottom: spacing.xs,
    marginTop: spacing.md,
  },
  picker: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pickerText: {
    fontSize: fontSize.md,
    fontFamily: fonts.body,
    color: colors.text,
  },
  pickerArrow: {
    fontSize: fontSize.xs,
    color: colors.textLight,
  },
  link: {
    color: colors.primaryDark,
    fontWeight: '600',
    fontFamily: fonts.body,
  },
  linkHint: {
    fontSize: fontSize.xs,
    fontFamily: fonts.body,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  input: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    fontSize: fontSize.md,
    fontFamily: fonts.body,
    color: colors.text,
  },
  btnRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  saveBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    borderRadius: borderRadius.full,
    ...shadows.sm,
  },
  saveBtnText: {
    color: colors.white,
    fontWeight: '700',
    fontFamily: fonts.body,
    fontSize: fontSize.sm,
  },
  clearBtn: {
    backgroundColor: colors.error,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    borderRadius: borderRadius.full,
  },
  clearBtnText: {
    color: colors.white,
    fontWeight: '700',
    fontFamily: fonts.body,
    fontSize: fontSize.sm,
  },
  statusOk: {
    fontSize: fontSize.sm,
    fontFamily: fonts.body,
    color: colors.success,
    fontWeight: '600',
    marginTop: spacing.sm,
  },
  statusMissing: {
    fontSize: fontSize.sm,
    fontFamily: fonts.body,
    color: colors.textLight,
    marginTop: spacing.sm,
  },
  modeRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  modeBtn: {
    flex: 1,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    borderRadius: borderRadius.sm,
    paddingVertical: spacing.sm + 2,
    alignItems: 'center',
  },
  modeBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  modeBtnText: {
    fontSize: fontSize.sm,
    fontWeight: '600',
    fontFamily: fonts.body,
    color: colors.textSecondary,
  },
  modeBtnTextActive: {
    color: colors.white,
  },
  freeInfo: {
    fontSize: fontSize.sm,
    fontFamily: fonts.body,
    color: colors.textSecondary,
    lineHeight: 20,
    marginTop: spacing.md,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  modalContent: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    width: '100%',
    maxHeight: '60%',
    padding: spacing.md,
  },
  modalTitle: {
    fontSize: fontSize.lg,
    fontFamily: fonts.heading,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.md,
  },
  modalItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  modalItemSelected: {
    backgroundColor: colors.surfaceRose,
  },
  modalItemText: {
    fontSize: fontSize.md,
    fontFamily: fonts.body,
    color: colors.text,
  },
  modalItemTextSelected: {
    color: colors.primaryDark,
    fontWeight: '600',
  },
  modalItemCheck: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: fontSize.md,
  },
  version: {
    fontSize: fontSize.xs,
    fontFamily: fonts.body,
    color: colors.textLight,
    marginBottom: spacing.sm,
  },
  aboutLinks: {
    gap: spacing.xs,
  },
  aboutLink: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    backgroundColor: colors.surfaceAlt,
    borderRadius: borderRadius.sm,
  },
  aboutLinkText: {
    fontSize: fontSize.sm,
    fontFamily: fonts.body,
    fontWeight: '600',
    color: colors.primaryDark,
  },
  aboutLinkArrow: {
    fontSize: fontSize.md,
    color: colors.primaryDark,
  },
});
