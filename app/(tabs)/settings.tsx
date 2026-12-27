import React from 'react';
import {
  ActivityIndicator,
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Linking,
} from 'react-native';
import { useRouter } from 'expo-router';
import Constants from 'expo-constants';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSettingsStore, type ThemePreference } from '../../src/stores/useSettingsStore';
import { MANAGED_SEARCH_WEEKLY_LIMIT, TRIAL_DURATION_DAYS } from '../../src/config/managedTier';
import { computeEntitlementStatus } from '../../src/services/billing/SubscriptionService';
import { checkForAppUpdate } from '../../src/services/UpdateCheckService';
import { Ionicons } from '@expo/vector-icons';
import { AppIcon, type AppIconName } from '../../src/components/common/AppIcon';
import { SoniaAvatar } from '../../src/components/common/SoniaAvatar';
import { AnimatedProgressBar } from '../../src/components/motion';
import {
  useTheme,
  useThemedStyles,
  type ThemeColors,
  spacing,
  fontSize,
  borderRadius,
  shadows,
  fonts,
  tabularNums,
} from '../../src/theme';

import { useUser, useAuth, useClerk } from '@clerk/expo';
import { AuthModal } from '../../src/components/auth/AuthModal';
import { AccountEditModal } from '../../src/components/settings/AccountEditModal';
import { ByokConfigForm } from '../../src/components/settings/ByokConfigForm';
import { SettingsSectionCard } from '../../src/components/settings/SettingsSectionCard';
import { UpgradeModal } from '../../src/components/billing/UpgradeModal';
import { useRepositories } from '../../src/data/repositories/RepositoryProvider';
import { useRecipeStore } from '../../src/stores/useRecipeStore';
import { showAlert } from '../../src/stores/useAlertStore';
import { useUpdateStore } from '../../src/stores/useUpdateStore';

type Mode = 'managed' | 'byok';

const THEME_OPTIONS: Array<{ key: ThemePreference; label: string; icon: AppIconName }> = [
  { key: 'system', label: 'Sistema', icon: 'phone-portrait-outline' },
  { key: 'light', label: 'Claro', icon: 'sunny-outline' },
  { key: 'dark', label: 'Oscuro', icon: 'moon-outline' },
];

