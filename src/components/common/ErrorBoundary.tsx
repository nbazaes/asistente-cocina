import React, { Component, type ReactNode } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, fontSize, borderRadius, shadows, spacing } from '../../theme';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  showDetails: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null, showDetails: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, showDetails: false };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Unhandled app error captured by ErrorBoundary:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null, showDetails: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <SafeAreaView style={styles.container}>
          <View style={styles.card}>
            <View style={styles.iconCircle}>
              <Ionicons name="alert-circle-outline" size={32} color={colors.error} />
            </View>

            <Text style={styles.title}>Algo no salió bien</Text>
            <Text style={styles.flourish}>✦ ✦ ✦</Text>
            <Text style={styles.message}>
              Ocurrió un error inesperado al iniciar la vista. Puedes reintentar o reiniciar la aplicación.
            </Text>

            {this.state.error && (
              <View style={styles.errorBox}>
                <TouchableOpacity
                  style={styles.detailsToggle}
                  onPress={() => this.setState((s) => ({ showDetails: !s.showDetails }))}
                  activeOpacity={0.7}
                >
                  <Text style={styles.detailsToggleText}>
                    {this.state.showDetails ? 'Ocultar detalles técnicos ▲' : 'Ver detalles técnicos ▼'}
                  </Text>
                </TouchableOpacity>

                {this.state.showDetails && (
                  <ScrollView style={styles.detailsScroll} nestedScrollEnabled>
                    <Text style={styles.errorText}>
                      {this.state.error.name}: {this.state.error.message}
                    </Text>
                    {this.state.error.stack ? (
                      <Text style={styles.stackText}>{this.state.error.stack}</Text>
                    ) : null}
                  </ScrollView>
                )}
              </View>
            )}

            <TouchableOpacity
              style={styles.retryBtn}
              onPress={this.handleReset}
              activeOpacity={0.85}
            >
              <Ionicons name="refresh-outline" size={18} color={colors.white} style={{ marginRight: 6 }} />
              <Text style={styles.retryBtnText}>Reintentar</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg + 4,
    padding: spacing.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borderSoft,
    ...shadows.lg,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.surfaceRose,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: 'rgba(196, 132, 116, 0.25)',
  },
  title: {
    fontSize: fontSize.xl,
    fontFamily: fonts.heading,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
  },
  flourish: {
    fontSize: 10,
    color: colors.primary,
    letterSpacing: 4,
    marginVertical: spacing.xs,
  },
  message: {
    fontSize: fontSize.sm + 1,
    fontFamily: fonts.body,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: spacing.md,
  },
  errorBox: {
    width: '100%',
    backgroundColor: colors.surfaceAlt,
    borderRadius: borderRadius.md,
    padding: spacing.sm,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderSoft,
  },
  detailsToggle: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  detailsToggleText: {
    fontSize: fontSize.xs,
    fontFamily: fonts.body,
    color: colors.primaryDark,
    fontWeight: '700',
  },
  detailsScroll: {
    maxHeight: 140,
    marginTop: spacing.xs,
  },
  errorText: {
    fontSize: fontSize.xs,
    fontFamily: fonts.body,
    fontWeight: '700',
    color: colors.error,
    marginBottom: 4,
  },
  stackText: {
    fontSize: 10,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    color: colors.textSecondary,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    width: '100%',
    ...shadows.sm,
  },
  retryBtnText: {
    color: colors.white,
    fontSize: fontSize.sm + 1,
    fontFamily: fonts.body,
    fontWeight: '700',
  },
});
