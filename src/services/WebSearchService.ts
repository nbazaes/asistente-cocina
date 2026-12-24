import {
  MANAGED_SEARCH_PROXY_URL,
  MANAGED_SEARCH_WEEKLY_LIMIT,
  MANAGED_SEARCH_NOT_CONFIGURED_MESSAGE,
} from '../config/managedTier';
import {
  TrialExpiredError,
  checkManagedAccess,
  getManagedAuthToken,
} from './billing/SubscriptionService';

export interface WebSearchResult {
  title: string;
  url: string;
  snippet: string;
}

export interface WebSearchService {
  search(query: string): Promise<WebSearchResult[]>;
}

export type SearchMode = 'managed' | 'byok';

let serperApiKey: string = '';
let searchMode: SearchMode = 'managed';

export function setSerperApiKey(key: string): void {
  serperApiKey = key;
}

export function configureSearchMode(mode: SearchMode): void {
  searchMode = mode;
}

export function getSearchMode(): SearchMode {
  return searchMode;
}

export class FreeSearchLimitError extends Error {
  constructor() {
    super(
      `Has alcanzado el límite semanal de ${MANAGED_SEARCH_WEEKLY_LIMIT} búsquedas incluidas. ` +
        'Vuelve la próxima semana o configura tu propia clave en Ajustes.',
    );
    this.name = 'FreeSearchLimitError';
  }
}

export interface FreeSearchQuota {
  canUse(): boolean;
  record(): void;
}

let freeSearchQuota: FreeSearchQuota | null = null;

export function setFreeSearchQuota(quota: FreeSearchQuota | null): void {
  freeSearchQuota = quota;
}

const SEARCH_TIMEOUT_MS = 15_000;

function mapSearchHttpError(status: number, isManaged: boolean): Error {
  if (status === 402) {
    return new TrialExpiredError();
  }
  if (status === 401 || status === 403) {
    return new Error(
      isManaged
        ? 'Tu sesión o prueba no está activa para usar la búsqueda gestionada.'
        : 'Tu API key de Serper no es válida. Revísala en Ajustes.',
    );
  }
  if (status === 429) {
    return new Error('Has alcanzado el límite temporal de búsquedas. Inténtalo más tarde.');
  }
  if (status >= 500) {
    return new Error('El servicio de búsqueda tiene un problema temporal. Inténtalo de nuevo.');
  }
  return new Error(`No se pudo completar la búsqueda (código ${status}).`);
}

class SerperWebSearchService implements WebSearchService {
  async search(query: string): Promise<WebSearchResult[]> {
    if (!serperApiKey) {
      throw new Error('Serper API key no configurada. Ve a Ajustes para configurarla.');
    }

    const siteFilters = [
      'site:recetas.elperiodico.com',
      'site:divinacocina.es',
    ];
    const searchQuery = `${query} ${siteFilters.join(' OR ')}`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), SEARCH_TIMEOUT_MS);
    let response: Response;
    try {
      response = await fetch('https://google.serper.dev/search', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'X-API-KEY': serperApiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          q: searchQuery,
          num: 5,
          gl: 'es',
          hl: 'es',
        }),
      });
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        throw new Error('La búsqueda tardó demasiado en responder.');
      }
      throw new Error('Sin conexión para buscar recetas en la web.');
    } finally {
      clearTimeout(timeout);
    }

    if (!response.ok) {
      throw mapSearchHttpError(response.status, false);
    }

    const data = (await response.json()) as {
      organic?: { title: string; link: string; snippet: string }[];
    };

    return (data.organic ?? []).map((r) => ({
      title: r.title,
      url: r.link,
      snippet: r.snippet,
    }));
  }
}

class ManagedProxyWebSearchService implements WebSearchService {
  async search(query: string): Promise<WebSearchResult[]> {
    if (!checkManagedAccess()) {
      throw new TrialExpiredError();
    }

    if (!MANAGED_SEARCH_PROXY_URL) {
      throw new Error(MANAGED_SEARCH_NOT_CONFIGURED_MESSAGE);
    }

    const token = await getManagedAuthToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), SEARCH_TIMEOUT_MS);
    let response: Response;
    try {
      response = await fetch(MANAGED_SEARCH_PROXY_URL, {
        method: 'POST',
        signal: controller.signal,
        headers,
        body: JSON.stringify({
          query,
          num: 5,
          gl: 'es',
          hl: 'es',
        }),
      });
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        throw new Error('La búsqueda tardó demasiado en responder.');
      }
      throw new Error('Sin conexión para buscar recetas en la web.');
    } finally {
      clearTimeout(timeout);
    }

    if (!response.ok) {
      throw mapSearchHttpError(response.status, true);
    }

    const data = (await response.json()) as {
      results?: { title: string; url: string; snippet: string }[];
      organic?: { title: string; link: string; snippet: string }[];
    };

    return (data.results ?? data.organic ?? []).map((r) => ({
      title: r.title,
      url: 'url' in r ? r.url : (r as { link: string }).link,
      snippet: r.snippet,
    }));
  }
}

const serperService = new SerperWebSearchService();
const managedService = new ManagedProxyWebSearchService();

export const webSearchService: WebSearchService = {
  async search(query: string): Promise<WebSearchResult[]> {
    if (searchMode === 'byok') {
      return serperService.search(query);
    }

    if (!checkManagedAccess()) {
      throw new TrialExpiredError();
    }

    if (freeSearchQuota && !freeSearchQuota.canUse()) {
      throw new FreeSearchLimitError();
    }

    const results = await managedService.search(query);
    freeSearchQuota?.record();
    return results;
  },
};