function ModeToggle({
  mode,
  onChange,
  managedLabel,
  byokLabel,
}: {
  mode: Mode;
  onChange: (mode: Mode) => void;
  managedLabel: string;
  byokLabel: string;
}) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.modeRow}>
      <TouchableOpacity
        style={[styles.modeBtn, mode === 'managed' && styles.modeBtnActive]}
        onPress={() => onChange('managed')}
        activeOpacity={0.7}
      >
        <Text style={[styles.modeBtnText, mode === 'managed' && styles.modeBtnTextActive]}>
          {managedLabel}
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
  const { colors, themePreference, setThemePreference } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { recipeRepository } = useRepositories();
  const { isSyncing, lastSyncedAt, syncError, syncWithCloud } = useRecipeStore();
  const { isSignedIn, user } = useUser();
  const { getToken } = useAuth();
  const { signOut } = useClerk();

  const [authModalVisible, setAuthModalVisible] = React.useState(false);
  const [accountEditVisible, setAccountEditVisible] = React.useState(false);
  const [upgradeModalVisible, setUpgradeModalVisible] = React.useState(false);
  const [openSection, setOpenSection] = React.useState<'account' | 'ai' | 'appearance' | 'about' | null>('account');
  const toggleSection = (key: 'account' | 'ai' | 'appearance' | 'about') =>
    setOpenSection((prev) => (prev === key ? null : key));
  const {
    serperApiKey,
    aiMode,
    searchMode,
    freeSearchesUsed,
    trialStartedAt,
    trialExpiresAt,
    proExpiresAt,
    setSerperApiKey,
    setAiMode,
    setSearchMode,
    resetFreeSearchIfNewWeek,
    resetOnboarding,
  } = useSettingsStore();
  const [serperKeyInput, setSerperKeyInput] = React.useState(serperApiKey);

  React.useEffect(() => {
    setSerperKeyInput(serperApiKey);
  }, [serperApiKey]);

  React.useEffect(() => {
    resetFreeSearchIfNewWeek();
  }, [resetFreeSearchIfNewWeek]);

  const freeSearchRemaining = Math.max(0, MANAGED_SEARCH_WEEKLY_LIMIT - freeSearchesUsed);
  const entitlement = computeEntitlementStatus(trialStartedAt, trialExpiresAt, proExpiresAt);

  const planStatusTitle = (() => {
    if (aiMode === 'byok') return 'Modo BYOK (Tus propias claves)';
    if (entitlement.status === 'pro_active') return 'Plan Pro activo';
    if (entitlement.status === 'trial_active') {
      const unit = entitlement.daysRemaining === 1 ? 'día' : 'días';
      return `Prueba gratuita · ${entitlement.daysRemaining} ${unit} restantes`;
    }
    if (entitlement.status === 'trial_expired') return 'Prueba de 7 días finalizada';
    return `Prueba de ${TRIAL_DURATION_DAYS} días disponible`;
  })();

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
      '¿Deseas cerrar tu sesión? Tus recetas locales seguirán estando disponibles en tu dispositivo.',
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

  const handleOpenOnboarding = () => {
    resetOnboarding();
    router.replace('/onboarding');
  };

  const currentThemeLabel =
    THEME_OPTIONS.find((opt) => opt.key === themePreference)?.label ?? 'Sistema';
  const accountSummary =
    isSignedIn && user
      ? `${user.firstName || user.fullName || 'Cuenta activa'} · ${planStatusTitle}`
      : `Modo local · ${planStatusTitle}`;
  const aiSummary =
    aiMode === 'managed'
      ? `SonIA gestionada · Búsqueda ${searchMode === 'managed' ? 'incluida' : 'Serper'}`
      : `Modo BYOK · Búsqueda ${searchMode === 'managed' ? 'incluida' : 'Serper'}`;
  const appVersion = Constants.expoConfig?.version ?? '1.0.0';
  const [checkingUpdate, setCheckingUpdate] = React.useState(false);

  const handleCheckForUpdates = async () => {
    if (checkingUpdate) return;
    setCheckingUpdate(true);
    try {
      const update = await checkForAppUpdate(appVersion, { silent: false });
      useSettingsStore.getState().setLastUpdateCheckAt(Date.now());
      if (update) {
        useUpdateStore.getState().showUpdate(update);
      } else {
        showAlert(
          'SonIA está al día',
          `Ya tienes la última versión disponible (${appVersion}).`,
          undefined,
          'checkmark-circle-outline',
        );
      }
    } catch (err) {
      showAlert(
        'No pudimos revisar actualizaciones',
        err instanceof Error
          ? err.message
          : 'Verifica tu conexión e inténtalo de nuevo.',
        undefined,
        'cloud-outline',
      );
    } finally {
      setCheckingUpdate(false);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + spacing.xl }]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Ajustes</Text>

        {/* 1. Cuenta y Plan */}
        <SettingsSectionCard
          title="Cuenta y Plan"
          subtitle={accountSummary}
          icon="person-circle-outline"
          expanded={openSection === 'account'}
          onToggle={() => toggleSection('account')}
        >
          <Text style={styles.subGroupTitle}>Cuenta y Sincronización</Text>
          <Text style={styles.description}>
            Sincroniza tus recetas entre dispositivos y compártelas con tus amigos en la nube.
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
                  <Text style={styles.accountName} numberOfLines={1}>
                    {user.fullName || user.firstName || 'Chef'}
                  </Text>
                  <Text style={styles.accountEmail} numberOfLines={1}>
                    {user.primaryEmailAddress?.emailAddress || ''}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.authProviderBadge}
                  onPress={() => setAccountEditVisible(true)}
                  activeOpacity={0.75}
                >
                  <Text style={styles.authProviderText}>Editar</Text>
                </TouchableOpacity>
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
                Inicia sesión con tu cuenta para respaldar tus recetas en la nube, compartirlas mediante códigos y sincronizar tus dispositivos.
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

          <View style={styles.subDivider} />

          <Text style={styles.subGroupTitle}>Plan y Suscripción</Text>
          <View style={styles.accountCard}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.xs }}>
              <Text style={styles.accountName}>{planStatusTitle}</Text>
              <Ionicons
                name={entitlement.status === 'trial_expired' ? 'time-outline' : 'sparkles-outline'}
                size={18}
                color={entitlement.status === 'trial_expired' ? colors.error : colors.primaryDark}
              />
            </View>

            {(entitlement.status === 'trial_active' || entitlement.status === 'trial_expired') && (
              <View style={styles.trialProgressWrap}>
                <View style={styles.trialProgressLabels}>
                  <Text style={styles.trialProgressTitle}>Prueba gratuita</Text>
                  <Text style={[styles.trialProgressCount, tabularNums]}>
                    {entitlement.daysRemaining} de {TRIAL_DURATION_DAYS} días restantes
                  </Text>
                </View>
                <AnimatedProgressBar
                  progress={entitlement.daysRemaining / TRIAL_DURATION_DAYS}
                  height={7}
                  fillColor={
                    entitlement.status === 'trial_expired'
                      ? colors.error
                      : entitlement.daysRemaining <= 2
                        ? colors.warning
                        : colors.primary
                  }
                />
              </View>
            )}
            <Text style={styles.description}>
              {aiMode === 'byok'
                ? 'Usas tus propias claves de IA sin suscripción. Puedes activar el modo preconfigurado cuando quieras.'
                : entitlement.status === 'trial_expired'
                  ? 'Activa el Plan Pro para seguir usando la IA y búsqueda preconfiguradas, o cambia al modo BYOK.'
                  : 'IA, búsqueda web y sincronización preconfiguradas listas para usar.'}
            </Text>
            <View style={styles.accountActions}>
              <TouchableOpacity
                style={styles.syncBtn}
                onPress={() => setUpgradeModalVisible(true)}
                activeOpacity={0.85}
              >
                <Ionicons name="sparkles-outline" size={15} color={colors.white} style={{ marginRight: 6 }} />
                <Text style={styles.syncBtnText}>Ver Plan Pro</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.signOutBtn}
                onPress={handleOpenOnboarding}
                activeOpacity={0.7}
              >
                <Text style={[styles.signOutBtnText, { color: colors.primaryDark }]}>Asistente inicial</Text>
              </TouchableOpacity>
            </View>
          </View>
        </SettingsSectionCard>

        {/* 2. SonIA y Búsqueda */}
        <SettingsSectionCard
          title="SonIA y Búsqueda"
          subtitle={aiSummary}
          customIcon={<SoniaAvatar size={22} />}
          expanded={openSection === 'ai'}
          onToggle={() => toggleSection('ai')}
        >
          <Text style={styles.subGroupTitle}>SonIA (IA)</Text>
          <Text style={styles.description}>
            Elige cómo quieres usar a SonIA: en modo preconfigurado (Prueba / Pro) o con tu propia clave.
          </Text>

          <Text style={styles.label}>Modo</Text>
          <ModeToggle
            mode={aiMode}
            onChange={setAiMode}
            managedLabel="Prueba / Pro"
            byokLabel="Mi clave (BYOK)"
          />

          {aiMode === 'managed' ? (
            <>
              <Text style={styles.freeInfo}>
                Usas el servicio gestionado: no necesitas configurar ninguna API key.
                {entitlement.status === 'trial_active'
                  ? ` Te quedan ${entitlement.daysRemaining} días de prueba gratuita.`
                  : entitlement.status === 'trial_expired'
                    ? ' Tu prueba de 7 días ha finalizado.'
                    : ''}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: spacing.sm }}>
                <Ionicons
                  name={entitlement.status === 'trial_expired' ? 'alert-circle' : 'checkmark-circle'}
                  size={16}
                  color={entitlement.status === 'trial_expired' ? colors.error : colors.primaryDark}
                />
                <Text style={entitlement.status === 'trial_expired' ? styles.statusMissing : styles.statusOk}>
                  {entitlement.status === 'trial_expired'
                    ? 'Prueba finalizada — activa Plan Pro o cambia a BYOK'
                    : 'Modo gestionado activo'}
                </Text>
              </View>
            </>
          ) : (
            <ByokConfigForm />
          )}

          <View style={styles.subDivider} />

          <Text style={styles.subGroupTitle}>Búsqueda Web</Text>
          <Text style={styles.description}>
            Elige cómo buscar recetas online desde el chat.
          </Text>

          <Text style={styles.label}>Modo</Text>
          <ModeToggle
            mode={searchMode}
            onChange={setSearchMode}
            managedLabel="Prueba / Pro"
            byokLabel="Mi clave (Serper)"
          />

          {searchMode === 'managed' ? (
            <>
              <Text style={styles.freeInfo}>
                {entitlement.status === 'pro_active'
                  ? 'Búsqueda web ilimitada incluida en tu Plan Pro.'
                  : `Modo prueba: ${freeSearchRemaining} de ${MANAGED_SEARCH_WEEKLY_LIMIT} búsquedas restantes esta semana. El Plan Pro no tiene límite semanal.`}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: spacing.sm }}>
                <AppIcon name="checkmark-circle" size="sm" color={colors.primaryDark} />
                <Text style={styles.statusOk}>Búsqueda gestionada activa</Text>
              </View>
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
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: spacing.sm }}>
                  <AppIcon name="checkmark-circle" size="sm" color={colors.primaryDark} />
                  <Text style={styles.statusOk}>Serper API key configurada</Text>
                </View>
              ) : (
                <Text style={styles.statusMissing}>Sin Serper API key. El chat no podrá buscar recetas online.</Text>
              )}
            </>
          )}
        </SettingsSectionCard>

        {/* 3. Apariencia */}
        <SettingsSectionCard
          title="Apariencia"
          subtitle={`Tema: ${currentThemeLabel}`}
          icon="contrast-outline"
          expanded={openSection === 'appearance'}
          onToggle={() => toggleSection('appearance')}
        >
          <Text style={styles.description}>
            Elige el tema visual de la aplicación o sigue automáticamente la configuración de tu dispositivo.
          </Text>
          <View style={styles.modeRow}>
            {THEME_OPTIONS.map((opt) => {
              const active = themePreference === opt.key;
              return (
                <TouchableOpacity
                  key={opt.key}
                  style={[styles.modeBtn, active && styles.modeBtnActive]}
                  onPress={() => setThemePreference(opt.key)}
                  activeOpacity={0.75}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <AppIcon
                      name={opt.icon}
                      size="xs"
                      color={active ? colors.white : colors.textSecondary}
                    />
                    <Text style={[styles.modeBtnText, active && styles.modeBtnTextActive]}>
                      {opt.label}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </SettingsSectionCard>

        {/* 4. Información */}
        <SettingsSectionCard
          title="Información"
          subtitle={`SonIA · Versión ${appVersion}`}
          icon="information-circle-outline"
          expanded={openSection === 'about'}
          onToggle={() => toggleSection('about')}
        >
          <Text style={styles.description}>
            SonIA es tu asistente de cocina libre y gratuito para gestionar
            recetas, escalar porciones y recibir sugerencias según los
            ingredientes que tienes en casa. Código abierto bajo licencia MIT.
          </Text>
          <Text style={styles.version}>Versión {appVersion}</Text>
          <View style={styles.aboutLinks}>
            <TouchableOpacity
              style={styles.aboutLink}
              onPress={handleCheckForUpdates}
              disabled={checkingUpdate}
              activeOpacity={0.7}
            >
              <Text style={styles.aboutLinkText}>
                {checkingUpdate ? 'Buscando actualizaciones...' : 'Buscar actualizaciones'}
              </Text>
              {checkingUpdate ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <AppIcon name="refresh-outline" size="sm" color={colors.primaryDark} />
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.aboutLink}
              onPress={() => router.push('/legal/politica-privacidad')}
              activeOpacity={0.7}
            >
              <Text style={styles.aboutLinkText}>Política de Privacidad</Text>
              <AppIcon name="chevron-forward" size="sm" color={colors.textSecondary} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.aboutLink}
              onPress={() => router.push('/legal/terminos')}
              activeOpacity={0.7}
            >
              <Text style={styles.aboutLinkText}>Términos y Condiciones</Text>
              <AppIcon name="chevron-forward" size="sm" color={colors.textSecondary} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.aboutLink}
              onPress={() =>
                Linking.openURL('https://github.com/nbazaes/asistente-cocina')
              }
              activeOpacity={0.7}
            >
              <Text style={styles.aboutLinkText}>GitHub</Text>
              <AppIcon name="chevron-forward" size="sm" color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
        </SettingsSectionCard>
      </ScrollView>

      <AuthModal
        visible={authModalVisible}
        onClose={() => setAuthModalVisible(false)}
      />

      <AccountEditModal
        visible={accountEditVisible}
        onClose={() => setAccountEditVisible(false)}
      />

      <UpgradeModal
        visible={upgradeModalVisible}
        onClose={() => setUpgradeModalVisible(false)}
        onSwitchToByok={() => {
          setAiMode('byok');
          setSearchMode('byok');
        }}
      />
    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  subGroupTitle: {
    fontSize: fontSize.sm,
    fontFamily: fonts.heading,
    fontWeight: '700',
    color: colors.primaryDark,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  subDivider: {
    height: 1,
    backgroundColor: colors.borderSoft,
    marginVertical: spacing.md,
  },
  trialProgressWrap: {
    marginTop: spacing.xs,
    marginBottom: spacing.sm + 2,
  },
  trialProgressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  trialProgressTitle: {
    fontSize: fontSize.xs,
    fontFamily: fonts.body,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  trialProgressCount: {
    fontSize: fontSize.xs,
    fontFamily: fonts.body,
    color: colors.primaryDark,
    fontWeight: '700',
  },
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
    backgroundColor: colors.surfaceMint,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.surfaceSageStrong,
  },
  authProviderText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primaryDark,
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
