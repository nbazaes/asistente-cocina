import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { AppIcon } from '../src/components/common/AppIcon';
import { SoniaAvatar } from '../src/components/common/SoniaAvatar';
import { FadeSlideIn, PressableScale } from '../src/components/motion';
import { useAuth } from '@clerk/expo';
import { useSettingsStore, type OnboardingChoice } from '../src/stores/useSettingsStore';
import { AuthModal } from '../src/components/auth/AuthModal';
import { ByokConfigForm } from '../src/components/settings/ByokConfigForm';
import { UpgradeModal } from '../src/components/billing/UpgradeModal';
import { TRIAL_DURATION_DAYS, TRIAL_QUOTA_FINE_PRINT } from '../src/config/managedTier';
import type { EntitlementRecord } from '../src/services/billing/SubscriptionService';
import {
  useTheme,
  useThemedStyles,
  type ThemeColors,
  spacing,
  fontSize,
  borderRadius,
  shadows,
  fonts,
} from '../src/theme';

type Step = 1 | 2 | 3;

const VALUE_POINTS = [
  {
    icon: 'restaurant-outline' as const,
    title: 'Recetario y despensa inteligente',
    description:
      'Organiza tus recetas, escala porciones al instante y descubre qué cocinar con lo que tienes en casa.',
  },
  {
    icon: 'sparkles-outline' as const,
    title: 'SonIA, tu chef IA multimodal',
    description:
      'Resuelve dudas con contexto de tu receta, busca recetas probadas e importa desde enlaces o fotografías.',
  },
  {
    icon: 'cloud-done-outline' as const,
    title: 'Offline-first y sincronizado',
    description:
      'Funciona sin conexión en tu cocina y respalda tus recetas en la nube cuando quieras compartirlas.',
  },
];

function formatSpanishDate(iso: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'long',
  });
}

