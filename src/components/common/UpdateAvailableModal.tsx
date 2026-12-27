import React, { useEffect, useRef, useState } from 'react';
import {
  Linking,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { useUpdateStore } from '../../stores/useUpdateStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { showAlert } from '../../stores/useAlertStore';
import type { InlineRun, ReleaseNoteBlock } from '../../services/UpdateCheckService';
import {
  canInstallUpdatesInApp,
  downloadAndLaunchUpdateInstaller,
  isDownloadAbortError,
  openSystemInstaller,
  type UpdateDownloadProgress,
} from '../../services/UpdateInstallerService';
import { AppIcon } from './AppIcon';
import { SoniaAvatar } from './SoniaAvatar';
import { AnimatedProgressBar, PressableScale } from '../motion';
import {
  borderRadius,
  fonts,
  fontSize,
  shadows,
  spacing,
  tabularNums,
  useTheme,
  useThemedStyles,
  type ThemeColors,
} from '../../theme';

function FormattedRuns({
  runs,
  baseStyle,
  boldStyle,
  italicStyle,
}: {
  runs: InlineRun[];
  baseStyle: object;
  boldStyle: object;
  italicStyle: object;
}) {
  return (
    <Text style={baseStyle}>
      {runs.map((run, idx) => (
        <Text
          key={idx}
          style={[run.bold && boldStyle, run.italic && italicStyle]}
        >
          {run.text}
        </Text>
      ))}
    </Text>
  );
}

const FALLBACK_GUIDE_STEPS = [
  {
    number: '1',
    title: 'Abre el archivo descargado',
    description:
      'Cuando termine la descarga, toca el aviso en la parte superior de tu teléfono o búscalo en tu carpeta de Descargas.',
  },
  {
    number: '2',
    title: 'Confirma en "Actualizar"',
    description:
      'Si tu teléfono pide permiso la primera vez, actívalo y vuelve atrás para continuar.',
  },
  {
    number: '3',
    title: 'Vuelve a abrir SonIA',
    description:
      'En pocos segundos quedará lista con todas tus recetas guardadas intactas.',
  },
] as const;

type ModalStep = 'announce' | 'downloading' | 'ready' | 'guide';

function formatProgressMb(mb: number): string {
  return mb < 10 ? mb.toFixed(1) : String(Math.round(mb));
}

export function UpdateAvailableModal() {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const visible = useUpdateStore((s) => s.visible);
  const update = useUpdateStore((s) => s.update);
  const hideUpdate = useUpdateStore((s) => s.hideUpdate);
  const dismissUpdateVersion = useSettingsStore((s) => s.dismissUpdateVersion);

  const [step, setStep] = useState<ModalStep>('announce');
  const [opening, setOpening] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState<UpdateDownloadProgress | null>(null);
  const [downloadedContentUri, setDownloadedContentUri] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const lastProgressEmitRef = useRef(0);

  const inAppSupported = canInstallUpdatesInApp();

  useEffect(() => {
    if (!visible) {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
      setStep('announce');
      setOpening(false);
      setDownloadProgress(null);
      setDownloadedContentUri(null);
    }
  }, [visible, update?.version]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  if (!visible || !update) return null;

  const closeModal = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setStep('announce');
    setDownloadProgress(null);
    setDownloadedContentUri(null);
    hideUpdate();
  };

  const handleBackdropOrBack = () => {
    // Avoid aborting an active download by accidental backdrop tap
    if (step === 'downloading') return;
    if (step === 'announce') {
      dismissUpdateVersion(update.version);
    }
    closeModal();
  };

  const handleCancelDownload = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setDownloadProgress(null);
    setStep('announce');
  };

  const startBrowserFallback = async () => {
    setOpening(true);
    try {
      await Linking.openURL(update.downloadUrl);
      setStep('guide');
    } catch {
      closeModal();
      setTimeout(() => {
        showAlert(
          'No se pudo iniciar la descarga',
          'No logramos abrir la descarga en este momento. Inténtalo nuevamente en unos minutos.',
          undefined,
          'alert-circle-outline',
        );
      }, 60);
    } finally {
      setOpening(false);
    }
  };

  const handleStartUpdate = async () => {
    if (opening || step === 'downloading') return;

    if (!inAppSupported) {
      await startBrowserFallback();
      return;
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    lastProgressEmitRef.current = 0;
    setDownloadProgress(null);
    setStep('downloading');

    try {
      const result = await downloadAndLaunchUpdateInstaller({
        downloadUrl: update.downloadUrl,
        expectedSizeBytes: update.fileSizeBytes,
        signal: controller.signal,
        onProgress: (data) => {
          const now = Date.now();
          // Throttle state updates to keep UI animations smooth
          if (now - lastProgressEmitRef.current < 120 && data.progress !== 1) {
            return;
          }
          lastProgressEmitRef.current = now;
          setDownloadProgress(data);
        },
      });

      if (controller.signal.aborted) return;
      abortControllerRef.current = null;
      setDownloadedContentUri(result.contentUri);
      setStep('ready');
    } catch (err) {
      abortControllerRef.current = null;
      if (isDownloadAbortError(err) || controller.signal.aborted) {
        setDownloadProgress(null);
        setStep('announce');
        return;
      }

      // Fall back smoothly to browser download + 3-step guide
      setDownloadProgress(null);
      await startBrowserFallback();
    }
  };

  const handleReopenInstaller = async () => {
    if (!downloadedContentUri || opening) return;
    setOpening(true);
    try {
      await openSystemInstaller(downloadedContentUri);
    } catch {
      await startBrowserFallback();
    } finally {
      setOpening(false);
    }
  };

  const versionPillText = update.fileSizeLabel
    ? `Versión ${update.version} · ${update.fileSizeLabel}`
    : `Versión ${update.version}`;

  const progressRatio = downloadProgress?.progress ?? 0;
  const progressPercent =
    downloadProgress?.progress !== null && downloadProgress?.progress !== undefined
      ? Math.round(downloadProgress.progress * 100)
      : null;

  const progressBytesLabel = (() => {
    if (!downloadProgress || downloadProgress.bytesWritten <= 0) {
      return 'Conectando...';
    }
    const down = formatProgressMb(downloadProgress.downloadedMb);
    if (downloadProgress.totalMb !== null) {
      return `${down} MB de ${formatProgressMb(downloadProgress.totalMb)} MB`;
    }
    return `${down} MB descargados`;
  })();

  const renderBlock = (block: ReleaseNoteBlock, index: number) => {
    if (block.type === 'heading') {
      return (
        <Text
          key={index}
          style={[styles.noteHeading, index > 0 && styles.noteHeadingSpaced]}
        >
          {block.text}
        </Text>
      );
    }

    if (block.type === 'bullet') {
      return (
        <View key={index} style={styles.noteBulletRow}>
          <View style={styles.noteBulletIcon}>
            <AppIcon name="checkmark" size="xs" color={colors.primary} />
          </View>
          <View style={styles.noteBulletContent}>
            <FormattedRuns
              runs={block.runs}
              baseStyle={styles.noteText}
              boldStyle={styles.noteBold}
              italicStyle={styles.noteItalic}
            />
          </View>
        </View>
      );
    }

    return (
      <View key={index} style={styles.noteParagraphWrap}>
        <FormattedRuns
          runs={block.runs}
          baseStyle={styles.noteText}
          boldStyle={styles.noteBold}
          italicStyle={styles.noteItalic}
        />
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleBackdropOrBack}
    >
      <TouchableWithoutFeedback onPress={handleBackdropOrBack}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback onPress={() => {}}>
            <View style={styles.card}>
              {step === 'announce' && (
                <>
                  <View style={styles.headerBlock}>
                    <SoniaAvatar size={44} withBadge animated />

                    <View style={styles.versionPill}>
                      <AppIcon
                        name="sparkles-outline"
                        size="xs"
                        color={colors.primaryDark}
                      />
                      <Text style={[styles.versionPillText, tabularNums]}>
                        {versionPillText}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.title}>Nueva versión disponible</Text>
                  <Text style={styles.subtitle}>
                    Actualiza SonIA para disfrutar las últimas mejoras. Tus recetas guardadas se mantienen intactas.
                  </Text>

                  {update.notes.length > 0 && (
                    <View style={styles.notesCard}>
                      <ScrollView
                        style={styles.notesScroll}
                        contentContainerStyle={styles.notesContent}
                        showsVerticalScrollIndicator
                        nestedScrollEnabled
                      >
                        {update.notes.map(renderBlock)}
                      </ScrollView>
                    </View>
                  )}

                  <View style={styles.actionsRow}>
                    <View style={styles.actionCell}>
                      <PressableScale
                        style={[styles.btn, styles.btnSecondary]}
                        onPress={handleBackdropOrBack}
                        accessibilityRole="button"
                        accessibilityLabel="Más tarde"
                      >
                        <Text style={styles.btnSecondaryText}>Más tarde</Text>
                      </PressableScale>
                    </View>

                    <View style={styles.actionCell}>
                      <PressableScale
                        style={[styles.btn, styles.btnPrimary, opening && styles.btnDisabled]}
                        onPress={handleStartUpdate}
                        disabled={opening}
                        accessibilityRole="button"
                        accessibilityLabel={inAppSupported ? 'Actualizar' : 'Descargar'}
                      >
                        <AppIcon
                          name="download-outline"
                          size="sm"
                          color={colors.white}
                        />
                        <Text style={styles.btnPrimaryText}>
                          {opening
                            ? 'Abriendo...'
                            : inAppSupported
                              ? 'Actualizar'
                              : 'Descargar'}
                        </Text>
                      </PressableScale>
                    </View>
                  </View>
                </>
              )}

              {step === 'downloading' && (
                <>
                  <View style={styles.headerBlock}>
                    <SoniaAvatar size={44} withBadge animated />

                    <View style={styles.versionPill}>
                      <AppIcon
                        name="cloud-download-outline"
                        size="xs"
                        color={colors.primaryDark}
                      />
                      <Text style={[styles.versionPillText, tabularNums]}>
                        Versión {update.version}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.title}>Descargando actualización</Text>
                  <Text style={styles.subtitle}>
                    Espera un momento sin cerrar la app. Al terminar se abrirá el instalador automáticamente.
                  </Text>

                  <View style={styles.progressCard}>
                    <View style={styles.progressMetaRow}>
                      <Text style={[styles.progressMetaText, tabularNums]}>
                        {progressBytesLabel}
                      </Text>
                      {progressPercent !== null && (
                        <Text style={[styles.progressPercentText, tabularNums]}>
                          {progressPercent}%
                        </Text>
                      )}
                    </View>
                    <AnimatedProgressBar progress={progressRatio} height={8} />
                  </View>

                  <View style={styles.guideActions}>
                    <PressableScale
                      style={[styles.btn, styles.btnSecondary]}
                      onPress={handleCancelDownload}
                      accessibilityRole="button"
                      accessibilityLabel="Cancelar descarga"
                    >
                      <Text style={styles.btnSecondaryText}>Cancelar</Text>
                    </PressableScale>
                  </View>
                </>
              )}

              {step === 'ready' && (
                <>
                  <View style={styles.headerBlock}>
                    <View style={styles.guideIconBadge}>
                      <AppIcon
                        name="checkmark-circle-outline"
                        size="lg"
                        color={colors.primaryDark}
                      />
                    </View>
                    <View style={styles.versionPill}>
                      <AppIcon
                        name="sparkles-outline"
                        size="xs"
                        color={colors.primaryDark}
                      />
                      <Text style={[styles.versionPillText, tabularNums]}>
                        Descarga completa · v{update.version}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.title}>Lista para instalar</Text>
                  <Text style={styles.subtitle}>
                    Confirma en &ldquo;Actualizar&rdquo; en la pantalla de tu teléfono. Si pide permiso la primera vez, actívalo y vuelve atrás.
                  </Text>

                  <View style={styles.actionsRow}>
                    <View style={styles.actionCell}>
                      <PressableScale
                        style={[styles.btn, styles.btnSecondary]}
                        onPress={closeModal}
                        accessibilityRole="button"
                        accessibilityLabel="Cerrar"
                      >
                        <Text style={styles.btnSecondaryText}>Cerrar</Text>
                      </PressableScale>
                    </View>

                    <View style={styles.actionCell}>
                      <PressableScale
                        style={[styles.btn, styles.btnPrimary, opening && styles.btnDisabled]}
                        onPress={handleReopenInstaller}
                        disabled={opening}
                        accessibilityRole="button"
                        accessibilityLabel="Abrir instalador"
                      >
                        <AppIcon
                          name="arrow-up-circle-outline"
                          size="sm"
                          color={colors.white}
                        />
                        <Text style={styles.btnPrimaryText}>
                          {opening ? 'Abriendo...' : 'Instalar'}
                        </Text>
                      </PressableScale>
                    </View>
                  </View>
                </>
              )}

              {step === 'guide' && (
                <>
                  <View style={styles.headerBlock}>
                    <View style={styles.guideIconBadge}>
                      <AppIcon
                        name="checkmark-circle-outline"
                        size="lg"
                        color={colors.primaryDark}
                      />
                    </View>
                    <View style={styles.versionPill}>
                      <AppIcon
                        name="download-outline"
                        size="xs"
                        color={colors.primaryDark}
                      />
                      <Text style={[styles.versionPillText, tabularNums]}>
                        Descarga iniciada · v{update.version}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.title}>Cómo completar la actualización</Text>
                  <Text style={styles.subtitle}>
                    Solo sigue estos 3 pasos rápidos en tu teléfono:
                  </Text>

                  <View style={styles.guideCard}>
                    {FALLBACK_GUIDE_STEPS.map((item) => (
                      <View key={item.number} style={styles.guideStepRow}>
                        <View style={styles.guideStepCircle}>
                          <Text style={[styles.guideStepNumber, tabularNums]}>
                            {item.number}
                          </Text>
                        </View>
                        <View style={styles.guideStepBody}>
                          <Text style={styles.guideStepTitle}>{item.title}</Text>
                          <Text style={styles.guideStepDesc}>{item.description}</Text>
                        </View>
                      </View>
                    ))}
                  </View>

                  <View style={styles.guideActions}>
                    <PressableScale
                      style={[styles.btn, styles.btnPrimary]}
                      onPress={closeModal}
                      accessibilityRole="button"
                      accessibilityLabel="Entendido"
                    >
                      <Text style={styles.btnPrimaryText}>Entendido</Text>
                    </PressableScale>

                    <PressableScale
                      style={styles.retryLink}
                      onPress={startBrowserFallback}
                      disabled={opening}
                      accessibilityRole="button"
                      accessibilityLabel="Volver a descargar"
                    >
                      <Text style={styles.retryLinkText}>
                        {opening
                          ? 'Abriendo descarga...'
                          : '¿No empezó la descarga? Intentar de nuevo'}
                      </Text>
                    </PressableScale>
                  </View>
                </>
              )}
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: colors.overlay,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: spacing.lg,
    },
    card: {
      width: '100%',
      maxWidth: 348,
      backgroundColor: colors.surface,
      borderRadius: borderRadius.xl,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.lg + 2,
      paddingBottom: spacing.lg,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.border,
      ...shadows.lg,
    },
    headerBlock: {
      alignItems: 'center',
      gap: spacing.sm + 2,
      marginBottom: spacing.sm + 2,
    },
    versionPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: colors.surfaceMint,
      borderColor: colors.surfaceSageStrong,
      borderWidth: 1,
      borderRadius: borderRadius.full,
      paddingHorizontal: spacing.sm + 4,
      paddingVertical: 4,
    },
    versionPillText: {
      fontSize: fontSize.xs,
      fontFamily: fonts.heading,
      fontWeight: '600',
      color: colors.primaryDark,
    },
    title: {
      fontSize: fontSize.xl,
      fontFamily: fonts.display,
      fontWeight: '600',
      color: colors.text,
      textAlign: 'center',
      lineHeight: 28,
    },
    subtitle: {
      fontSize: fontSize.sm,
      fontFamily: fonts.body,
      color: colors.textSecondary,
      textAlign: 'center',
      lineHeight: 20,
      marginTop: spacing.xs + 2,
      paddingHorizontal: spacing.xs,
    },
    notesCard: {
      width: '100%',
      backgroundColor: colors.surfaceAlt,
      borderColor: colors.borderSoft,
      borderWidth: 1,
      borderRadius: borderRadius.md,
      marginTop: spacing.md,
      overflow: 'hidden',
    },
    notesScroll: {
      maxHeight: 210,
    },
    notesContent: {
      paddingHorizontal: spacing.md - 2,
      paddingVertical: spacing.sm + 4,
      gap: spacing.xs + 2,
    },
    noteHeading: {
      fontSize: fontSize.xs + 1,
      fontFamily: fonts.heading,
      fontWeight: '700',
      color: colors.primaryDark,
      marginBottom: 2,
    },
    noteHeadingSpaced: {
      marginTop: spacing.sm,
    },
    noteBulletRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: spacing.sm,
    },
    noteBulletIcon: {
      marginTop: 2,
    },
    noteBulletContent: {
      flex: 1,
    },
    noteParagraphWrap: {
      marginBottom: 2,
    },
    noteText: {
      fontSize: fontSize.xs + 1,
      fontFamily: fonts.body,
      color: colors.text,
      lineHeight: 19,
    },
    noteBold: {
      fontWeight: '700',
    },
    noteItalic: {
      fontStyle: 'italic',
    },
    progressCard: {
      width: '100%',
      backgroundColor: colors.surfaceAlt,
      borderColor: colors.borderSoft,
      borderWidth: 1,
      borderRadius: borderRadius.md,
      marginTop: spacing.md,
      paddingHorizontal: spacing.md - 2,
      paddingVertical: spacing.md - 2,
      gap: spacing.sm,
    },
    progressMetaRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    progressMetaText: {
      fontSize: fontSize.xs + 1,
      fontFamily: fonts.body,
      color: colors.textSecondary,
      fontWeight: '500',
    },
    progressPercentText: {
      fontSize: fontSize.sm,
      fontFamily: fonts.heading,
      color: colors.primaryDark,
      fontWeight: '700',
    },
    actionsRow: {
      width: '100%',
      flexDirection: 'row',
      gap: spacing.sm + 2,
      marginTop: spacing.md + 2,
    },
    actionCell: {
      flex: 1,
    },
    btn: {
      width: '100%',
      paddingVertical: spacing.sm + 4,
      paddingHorizontal: spacing.sm + 4,
      borderRadius: borderRadius.md,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
    },
    btnSecondary: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    btnPrimary: {
      backgroundColor: colors.primary,
      ...shadows.sm,
    },
    btnDisabled: {
      opacity: 0.7,
    },
    btnSecondaryText: {
      fontSize: fontSize.sm,
      fontFamily: fonts.body,
      fontWeight: '600',
      color: colors.textSecondary,
    },
    btnPrimaryText: {
      fontSize: fontSize.sm,
      fontFamily: fonts.body,
      fontWeight: '700',
      color: colors.white,
    },
    guideIconBadge: {
      width: 56,
      height: 56,
      borderRadius: borderRadius.lg,
      backgroundColor: colors.surfaceMint,
      borderWidth: 1,
      borderColor: colors.surfaceSageStrong,
      alignItems: 'center',
      justifyContent: 'center',
    },
    guideCard: {
      width: '100%',
      backgroundColor: colors.surfaceAlt,
      borderColor: colors.borderSoft,
      borderWidth: 1,
      borderRadius: borderRadius.md,
      marginTop: spacing.md,
      paddingHorizontal: spacing.md - 2,
      paddingVertical: spacing.sm + 4,
      gap: spacing.sm + 4,
    },
    guideStepRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: spacing.sm + 2,
    },
    guideStepCircle: {
      width: 24,
      height: 24,
      borderRadius: borderRadius.full,
      backgroundColor: colors.surfaceMint,
      borderWidth: 1,
      borderColor: colors.surfaceSageStrong,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 1,
    },
    guideStepNumber: {
      fontSize: fontSize.xs,
      fontFamily: fonts.heading,
      fontWeight: '700',
      color: colors.primaryDark,
    },
    guideStepBody: {
      flex: 1,
      gap: 2,
    },
    guideStepTitle: {
      fontSize: fontSize.sm,
      fontFamily: fonts.heading,
      fontWeight: '700',
      color: colors.text,
    },
    guideStepDesc: {
      fontSize: fontSize.xs + 1,
      fontFamily: fonts.body,
      color: colors.textSecondary,
      lineHeight: 18,
    },
    guideActions: {
      width: '100%',
      marginTop: spacing.md + 2,
      gap: spacing.sm,
    },
    retryLink: {
      paddingVertical: spacing.xs + 2,
      alignItems: 'center',
    },
    retryLinkText: {
      fontSize: fontSize.xs + 1,
      fontFamily: fonts.body,
      fontWeight: '600',
      color: colors.primaryDark,
      textAlign: 'center',
    },
  });
