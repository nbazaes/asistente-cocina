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
import { useSignIn, useSignUp, useSSO, useAuth } from '@clerk/expo';
import { useRepositories } from '../../data/repositories/RepositoryProvider';
import { useRecipeStore } from '../../stores/useRecipeStore';
import { CloudSyncService } from '../../services/sync/CloudSyncService';
import { colors, spacing, fontSize, borderRadius, fonts, shadows } from '../../theme';

interface AuthModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function AuthModal({ visible, onClose, onSuccess }: AuthModalProps) {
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
    setErrorMessage(null);
    setSsoLoading(strategy);
    try {
      const { createdSessionId, setActive, signIn: ssoSignIn, signUp: ssoSignUp } = await startSSOFlow({
        strategy,
      });

      if (createdSessionId && setActive) {
        await setActive({ session: createdSessionId });
        const uid = ssoSignIn?.id || ssoSignUp?.id || 'authenticated_user';
        await handlePostAuthSuccess(uid);
      }
    } catch (err: any) {
      console.error('SSO error:', err);
      setErrorMessage(err.message || 'Error al iniciar sesión con el proveedor social.');
    } finally {
      setSsoLoading(null);
    }
  };

  const handleEmailSubmit = async () => {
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
          <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
            <View style={styles.header}>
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
                  : 'Sincroniza tus recetas en todos tus dispositivos'}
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
                  placeholderTextColor={colors.textSecondary}
                  value={code}
                  onChangeText={setCode}
                  keyboardType="number-pad"
                  autoFocus
                />

                <TouchableOpacity
                  style={[styles.primaryBtn, isSubmitting && styles.btnDisabled]}
                  onPress={handleVerifyCode}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <ActivityIndicator color={colors.surface} />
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
                >
                  <Text style={styles.textBtnText}>Volver al registro</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                {/* Social Login Buttons */}
                <View style={styles.socialButtonsContainer}>
                  <TouchableOpacity
                    style={[styles.socialBtn, ssoLoading === 'oauth_google' && styles.btnDisabled]}
                    onPress={() => handleSSO('oauth_google')}
                    disabled={isSubmitting}
                  >
                    {ssoLoading === 'oauth_google' ? (
                      <ActivityIndicator size="small" color={colors.text} />
                    ) : (
                      <Text style={styles.socialBtnText}>Continuar con Google</Text>
                    )}
                  </TouchableOpacity>

                  {Platform.OS === 'ios' && (
                    <TouchableOpacity
                      style={[styles.socialBtn, styles.appleBtn, ssoLoading === 'oauth_apple' && styles.btnDisabled]}
                      onPress={() => handleSSO('oauth_apple')}
                      disabled={isSubmitting}
                    >
                      {ssoLoading === 'oauth_apple' ? (
                        <ActivityIndicator size="small" color="#FFF" />
                      ) : (
                        <Text style={[styles.socialBtnText, styles.appleBtnText]}>
                          Continuar con Apple
                        </Text>
                      )}
                    </TouchableOpacity>
                  )}
                </View>

                <View style={styles.dividerRow}>
                  <View style={styles.dividerLine} />
                  <Text style={styles.dividerText}>o con tu correo</Text>
                  <View style={styles.dividerLine} />
                </View>

                {/* Email Form */}
                <View style={styles.form}>
                  <Text style={styles.label}>Correo Electrónico</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="tu@email.com"
                    placeholderTextColor={colors.textSecondary}
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                    keyboardType="email-address"
                  />

                  <Text style={styles.label}>Contraseña</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Mínimo 8 caracteres"
                    placeholderTextColor={colors.textSecondary}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                  />

                  <TouchableOpacity
                    style={[styles.primaryBtn, isSubmitting && styles.btnDisabled]}
                    onPress={handleEmailSubmit}
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <ActivityIndicator color={colors.surface} />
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
                  >
                    <Text style={styles.textBtnText}>
                      {mode === 'signin'
                        ? '¿No tienes cuenta? Regístrate aquí'
                        : '¿Ya tienes cuenta? Inicia sesión'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            )}

            {/* Captcha Mount Point required for Clerk bot protection */}
            <View nativeID="clerk-captcha" />

            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Text style={styles.closeBtnText}>Continuar como invitado</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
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
    maxHeight: '85%',
    ...shadows.lg,
  },
  scrollContent: {
    paddingBottom: spacing.md,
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
  socialButtonsContainer: {
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  socialBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.md,
    ...shadows.sm,
  },
  socialBtnText: {
    fontSize: fontSize.md,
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
    backgroundColor: colors.border,
  },
  dividerText: {
    paddingHorizontal: spacing.md,
    fontSize: fontSize.xs,
    fontFamily: fonts.body,
    color: colors.textSecondary,
  },
  form: {
    gap: spacing.sm,
  },
  label: {
    fontSize: fontSize.sm,
    fontFamily: fonts.body,
    fontWeight: '600',
    color: colors.text,
    marginTop: spacing.xs,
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
  textBtn: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  textBtnText: {
    fontSize: fontSize.sm,
    fontFamily: fonts.body,
    fontWeight: '600',
    color: colors.primary,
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
    textDecorationLine: 'underline',
  },
});
