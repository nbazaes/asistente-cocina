import {
  FREE_SEARCH_PROXY_URL,
  FREE_SEARCH_WEEKLY_LIMIT,
  FREE_SEARCH_NOT_CONFIGURED_MESSAGE,
} from '../config/freeTier';

export interface WebSearchResult {
  title: string;
  url: string;
  snippet: string;
}

export interface WebSearchService {
  search(query: string): Promise<WebSearchResult[]>;
}

export type SearchMode = 'free' | 'byok';

let serperApiKey: string = '';
let searchMode: SearchMode = 'free';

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
      `Has alcanzado el límite semanal de ${FREE_SEARCH_WEEKLY_LIMIT} búsquedas gratuitas. ` +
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

    const response = await fetch('https://google.serper.dev/search', {
      method: 'POST',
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

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Error en la búsqueda: ${response.status} ${errorText}`);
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

class FreeProxyWebSearchService implements WebSearchService {
  async search(query: string): Promise<WebSearchResult[]> {
    if (!FREE_SEARCH_PROXY_URL) {
      throw new Error(FREE_SEARCH_NOT_CONFIGURED_MESSAGE);
    }

    const response = await fetch(FREE_SEARCH_PROXY_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query,
        num: 5,
        gl: 'es',
        hl: 'es',
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Error en la búsqueda: ${response.status} ${errorText}`);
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
const freeService = new FreeProxyWebSearchService();

export const webSearchService: WebSearchService = {
  async search(query: string): Promise<WebSearchResult[]> {
    if (searchMode === 'byok') {
      return serperService.search(query);
    }

    if (!freeSearchQuota?.canUse()) {
      throw new FreeSearchLimitError();
    }

    const results = await freeService.search(query);
    freeSearchQuota.record();
    return results;
  },
};