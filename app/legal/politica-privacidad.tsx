import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppIcon } from '../../src/components/common/AppIcon';
import {
  useTheme,
  useThemedStyles,
  type ThemeColors,
  spacing,
  fontSize,
  fonts,
  borderRadius,
} from '../../src/theme';

export default function PoliticaPrivacidadScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
          activeOpacity={0.75}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityLabel="Volver"
        >
          <AppIcon name="arrow-back" size="md" color={colors.primaryDark} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Política de Privacidad</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + spacing.xl }]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Política de Privacidad</Text>
        <Text style={styles.updated}>Última actualización: 24 de diciembre de 2026</Text>

        <View style={styles.section}>
          <Text style={styles.heading}>1. Modo local y offline-first</Text>
          <Text style={styles.text}>
            Puedes usar SonIA sin crear cuenta. Tus recetas, ingredientes de despensa e historial de
            conversaciones se almacenan localmente en tu dispositivo mediante SQLite.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.heading}>2. Cuenta y sincronización (Clerk)</Text>
          <Text style={styles.text}>
            Si decides iniciar sesión con correo o Google (a través de Clerk), solo recibimos tu
            identificador, correo y nombre para autenticar tu cuenta, gestionar la prueba gratuita
            de 7 días o Plan Pro y sincronizar tus recetas entre dispositivos.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.heading}>3. Asistente IA y búsqueda web</Text>
          <Text style={styles.text}>
            En el modo gestionado (prueba de 7 días o Plan Pro), tus consultas culinarias y las
            fotografías que adjuntes se envían de forma cifrada a través de nuestro proxy
            (Cloudflare Workers) a OpenRouter y Serper.dev únicamente para responder tu solicitud.
            En el modo BYOK, tus API keys se guardan cifradas solo en tu dispositivo mediante
            expo-secure-store.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.heading}>4. Cuotas, prueba y términos de uso</Text>
          <Text style={styles.text}>
            La prueba gratuita de 7 días incluye hasta 25 mensajes diarios con SonIA y 10 búsquedas
            web semanales (una prueba por cuenta). El Plan Pro elimina estos límites de cuota. Las
            sugerencias culinarias generadas por IA son orientativas: verifica siempre ingredientes
            y posibles alérgenos.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.heading}>5. Lo que NO hacemos y contacto</Text>
          <Text style={styles.text}>
            No mostramos publicidad, no usamos rastreadores ni vendemos tus datos. Para solicitar la
            eliminación de tu cuenta o datos en la nube, escríbenos a contacto@bazaes.cl.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderBottomWidth: 1,
      borderBottomColor: colors.borderSoft,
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
    },
    headerTitle: {
      fontSize: fontSize.md,
      fontFamily: fonts.heading,
      fontWeight: '700',
      color: colors.text,
    },
    scrollContent: {
      padding: spacing.lg,
    },
    title: {
      fontSize: fontSize.xxl,
      fontFamily: fonts.display,
      fontWeight: '700',
      color: colors.text,
      marginBottom: spacing.xs,
    },
    updated: {
      fontSize: fontSize.xs,
      fontFamily: fonts.body,
      color: colors.textLight,
      marginBottom: spacing.lg,
    },
    section: {
      marginBottom: spacing.lg,
    },
    heading: {
      fontSize: fontSize.md,
      fontFamily: fonts.heading,
      fontWeight: '700',
      color: colors.primaryDark,
      marginBottom: spacing.xs,
    },
    text: {
      fontSize: fontSize.sm + 1,
      fontFamily: fonts.body,
      color: colors.textSecondary,
      lineHeight: 22,
    },
  });