export default function OnboardingScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ step?: string; choice?: string }>();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { isSignedIn, userId, getToken } = useAuth();
  const { completeOnboarding, activateTrial, setAiMode, setSearchMode } = useSettingsStore();

  const initialStep: Step = params.step === '3' ? 3 : params.step === '2' ? 2 : 1;
  const initialChoice: OnboardingChoice = params.choice === 'byok' ? 'byok' : 'trial';

  const [step, setStep] = useState<Step>(initialStep);
  const [selectedChoice, setSelectedChoice] = useState<OnboardingChoice>(initialChoice);
  const [authModalVisible, setAuthModalVisible] = useState(false);
  const [upgradeModalVisible, setUpgradeModalVisible] = useState(false);
  const [activatingTrial, setActivatingTrial] = useState(false);
  const [trialRecord, setTrialRecord] = useState<EntitlementRecord | null>(null);
  const [trialError, setTrialError] = useState<string | null>(null);

  useEffect(() => {
    if (params.step === '3') {
      setStep(3);
      setAuthModalVisible(false);
    } else if (params.step === '2') {
      setStep(2);
    }
    if (params.choice === 'trial' || params.choice === 'byok') {
      setSelectedChoice(params.choice);
    }
  }, [params.step, params.choice]);

  useEffect(() => {
    if (step !== 3 || selectedChoice !== 'trial' || !isSignedIn || !userId || trialRecord) {
      return;
    }

    let cancelled = false;
    (async () => {
      setActivatingTrial(true);
      setTrialError(null);
      try {
        const token = await getToken();
        const record = await activateTrial(userId, token);
        if (!cancelled) {
          setTrialRecord(record);
        }
      } catch (e) {
        if (!cancelled) {
          setTrialError(
            e instanceof Error ? e.message : 'No se pudo activar la prueba. Intenta de nuevo.',
          );
        }
      } finally {
        if (!cancelled) {
          setActivatingTrial(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [step, selectedChoice, isSignedIn, userId, trialRecord, activateTrial, getToken]);

  const handleEnterApp = (choice: OnboardingChoice) => {
    completeOnboarding(choice);
    router.replace('/(tabs)');
  };

  const handleSkipByokKeys = () => {
    setAiMode('byok');
    setSearchMode('byok');
    handleEnterApp('byok');
  };

  const handleBack = () => {
    if (step === 3) {
      setStep(2);
    } else if (step === 2) {
      setStep(1);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* Top navigation & progress */}
      <View style={styles.topBar}>
        {step > 1 ? (
          <TouchableOpacity
            style={styles.backBtn}
            onPress={handleBack}
            activeOpacity={0.75}
            accessibilityLabel="Volver"
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </TouchableOpacity>
        ) : (
          <View style={styles.backPlaceholder} />
        )}

        <View style={styles.progressRow}>
          {[1, 2, 3].map((dot) => (
            <View
              key={dot}
              style={[
                styles.progressDot,
                dot === step && styles.progressDotActive,
                dot < step && styles.progressDotDone,
              ]}
            />
          ))}
        </View>

        <View style={styles.backPlaceholder} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {step === 1 && (
          <FadeSlideIn key="step-1" style={styles.stepContainer}>
            <View style={styles.hero}>
              <View style={{ marginBottom: spacing.md }}>
                <SoniaAvatar size={72} withBadge badgeBackground="#F6F2E9" animated />
              </View>
              <Text style={styles.heroTitle}>SonIA</Text>
              <Text style={styles.heroSubtitle}>
                Tu asistente de cocina: recetario de fichas, despensa inteligente e IA en un solo lugar.
              </Text>
            </View>

            <View style={styles.cardsStack}>
              {VALUE_POINTS.map((point) => (
                <View key={point.title} style={styles.valueCard}>
                  <View style={styles.valueIconCircle}>
                    <AppIcon name={point.icon} size="md" color={colors.primaryDark} />
                  </View>
                  <View style={styles.valueTextBlock}>
                    <Text style={styles.valueTitle}>{point.title}</Text>
                    <Text style={styles.valueDesc}>{point.description}</Text>
                  </View>
                </View>
              ))}
            </View>

            <PressableScale
              style={styles.primaryBtn}
              onPress={() => setStep(2)}
              accessibilityRole="button"
            >
              <Text style={styles.primaryBtnText}>Configurar mi experiencia</Text>
              <View style={{ marginLeft: 8 }}>
                <AppIcon name="arrow-forward" size="sm" color={colors.white} />
              </View>
            </PressableScale>
          </FadeSlideIn>
        )}

        {step === 2 && (
          <FadeSlideIn key="step-2" style={styles.stepContainer}>
            <View style={styles.stepHeader}>
              <Text style={styles.stepTitle}>Elige cómo empezar</Text>
              <Text style={styles.stepSubtitle}>
                Podrás cambiar entre el plan gestionado y tus propias claves cuando quieras.
              </Text>
            </View>

            <PressableScale
              style={[
                styles.choiceCard,
                selectedChoice === 'trial' && styles.choiceCardSelected,
              ]}
              onPress={() => setSelectedChoice('trial')}
            >
              <View style={styles.choiceHeader}>
                <View style={styles.choiceBadge}>
                  <AppIcon name="sparkles" size="xs" color={colors.primaryDark} />
                  <Text style={styles.choiceBadgeText}>Recomendado</Text>
                </View>
                <View
                  style={[
                    styles.radioOuter,
                    selectedChoice === 'trial' && styles.radioOuterSelected,
                  ]}
                >
                  {selectedChoice === 'trial' ? <View style={styles.radioInner} /> : null}
                </View>
              </View>

              <Text style={styles.choiceTitle}>
                Prueba todo incluido · {TRIAL_DURATION_DAYS} días gratis
              </Text>
              <Text style={styles.choiceSubtitle}>
                Todo preconfigurado al instante. Al terminar los {TRIAL_DURATION_DAYS} días podrás
                activar el Plan Pro o cambiar gratis a tus propias claves.
              </Text>

              <View style={styles.bulletList}>
                <View style={styles.bulletRow}>
                  <AppIcon name="checkmark" size="sm" color={colors.primaryDark} />
                  <Text style={styles.bulletText}>SonIA y búsqueda web listos sin claves</Text>
                </View>
                <View style={styles.bulletRow}>
                  <AppIcon name="checkmark" size="sm" color={colors.primaryDark} />
                  <Text style={styles.bulletText}>Sincronización en la nube con tu cuenta gratuita</Text>
                </View>
              </View>

              <Text style={styles.finePrint}>{TRIAL_QUOTA_FINE_PRINT}</Text>
            </PressableScale>

            <PressableScale
              style={[
                styles.choiceCard,
                selectedChoice === 'byok' && styles.choiceCardSelected,
              ]}
              onPress={() => setSelectedChoice('byok')}
            >
              <View style={styles.choiceHeader}>
                <View style={[styles.choiceBadge, styles.choiceBadgeNeutral]}>
                  <AppIcon name="key-outline" size="xs" color={colors.textSecondary} />
                  <Text style={[styles.choiceBadgeText, styles.choiceBadgeTextNeutral]}>
                    Sin suscripción
                  </Text>
                </View>
                <View
                  style={[
                    styles.radioOuter,
                    selectedChoice === 'byok' && styles.radioOuterSelected,
                  ]}
                >
                  {selectedChoice === 'byok' ? <View style={styles.radioInner} /> : null}
                </View>
              </View>

              <Text style={styles.choiceTitle}>Modo BYOK · Tus propias claves</Text>
              <Text style={styles.choiceSubtitle}>
                Trae tu propia API key de IA (OpenAI, Gemini, Groq, DeepSeek y más) y opcionalmente
                Serper. Funciona 100% local sin cuenta.
              </Text>

              <View style={styles.bulletList}>
                <View style={styles.bulletRow}>
                  <AppIcon name="checkmark" size="sm" color={colors.primaryDark} />
                  <Text style={styles.bulletText}>8 proveedores de IA compatibles</Text>
                </View>
                <View style={styles.bulletRow}>
                  <AppIcon name="checkmark" size="sm" color={colors.primaryDark} />
                  <Text style={styles.bulletText}>Claves cifradas solo en tu dispositivo</Text>
                </View>
              </View>
            </PressableScale>

            <PressableScale
              style={styles.primaryBtn}
              onPress={() => {
                setTrialRecord(null);
                setTrialError(null);
                setStep(3);
              }}
            >
              <Text style={styles.primaryBtnText}>
                {selectedChoice === 'trial'
                  ? `Activar prueba de ${TRIAL_DURATION_DAYS} días`
                  : 'Configurar modo BYOK'}
              </Text>
              <View style={{ marginLeft: 8 }}>
                <AppIcon name="arrow-forward" size="sm" color={colors.white} />
              </View>
            </PressableScale>
          </FadeSlideIn>
        )}

        {step === 3 && selectedChoice === 'trial' && (
          <View style={styles.stepContainer}>
            {!isSignedIn ? (
              <View style={styles.activationCard}>
                <View style={styles.activationIconCircle}>
                  <Ionicons name="person-add-outline" size={30} color={colors.primaryDark} />
                </View>
                <Text style={styles.stepTitle}>Crea tu cuenta gratuita</Text>
                <Text style={styles.activationText}>
                  Inicia sesión o crea tu cuenta gratuita para activar tus {TRIAL_DURATION_DAYS} días
                  de prueba preconfigurados y sincronizar tus recetas entre dispositivos.
                </Text>

                <Text style={[styles.finePrint, { textAlign: 'center', marginTop: -spacing.sm, marginBottom: spacing.md }]}>
                  {TRIAL_QUOTA_FINE_PRINT}
                </Text>

                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={() => setAuthModalVisible(true)}
                  activeOpacity={0.85}
                >
                  <Text style={styles.primaryBtnText}>Iniciar sesión / Crear cuenta</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.linkBtn}
                  onPress={() => setSelectedChoice('byok')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.linkBtnText}>
                    Prefiero usar mis propias claves sin cuenta (BYOK)
                  </Text>
                </TouchableOpacity>
              </View>
            ) : activatingTrial ? (
              <View style={styles.activationCard}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={styles.activatingLabel}>Preparando tu prueba de {TRIAL_DURATION_DAYS} días...</Text>
              </View>
            ) : trialError ? (
              <View style={styles.activationCard}>
                <Ionicons name="alert-circle-outline" size={36} color={colors.error} />
                <Text style={styles.stepTitle}>No se pudo activar</Text>
                <Text style={styles.activationText}>{trialError}</Text>
                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={() => {
                    setTrialError(null);
                    setTrialRecord(null);
                  }}
                  activeOpacity={0.85}
                >
                  <Text style={styles.primaryBtnText}>Reintentar</Text>
                </TouchableOpacity>
              </View>
            ) : trialRecord?.status === 'trial_expired' ? (
              <View style={styles.activationCard}>
                <View style={[styles.activationIconCircle, styles.expiredIconCircle]}>
                  <Ionicons name="time-outline" size={30} color={colors.error} />
                </View>
                <Text style={styles.stepTitle}>Prueba ya utilizada</Text>
                <Text style={styles.activationText}>
                  Esta cuenta ya completó su periodo de prueba de {TRIAL_DURATION_DAYS} días.
                  Puedes activar el Plan Pro o continuar gratis con tus propias claves (BYOK).
                </Text>

                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={() => setUpgradeModalVisible(true)}
                  activeOpacity={0.85}
                >
                  <Text style={styles.primaryBtnText}>Ver Plan Pro</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.secondaryBtn}
                  onPress={() => setSelectedChoice('byok')}
                  activeOpacity={0.8}
                >
                  <Text style={styles.secondaryBtnText}>Cambiar a modo BYOK</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.activationCard}>
                <View style={styles.activationIconCircle}>
                  <Ionicons name="checkmark-done" size={32} color={colors.primaryDark} />
                </View>
                <Text style={styles.stepTitle}>¡Todo listo para cocinar!</Text>
                <Text style={styles.activationText}>
                  {trialRecord?.status === 'pro_active'
                    ? 'Tu Plan Pro está activo con todas las funciones preconfiguradas.'
                    : `Tu prueba gratuita de ${TRIAL_DURATION_DAYS} días está activa${
                        trialRecord?.trialExpiresAt
                          ? ` hasta el ${formatSpanishDate(trialRecord.trialExpiresAt)}`
                          : ''
                      }.`}
                </Text>

                <View style={styles.readyPills}>
                  <View style={styles.readyPill}>
                    <SoniaAvatar size={16} />
                    <Text style={styles.readyPillText}>SonIA lista</Text>
                  </View>
                  <View style={styles.readyPill}>
                    <Ionicons name="search" size={14} color={colors.primaryDark} />
                    <Text style={styles.readyPillText}>Búsqueda web</Text>
                  </View>
                  <View style={styles.readyPill}>
                    <Ionicons name="cloud-done" size={14} color={colors.primaryDark} />
                    <Text style={styles.readyPillText}>Sync en nube</Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={() => handleEnterApp('trial')}
                  activeOpacity={0.85}
                >
                  <Text style={styles.primaryBtnText}>Entrar a mi cocina</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        {step === 3 && selectedChoice === 'byok' && (
          <FadeSlideIn key="step-3-byok" style={styles.stepContainer}>
            <View style={styles.stepHeader}>
              <Text style={styles.stepTitle}>Configura tus claves</Text>
              <Text style={styles.stepSubtitle}>
                Tus claves se guardan cifradas únicamente en este dispositivo.
              </Text>
            </View>

            <View style={styles.byokCard}>
              <ByokConfigForm
                showSerperField
                showDescription={false}
                saveButtonLabel="Guardar y entrar"
                onSaved={() => handleEnterApp('byok')}
              />
            </View>

            <TouchableOpacity
              style={styles.linkBtn}
              onPress={handleSkipByokKeys}
              activeOpacity={0.7}
            >
              <Text style={styles.linkBtnText}>Configurar claves más tarde en Ajustes</Text>
            </TouchableOpacity>
          </FadeSlideIn>
        )}
      </ScrollView>

      <AuthModal
        visible={authModalVisible}
        onClose={() => setAuthModalVisible(false)}
      />

      <UpgradeModal
        visible={upgradeModalVisible}
        onClose={() => setUpgradeModalVisible(false)}
        onSwitchToByok={() => setSelectedChoice('byok')}
      />
    </KeyboardAvoidingView>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.sm,
  },
  backPlaceholder: {
    width: 38,
    height: 38,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  progressDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.border,
  },
  progressDotActive: {
    width: 24,
    backgroundColor: colors.primary,
  },
  progressDotDone: {
    backgroundColor: colors.primaryLight,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
  },
  stepContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: spacing.md,
  },
  hero: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  heroTitle: {
    fontSize: fontSize.hero - 4,
    fontFamily: fonts.display,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
  },
  heroSubtitle: {
    fontSize: fontSize.md,
    fontFamily: fonts.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.xs + 2,
    lineHeight: 22,
    fontStyle: 'italic',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '60%',
    marginTop: spacing.md,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.borderSoft,
  },
  dividerDot: {
    marginHorizontal: spacing.sm,
    color: colors.primaryLight,
    fontSize: fontSize.sm,
  },
  cardsStack: {
    gap: spacing.sm + 4,
    marginBottom: spacing.xl,
  },
  valueCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    padding: spacing.md,
    ...shadows.sm,
  },
  valueIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.surfaceMint,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  valueTextBlock: {
    flex: 1,
  },
  valueTitle: {
    fontSize: fontSize.md,
    fontFamily: fonts.heading,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 4,
  },
  valueDesc: {
    fontSize: fontSize.sm,
    fontFamily: fonts.body,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  stepHeader: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  stepTitle: {
    fontSize: fontSize.xxl,
    fontFamily: fonts.display,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
  },
  stepSubtitle: {
    fontSize: fontSize.sm,
    fontFamily: fonts.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.xs,
    lineHeight: 20,
    fontStyle: 'italic',
  },
  choiceCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 1.5,
    borderColor: colors.borderSoft,
    padding: spacing.md,
    marginBottom: spacing.md,
    ...shadows.sm,
  },
  choiceCardSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.surfaceMint,
  },
  choiceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  choiceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.primaryLight,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
  },
  choiceBadgeNeutral: {
    borderColor: colors.borderSoft,
    backgroundColor: colors.surfaceAlt,
  },
  choiceBadgeText: {
    fontSize: fontSize.xs,
    fontFamily: fonts.body,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  choiceBadgeTextNeutral: {
    color: colors.textSecondary,
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  radioOuterSelected: {
    borderColor: colors.primaryDark,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primaryDark,
  },
  choiceTitle: {
    fontSize: fontSize.lg,
    fontFamily: fonts.heading,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 4,
  },
  choiceSubtitle: {
    fontSize: fontSize.sm,
    fontFamily: fonts.body,
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: spacing.sm,
  },
  bulletList: {
    gap: 6,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  bulletText: {
    fontSize: fontSize.xs + 1,
    fontFamily: fonts.body,
    color: colors.text,
  },
  finePrint: {
    fontSize: 11,
    fontFamily: fonts.body,
    color: colors.textLight,
    lineHeight: 15,
    marginTop: spacing.sm,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    marginTop: spacing.sm,
    width: '100%',
    ...shadows.sm,
  },
  primaryBtnText: {
    color: colors.white,
    fontSize: fontSize.md,
    fontFamily: fonts.body,
    fontWeight: '700',
  },
  secondaryBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.sm + 4,
    paddingHorizontal: spacing.lg,
    marginTop: spacing.sm,
    width: '100%',
  },
  secondaryBtnText: {
    color: colors.text,
    fontSize: fontSize.sm + 1,
    fontFamily: fonts.body,
    fontWeight: '600',
  },
  linkBtn: {
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  linkBtnText: {
    fontSize: fontSize.xs + 1,
    fontFamily: fonts.body,
    color: colors.textSecondary,
    textDecorationLine: 'underline',
    textAlign: 'center',
  },
  activationCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    padding: spacing.lg,
    alignItems: 'center',
    ...shadows.md,
  },
  activationIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.surfaceMint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  expiredIconCircle: {
    backgroundColor: colors.errorBg,
  },
  activationText: {
    fontSize: fontSize.sm + 1,
    fontFamily: fonts.body,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 21,
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  activatingLabel: {
    fontSize: fontSize.md,
    fontFamily: fonts.body,
    color: colors.textSecondary,
    marginTop: spacing.md,
    textAlign: 'center',
  },
  readyPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.xs + 2,
    marginBottom: spacing.lg,
  },
  readyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.surfaceMint,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.xs + 2,
  },
  readyPillText: {
    fontSize: fontSize.xs,
    fontFamily: fonts.body,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  byokCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    padding: spacing.md,
    ...shadows.sm,
  },
});
