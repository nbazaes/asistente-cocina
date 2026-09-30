import { create } from 'zustand';

export interface AlertButton {
  text: string;
  style?: 'default' | 'cancel' | 'destructive' | 'primary';
  onPress?: () => void;
}

export interface AlertConfig {
  title: string;
  message?: string;
  icon?: string;
  buttons?: AlertButton[];
}

interface AlertState {
  visible: boolean;
  config: AlertConfig | null;
  showAlert: (config: AlertConfig) => void;
  hideAlert: () => void;
}

export const useAlertStore = create<AlertState>((set) => ({
  visible: false,
  config: null,
  showAlert: (config) => set({ visible: true, config }),
  hideAlert: () => set({ visible: false, config: null }),
}));

/**
 * Universal editorial alert function drop-in replacement for React Native's Alert.alert
 */
export function showAlert(
  title: string,
  message?: string,
  buttons?: AlertButton[],
  icon?: string,
) {
  // Auto-detect icon if not specified
  let detectedIcon = icon;
  if (!detectedIcon) {
    const t = (title + ' ' + (message ?? '')).toLowerCase();
    if (t.includes('elimin') || t.includes('borrar') || t.includes('delete') || t.includes('remove')) {
      detectedIcon = 'trash-outline';
    } else if (t.includes('error') || t.includes('fall') || t.includes('inválid') || t.includes('obligatorio') || t.includes('requerid')) {
      detectedIcon = 'alert-circle-outline';
    } else if (t.includes('sincroniz') || t.includes('nube') || t.includes('cloud')) {
      detectedIcon = 'cloud-upload-outline';
    } else if (t.includes('guardad') || t.includes('éxito') || t.includes('listo') || t.includes('actualizad') || t.includes('cread')) {
      detectedIcon = 'sparkles';
    } else if (t.includes('import')) {
      detectedIcon = 'download-outline';
    } else {
      detectedIcon = 'information-circle-outline';
    }
  }

  useAlertStore.getState().showAlert({
    title,
    message,
    icon: detectedIcon,
    buttons: buttons && buttons.length > 0 ? buttons : [{ text: 'Entendido', style: 'primary' }],
  });
}
