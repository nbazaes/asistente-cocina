import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useUser, useClerk } from '@clerk/expo';
import { AppIcon } from '../common/AppIcon';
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

interface AccountEditModalProps {
  visible: boolean;
  onClose: () => void;
}

export function AccountEditModal({ visible, onClose }: AccountEditModalProps) {
  const { user } = useUser();
  const { signOut } = useClerk();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [firstName, setFirstName] = useState(user?.firstName ?? '');
  const [lastName, setLastName] = useState(user?.lastName ?? '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (visible && user) {
      setFirstName(user.firstName ?? '');
      setLastName(user.lastName ?? '');
      setCurrentPassword('');
      setNewPassword('');
    }
  }, [visible, user]);

  if (!user) return null;

  const handleSaveProfile = async () => {
    setSavingProfile(true);
    try {
      await user.update({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
      });
      showAlert('Perfil actualizado', 'Tus datos de cuenta se guardaron correctamente.', undefined, 'checkmark-circle-outline');
    } catch (err: any) {
      const msg =
        err?.errors?.[0]?.longMessage ||
        err?.errors?.[0]?.message ||
        err?.message ||
        'No se pudo actualizar el perfil.';
      showAlert('Error', msg, undefined, 'alert-circle-outline');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUpdatePassword = async () => {
    if (newPassword.length < 8) {
      showAlert('Contraseña muy corta', 'La nueva contraseña debe tener al menos 8 caracteres.', undefined, 'alert-circle-outline');
      return;
    }
    setSavingPassword(true);
    try {
      await user.updatePassword({
        currentPassword: currentPassword || undefined,
        newPassword,
        signOutOfOtherSessions: false,
      });
      setCurrentPassword('');
      setNewPassword('');
      showAlert('Contraseña actualizada', 'Tu nueva contraseña ya está activa.', undefined, 'checkmark-circle-outline');
    } catch (err: any) {
      const msg =
        err?.errors?.[0]?.longMessage ||
        err?.errors?.[0]?.message ||
        err?.message ||
        'No se pudo actualizar la contraseña.';
      showAlert('Error', msg, undefined, 'alert-circle-outline');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleDeleteAccount = () => {
    showAlert(
      'Eliminar cuenta',
      'Esta acción eliminará permanentemente tu cuenta y no se puede deshacer. Tus recetas locales seguirán en este dispositivo.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar cuenta',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              await user.delete();
              await signOut();
              onClose();
            } catch (err: any) {
              const msg =
                err?.errors?.[0]?.longMessage ||
                err?.errors?.[0]?.message ||
                err?.message ||
                'No se pudo eliminar la cuenta.';
              showAlert('Error', msg, undefined, 'alert-circle-outline');
            } finally {
              setDeleting(false);
            }
          },
        },
      ],
      'trash-outline',
    );
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <View style={styles.sheet}>
          <View style={styles.handleBar}>
            <View style={styles.handle} />
          </View>

          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <View style={styles.header}>
              <Text style={styles.title}>Ajustes de cuenta</Text>
              <Text style={styles.subtitle}>{user.primaryEmailAddress?.emailAddress || ''}</Text>
            </View>

            {/* Profile Info */}
            <Text style={styles.sectionLabel}>Datos personales</Text>
            <Text style={styles.label}>Nombre</Text>
            <TextInput
              style={styles.input}
              placeholder="Tu nombre"
              placeholderTextColor={colors.textLight}
              value={firstName}
              onChangeText={setFirstName}
            />

            <Text style={styles.label}>Apellido</Text>
            <TextInput
              style={styles.input}
              placeholder="Tu apellido"
              placeholderTextColor={colors.textLight}
              value={lastName}
              onChangeText={setLastName}
            />

            <TouchableOpacity
              style={[styles.primaryBtn, savingProfile && styles.btnDisabled]}
              onPress={handleSaveProfile}
              disabled={savingProfile}
              activeOpacity={0.85}
            >
              {savingProfile ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.primaryBtnText}>Guardar perfil</Text>
              )}
            </TouchableOpacity>

            <View style={styles.divider} />

            {/* Password */}
            <Text style={styles.sectionLabel}>Seguridad</Text>
            {user.passwordEnabled ? (
              <>
                <Text style={styles.label}>Contraseña actual</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Tu contraseña actual"
                  placeholderTextColor={colors.textLight}
                  value={currentPassword}
                  onChangeText={setCurrentPassword}
                  secureTextEntry
                />
              </>
            ) : null}

            <Text style={styles.label}>Nueva contraseña</Text>
            <TextInput
              style={styles.input}
              placeholder="Mínimo 8 caracteres"
              placeholderTextColor={colors.textLight}
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
            />

            <TouchableOpacity
              style={[styles.secondaryBtn, savingPassword && styles.btnDisabled]}
              onPress={handleUpdatePassword}
              disabled={savingPassword}
              activeOpacity={0.85}
            >
              {savingPassword ? (
                <ActivityIndicator color={colors.primaryDark} />
              ) : (
                <Text style={styles.secondaryBtnText}>
                  {user.passwordEnabled ? 'Cambiar contraseña' : 'Establecer contraseña'}
                </Text>
              )}
            </TouchableOpacity>

            <View style={styles.divider} />

            {/* Danger Zone */}
            <TouchableOpacity
              style={[styles.dangerBtn, deleting && styles.btnDisabled]}
              onPress={handleDeleteAccount}
              disabled={deleting}
              activeOpacity={0.8}
            >
              <AppIcon name="trash-outline" size="sm" color={colors.error} />
              <Text style={styles.dangerBtnText}>
                {deleting ? 'Eliminando cuenta...' : 'Eliminar mi cuenta'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.closeBtn} onPress={onClose} activeOpacity={0.7}>
              <Text style={styles.closeBtnText}>Cerrar</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: colors.overlay,
      justifyContent: 'flex-end',
    },
    sheet: {
      backgroundColor: colors.background,
      borderTopLeftRadius: borderRadius.xl,
      borderTopRightRadius: borderRadius.xl,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.sm,
      paddingBottom: Platform.OS === 'ios' ? spacing.xxl : spacing.lg,
      maxHeight: '90%',
      ...shadows.lg,
    },
    handleBar: {
      alignItems: 'center',
      paddingVertical: spacing.xs + 2,
    },
    handle: {
      width: 36,
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.borderSoft,
    },
    content: {
      paddingBottom: spacing.md,
    },
    header: {
      alignItems: 'center',
      marginBottom: spacing.md,
    },
    title: {
      fontSize: fontSize.xl + 2,
      fontFamily: fonts.display,
      fontWeight: '700',
      color: colors.text,
    },
    subtitle: {
      fontSize: fontSize.xs + 1,
      fontFamily: fonts.body,
      color: colors.textSecondary,
      marginTop: 4,
    },
    sectionLabel: {
      fontSize: fontSize.sm,
      fontFamily: fonts.heading,
      fontWeight: '700',
      color: colors.primaryDark,
      marginBottom: spacing.xs,
    },
    label: {
      fontSize: fontSize.xs + 1,
      fontFamily: fonts.body,
      fontWeight: '600',
      color: colors.text,
      marginTop: spacing.sm,
      marginBottom: spacing.xs,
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
    primaryBtn: {
      backgroundColor: colors.primary,
      borderRadius: borderRadius.md,
      paddingVertical: spacing.sm + 5,
      alignItems: 'center',
      marginTop: spacing.md,
      ...shadows.sm,
    },
    primaryBtnText: {
      color: colors.white,
      fontSize: fontSize.sm + 1,
      fontFamily: fonts.body,
      fontWeight: '700',
    },
    secondaryBtn: {
      backgroundColor: colors.surfaceMint,
      borderWidth: 1,
      borderColor: colors.surfaceSageStrong,
      borderRadius: borderRadius.md,
      paddingVertical: spacing.sm + 5,
      alignItems: 'center',
      marginTop: spacing.md,
    },
    secondaryBtnText: {
      color: colors.primaryDark,
      fontSize: fontSize.sm + 1,
      fontFamily: fonts.body,
      fontWeight: '700',
    },
    dangerBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      backgroundColor: colors.errorBg,
      borderWidth: 1,
      borderColor: colors.error,
      borderRadius: borderRadius.md,
      paddingVertical: spacing.sm + 4,
    },
    dangerBtnText: {
      color: colors.error,
      fontSize: fontSize.sm,
      fontFamily: fonts.body,
      fontWeight: '700',
    },
    btnDisabled: {
      opacity: 0.6,
    },
    divider: {
      height: 1,
      backgroundColor: colors.borderSoft,
      marginVertical: spacing.lg,
    },
    closeBtn: {
      alignItems: 'center',
      marginTop: spacing.md,
      paddingVertical: spacing.sm,
    },
    closeBtnText: {
      fontSize: fontSize.xs + 1,
      fontFamily: fonts.body,
      color: colors.textSecondary,
      textDecorationLine: 'underline',
    },
  });
