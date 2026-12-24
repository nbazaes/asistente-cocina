import Constants from 'expo-constants';

export const TRIAL_DURATION_DAYS = 7;

const extra = (Constants.expoConfig?.extra ?? {}) as {
  managedAiProxyUrl?: string;
  managedSearchProxyUrl?: string;
};

export const MANAGED_AI_PROXY_URL =
  process.env.EXPO_PUBLIC_MANAGED_AI_PROXY_URL || extra.managedAiProxyUrl || '';

export const MANAGED_AI_PROXY_API_KEY = 'managed-tier';
export const MANAGED_AI_MODEL = 'gpt-4o-mini';

export const MANAGED_SEARCH_PROXY_URL =
  process.env.EXPO_PUBLIC_MANAGED_SEARCH_PROXY_URL || extra.managedSearchProxyUrl || '';

export const TRIAL_DAILY_AI_LIMIT = 25;
export const MANAGED_SEARCH_WEEKLY_LIMIT = 10;

export const TRIAL_QUOTA_FINE_PRINT = `Durante los ${TRIAL_DURATION_DAYS} días de prueba incluye hasta ${TRIAL_DAILY_AI_LIMIT} mensajes diarios con SonIA y ${MANAGED_SEARCH_WEEKLY_LIMIT} búsquedas web semanales. El Plan Pro no tiene estos límites de cuota.`;

export const MANAGED_AI_NOT_CONFIGURED_MESSAGE =
  'El servicio gestionado de IA aún no está disponible en este entorno. Puedes configurar tus propias claves en Ajustes (BYOK).';

export const MANAGED_SEARCH_NOT_CONFIGURED_MESSAGE =
  'La búsqueda web gestionada aún no está disponible en este entorno. Puedes configurar tu clave de Serper en Ajustes.';

export const TRIAL_EXPIRED_MESSAGE =
  'Tu prueba gratuita de 7 días ha finalizado. Activa el Plan Pro para seguir usando todo preconfigurado o cambia al modo BYOK con tus propias claves.';

export const PRO_PLAN_FEATURES = [
  'SonIA lista para usar sin configurar claves',
  'Búsqueda de recetas probadas en la web incluida',
  'Importación de recetas desde URL y fotografías',
  'Sincronización automática en la nube entre dispositivos',
] as const;
