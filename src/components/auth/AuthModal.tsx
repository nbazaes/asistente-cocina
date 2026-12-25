import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Linking from 'expo-linking';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { useSignIn, useSignUp, useSSO, useAuth } from '@clerk/expo';

WebBrowser.maybeCompleteAuthSession();
import { useRepositories } from '../../data/repositories/RepositoryProvider';
import { useRecipeStore } from '../../stores/useRecipeStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import {
  TERMS_INTRO,
  TERMS_SECTIONS,
  TERMS_UPDATED_AT,
} from '../../constants/legalContent';
import { CloudSyncService } from '../../services/sync/CloudSyncService';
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

interface AuthModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function AuthModal({ visible, onClose, onSuccess }: AuthModalProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { recipeRepository } = useRepositories();
  const { syncWithCloud, loadRecipes } = useRecipeStore();
  const { getToken } = useAuth();
  const { startSSOFlow } = useSSO();
  const { signIn, errors: signInErrors, fetchStatus: signInFetchStatus } = useSignIn();
  const { signUp, errors: signUpErrors, fetchStatus: signUpFetchStatus } = useSignUp();

  const [mode, setMode] = useState<'signin' | 'signup' | 'verify'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [ssoLoading, setSsoLoading] = useState<string | null>(null);
  const hasAcceptedTerms = useSettingsStore((s) => s.hasAcceptedTerms);
  const acceptTerms = useSettingsStore((s) => s.acceptTerms);
  const [termsChecked, setTermsChecked] = useState(hasAcceptedTerms);
  const [viewingTerms, setViewingTerms] = useState(false);

  const termsSatisfied = hasAcceptedTerms || termsChecked;

  React.useEffect(() => {
    if (Platform.OS !== 'android' || !visible) return;
    void WebBrowser.warmUpAsync();
    return () => {
      void WebBrowser.coolDownAsync();
    };
  }, [visible]);

  const isSubmitting =
    signInFetchStatus === 'fetching' || signUpFetchStatus === 'fetching' || ssoLoading !== null;

  const handlePostAuthSuccess = async (userId: string) => {
    try {
      await CloudSyncService.migrateGuestRecipesToUser(userId, recipeRepository);
      const token = await getToken();
      await syncWithCloud(recipeRepository, userId, token);
      await loadRecipes(recipeRepository);
    } catch (e) {
      console.warn('Post-auth sync warning:', e);
    }
    onClose();
    if (onSuccess) onSuccess();
  };

  const handleSSO = async (strategy: 'oauth_google' | 'oauth_apple') => {
    if (!termsSatisfied) {
      setErrorMessage('Debes aceptar los Términos y Condiciones para continuar.');
      return;
    }
    if (!hasAcceptedTerms) {
      acceptTerms();
    }
    setErrorMessage(null);
    setSsoLoading(strategy);
    try {
      const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
      const redirectUrl = isExpoGo
        ? Linking.createURL('sso-callback')
        : AuthSession.makeRedirectUri({
            scheme: 'asistente-cocina',
            path: 'sso-callback',
          });
      const { createdSessionId, setActive, signIn: ssoSignIn, signUp: ssoSignUp } = await startSSOFlow({
        strategy,
        redirectUrl,
        authSessionOptions: {
          showInRecents: true,
        },
      });

      if (createdSessionId && setActive) {
        await setActive({ session: createdSessionId });
        const uid = ssoSignIn?.id || ssoSignUp?.id || 'authenticated_user';
        await handlePostAuthSuccess(uid);
      } else if (ssoSignUp?.status === 'missing_requirements') {
        setErrorMessage('Tu cuenta requiere completar datos adicionales. Prueba registrarte con correo.');
      }
    } catch (err: any) {
      const detailed =
        err?.errors?.[0]?.longMessage ||
        err?.errors?.[0]?.message ||
        err?.message ||
        'Error al iniciar sesión con el proveedor social.';
      console.error('SSO error:', detailed);
      setErrorMessage(detailed);
    } finally {
      setSsoLoading(null);
    }
  };

  const handleEmailSubmit = async () => {
    if (!termsSatisfied) {
      setErrorMessage('Debes aceptar los Términos y Condiciones para continuar.');
      return;
    }
    if (!hasAcceptedTerms) {
      acceptTerms();
    }
    setErrorMessage(null);
    if (!email || !password) {
      setErrorMessage('Por favor ingresa tu correo y contraseña.');
      return;
    }

    if (mode === 'signin') {
      const { error } = await signIn.password({
        emailAddress: email.trim(),
        password,
      });

      if (error) {
        setErrorMessage(error.message || (error as any)?.errors?.[0]?.message || 'Credenciales inválidas.');
        return;
      }

      if (signIn.status === 'complete') {
        await signIn.finalize({
          navigate: async () => {
            const userId = signIn.id || 'current_user';
            await handlePostAuthSuccess(userId);
          },
        });
      } else {
        setErrorMessage(`Estado de inicio de sesión: ${signIn.status}`);
      }
    } else if (mode === 'signup') {
      const { error } = await signUp.password({
        emailAddress: email.trim(),
        password,
      });

      if (error) {
        setErrorMessage(error.message || (error as any)?.errors?.[0]?.message || 'Error al registrar la cuenta.');
        return;
      }

      const { error: sendCodeError } = await signUp.verifications.sendEmailCode();
      if (sendCodeError) {
        setErrorMessage(sendCodeError.message || (sendCodeError as any)?.errors?.[0]?.message || 'Error al enviar código de verificación.');
        return;
      }

      setMode('verify');
    }
  };

  const handleVerifyCode = async () => {
    setErrorMessage(null);
    if (!code) {
      setErrorMessage('Por favor ingresa el código de 6 dígitos.');
      return;
    }

    const { error } = await signUp.verifications.verifyEmailCode({
      code: code.trim(),
    });

    if (error) {
      setErrorMessage(error.message || (error as any)?.errors?.[0]?.message || 'Código de verificación incorrecto.');
      return;
    }

    if (signUp.status === 'complete') {
      await signUp.finalize({
        navigate: async () => {
          const userId = signUp.id || 'current_user';
          await handlePostAuthSuccess(userId);
        },
      });
    }
  };

  const resetForm = () => {
    setEmail('');
    setPassword('');
    setCode('');
    setErrorMessage(null);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.modalOverlay}
      >
        <View style={styles.modalCard}>
          <View style={styles.topHandleBar}>
            <View style={styles.topHandle} />
          </View>
          <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
            {viewingTerms ? (
              <View>
                <View style={styles.header}>
                  <Text style={styles.title}>Términos y Condiciones</Text>
                  <Text style={styles.subtitle}>Última actualización: {TERMS_UPDATED_AT}</Text>
                </View>
                <Text style={styles.termsBody}>{TERMS_INTRO}</Text>
                {TERMS_SECTIONS.map((sec) => (
                  <View key={sec.heading}>
                    <Text style={styles.termsHeading}>{sec.heading}</Text>
                    <Text style={styles.termsBody}>{sec.body}</Text>
                  </View>
                ))}
                <TouchableOpacity
                  style={[styles.primaryBtn, { marginTop: spacing.lg }]}
                  onPress={() => {
                    setTermsChecked(true);
                    setViewingTerms(false);
                  }}
                  activeOpacity={0.85}
                >
                  <Text style={styles.primaryBtnText}>Aceptar y volver</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.closeBtn}
                  onPress={() => setViewingTerms(false)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.closeBtnText}>Volver sin aceptar</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
            <View style={styles.header}>
              <View style={{ width: 44, height: 44, borderRadius: borderRadius.md, backgroundColor: colors.surfaceMint, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm }}>
                <Ionicons name="person-circle-outline" size={24} color={colors.primaryDark} />
              </View>
              <Text style={styles.title}>
                {mode === 'verify'
                  ? 'Verificar Correo'
                  : mode === 'signup'
                  ? 'Crear Cuenta'
                  : 'Iniciar Sesión'}
              </Text>
              <Text style={styles.subtitle}>
                {mode === 'verify'
                  ? `Hemos enviado un código a ${email}`
                  : 'Sincroniza y respalda tus recetas en la nube'}
              </Text>
            </View>

            {errorMessage && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            )}

            {mode === 'verify' ? (
              <View style={styles.form}>
                <Text style={styles.label}>Código de Verificación</Text>
                <TextInput
                  style={styles.input}
                  placeholder="123456"
                  placeholderTextColor={colors.textLight}
                  value={code}
                  onChangeText={setCode}
                  keyboardType="number-pad"
                  autoFocus
                />

                <TouchableOpacity
                  style={[styles.primaryBtn, isSubmitting && styles.btnDisabled]}
                  onPress={handleVerifyCode}
                  disabled={isSubmitting}
                  activeOpacity={0.85}
                >
                  {isSubmitting ? (
                    <ActivityIndicator color={colors.white} />
                  ) : (
                    <Text style={styles.primaryBtnText}>Confirmar y Continuar</Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.textBtn}
                  onPress={() => {
                    setMode('signup');
                    setErrorMessage(null);
                  }}
                  activeOpacity={0.7}
                >
                  <Ionicons name="arrow-back" size={15} color={colors.primaryDark} style={{ marginRight: 4 }} />
                  <Text style={styles.textBtnText}>Volver al registro</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                {!hasAcceptedTerms && (
                  <View style={styles.termsRow}>
                    <TouchableOpacity
                      onPress={() => {
                        setTermsChecked((v) => !v);
                        setErrorMessage(null);
                      }}
                      style={styles.checkboxHit}
                      activeOpacity={0.7}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: termsChecked }}
                    >
                      <Ionicons
                        name={termsChecked ? 'checkbox' : 'square-outline'}
                        size={22}
                        color={termsChecked ? colors.primary : colors.textSecondary}
                      />
                    </TouchableOpacity>
                    <Text style={styles.termsLabel}>
                      Leí y acepto los{' '}
                      <Text
                        style={styles.termsLink}
                        onPress={() => setViewingTerms(true)}
                      >
                        Términos y Condiciones
                      </Text>
                    </Text>
                  </View>
                )}

                {/* Social Login Buttons */}
                <View style={styles.socialButtonsContainer}>
                  <TouchableOpacity
                    style={[
                      styles.socialBtn,
                      (ssoLoading === 'oauth_google' || !termsSatisfied) && styles.btnDisabled,
                    ]}
                    onPress={() => handleSSO('oauth_google')}
                    disabled={isSubmitting || !termsSatisfied}
                    activeOpacity={0.8}
                  >
                    {ssoLoading === 'oauth_google' ? (
                      <ActivityIndicator size="small" color={colors.text} />
                    ) : (
                      <>
                        <Ionicons name="logo-google" size={18} color={colors.text} style={{ marginRight: 8 }} />
                        <Text style={styles.socialBtnText}>Continuar con Google</Text>
                      </>
                    )}
                  </TouchableOpacity>

                  {Platform.OS === 'ios' && (
                    <TouchableOpacity
                      style={[
                        styles.socialBtn,
                        styles.appleBtn,
                        (ssoLoading === 'oauth_apple' || !termsSatisfied) && styles.btnDisabled,
                      ]}
                      onPress={() => handleSSO('oauth_apple')}
                      disabled={isSubmitting || !termsSatisfied}
                      activeOpacity={0.8}
                    >
                      {ssoLoading === 'oauth_apple' ? (
                        <ActivityIndicator size="small" color="#FFF" />
                      ) : (
                        <>
                          <Ionicons name="logo-apple" size={20} color="#FFF" style={{ marginRight: 8 }} />
                          <Text style={[styles.socialBtnText, styles.appleBtnText]}>
                            Continuar con Apple
                          </Text>
                        </>
                      )}
                    </TouchableOpacity>
                  )}
                </View>

                <View style={styles.dividerRow}>
                  <View style={styles.dividerLine} />
                  <Text style={styles.dividerText}>o con correo electrónico</Text>
                  <View style={styles.dividerLine} />
                </View>

                {/* Email Form */}
                <View style={styles.form}>
                  <Text style={styles.label}>Correo Electrónico</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="tu@ejemplo.com"
                    placeholderTextColor={colors.textLight}
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                    keyboardType="email-address"
                  />

                  <Text style={styles.label}>Contraseña</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Mínimo 8 caracteres"
                    placeholderTextColor={colors.textLight}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                  />

                  <TouchableOpacity
                    style={[styles.primaryBtn, (isSubmitting || !termsSatisfied) && styles.btnDisabled]}
                    onPress={handleEmailSubmit}
                    disabled={isSubmitting || !termsSatisfied}
                    activeOpacity={0.85}
                  >
                    {isSubmitting ? (
                      <ActivityIndicator color={colors.white} />
                    ) : (
                      <Text style={styles.primaryBtnText}>
                        {mode === 'signup' ? 'Crear Cuenta' : 'Iniciar Sesión'}
                      </Text>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.textBtn}
                    onPress={() => {
                      setMode(mode === 'signin' ? 'signup' : 'signin');
                      resetForm();
                    }}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.textBtnText}>
                      {mode === 'signin'
                        ? '¿No tienes cuenta? Regístrate gratis'
                        : '¿Ya tienes cuenta? Inicia sesión'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            )}

            {/* Captcha Mount Point required for Clerk bot protection */}
            <View nativeID="clerk-captcha" />

            <TouchableOpacity style={styles.closeBtn} onPress={onClose} activeOpacity={0.7}>
              <Text style={styles.closeBtnText}>Continuar en modo local</Text>
            </TouchableOpacity>
              </>
            )}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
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
    maxHeight: '90%',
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
  scrollContent: {
    paddingBottom: spacing.md,
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing.md,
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
  socialButtonsContainer: {
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  socialBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.sm + 4,
    ...shadows.sm,
  },
  socialBtnText: {
    fontSize: fontSize.sm + 1,
    fontFamily: fonts.body,
    fontWeight: '600',
    color: colors.text,
  },
  appleBtn: {
    backgroundColor: '#000',
    borderColor: '#000',
  },
  appleBtnText: {
    color: '#FFF',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing.md,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.borderSoft,
  },
  dividerText: {
    paddingHorizontal: spacing.sm,
    fontSize: fontSize.xs,
    fontFamily: fonts.body,
    color: colors.textLight,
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
    paddingVertical: spacing.sm + 2,
    fontSize: fontSize.sm + 1,
    fontFamily: fonts.body,
    color: colors.text,
  },
  primaryBtn: {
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
  textBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
  },
  textBtnText: {
    fontSize: fontSize.xs + 1,
    fontFamily: fonts.body,
    fontWeight: '700',
    color: colors.primaryDark,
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
  termsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceAlt,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.sm,
    marginBottom: spacing.md,
    gap: spacing.xs + 2,
  },
  checkboxHit: {
    padding: 4,
  },
  termsLabel: {
    flex: 1,
    fontSize: fontSize.xs + 1,
    fontFamily: fonts.body,
    color: colors.text,
    lineHeight: 18,
  },
  termsLink: {
    color: colors.primaryDark,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  termsHeading: {
    fontSize: fontSize.sm + 1,
    fontFamily: fonts.heading,
    fontWeight: '700',
    color: colors.primaryDark,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  termsBody: {
    fontSize: fontSize.sm,
    fontFamily: fonts.body,
    color: colors.textSecondary,
    lineHeight: 20,
  },
});
