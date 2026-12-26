import { verifyClerkJwt } from './auth';
import {
  checkAndIncrementQuota,
  getEntitlement,
  startOrGetTrial,
  type EntitlementTier,
} from './entitlements';
import { renderHomePage, renderPrivacyPage, renderTermsPage } from './pages';
import type { Env } from './types';

const OPENROUTER_CHAT_URL = 'https://openrouter.ai/api/v1/chat/completions';
const SERPER_SEARCH_URL = 'https://google.serper.dev/search';
const GITHUB_LATEST_RELEASE_URL = 'https://api.github.com/repos/nbazaes/asistente-cocina/releases/latest';
const GITHUB_RELEASES_FALLBACK_URL = 'https://github.com/nbazaes/asistente-cocina/releases/latest';
const LATEST_APK_CACHE_KEY = 'latest_apk_release_url';
const LATEST_APK_CACHE_TTL_SECONDS = 600;

const MAX_BODY_BYTES = 2 * 1024 * 1024; // 2 MB max payload
const MAX_MESSAGES = 24;
const MAX_IMAGES_PER_REQUEST = 1;
const MAX_SEARCH_QUERY_LEN = 160;

const ALLOWED_TOOL_NAMES = new Set([
  'search_recipes',
  'import_recipe',
  'import_recipe_from_image',
]);

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
};

function jsonResponse(body: Record<string, unknown>, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      'Content-Type': 'application/json',
    },
  });
}

async function readBoundedJson<T>(request: Request): Promise<T | null> {
  const contentLength = Number(request.headers.get('content-length') ?? '0');
  if (contentLength > MAX_BODY_BYTES) {
    return null;
  }

  const buffer = await request.arrayBuffer();
  if (buffer.byteLength > MAX_BODY_BYTES) {
    return null;
  }

  try {
    return JSON.parse(new TextDecoder().decode(buffer)) as T;
  } catch {
    return null;
  }
}

interface IncomingTool {
  type?: string;
  function?: { name?: string; description?: string; parameters?: unknown };
}

interface IncomingChatBody {
  messages?: Array<{ role?: string; content?: unknown; tool_calls?: unknown; tool_call_id?: string }>;
  temperature?: number;
  max_tokens?: number;
  tools?: IncomingTool[];
  tool_choice?: string;
}

function countImages(messages: NonNullable<IncomingChatBody['messages']>): number {
  let images = 0;
  for (const msg of messages) {
    if (Array.isArray(msg.content)) {
      for (const part of msg.content) {
        if (typeof part === 'object' && part !== null && (part as { type?: string }).type === 'image_url') {
          images += 1;
        }
      }
    }
  }
  return images;
}

async function handleChatCompletions(
  request: Request,
  env: Env,
  userId: string,
  tier: Exclude<EntitlementTier, 'none'>,
): Promise<Response> {
  const quota = await checkAndIncrementQuota(userId, 'ai', tier, env);
  if (!quota.allowed) {
    return jsonResponse(
      {
        code: quota.reason,
        error:
          quota.reason === 'rate_limited'
            ? 'Estás enviando mensajes muy rápido. Espera unos segundos.'
            : 'Has alcanzado el límite diario de mensajes del periodo de prueba.',
      },
      429,
    );
  }

  const body = await readBoundedJson<IncomingChatBody>(request);
  if (!body || !Array.isArray(body.messages) || body.messages.length === 0) {
    return jsonResponse({ error: 'Solicitud inválida o demasiado grande.' }, 400);
  }

  const trimmedMessages = body.messages.slice(-MAX_MESSAGES);
  if (countImages(trimmedMessages) > MAX_IMAGES_PER_REQUEST) {
    return jsonResponse({ error: 'Solo se permite una imagen por consulta.' }, 400);
  }

  const serverMaxTokens = Number(env.MAX_TOKENS) || 1400;
  const requestedTokens = typeof body.max_tokens === 'number' ? body.max_tokens : serverMaxTokens;
  const safeMaxTokens = Math.max(64, Math.min(requestedTokens, serverMaxTokens));

  const safeTools = Array.isArray(body.tools)
    ? body.tools.filter(
        (t) => t?.type === 'function' && t.function?.name && ALLOWED_TOOL_NAMES.has(t.function.name),
      )
    : undefined;

  const upstreamPayload: Record<string, unknown> = {
    model: env.OPENROUTER_MODEL || 'openai/gpt-4o-mini',
    messages: trimmedMessages,
    temperature: typeof body.temperature === 'number' ? Math.max(0, Math.min(1.2, body.temperature)) : 0.7,
    max_tokens: safeMaxTokens,
  };

  if (safeTools && safeTools.length > 0) {
    upstreamPayload.tools = safeTools;
    upstreamPayload.tool_choice = 'auto';
  }

  const upstreamRes = await fetch(OPENROUTER_CHAT_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': env.APP_REFERER || 'https://sonia.bazaes.cl',
      'X-Title': env.APP_TITLE || 'SonIA',
    },
    body: JSON.stringify(upstreamPayload),
  });

  if (!upstreamRes.ok) {
    return jsonResponse(
      { error: 'El servicio de IA no pudo responder en este momento.' },
      upstreamRes.status === 429 ? 429 : 502,
    );
  }

  return new Response(upstreamRes.body, {
    status: upstreamRes.status,
    headers: {
      ...CORS_HEADERS,
      'Content-Type': 'application/json',
    },
  });
}

async function handleSearch(
  request: Request,
  env: Env,
  userId: string,
  tier: Exclude<EntitlementTier, 'none'>,
): Promise<Response> {
  const quota = await checkAndIncrementQuota(userId, 'search', tier, env);
  if (!quota.allowed) {
    return jsonResponse(
      {
        code: quota.reason,
        error:
          quota.reason === 'rate_limited'
            ? 'Demasiadas búsquedas seguidas. Espera unos segundos.'
            : 'Has alcanzado el límite semanal de búsquedas del periodo de prueba.',
      },
      429,
    );
  }

  const body = await readBoundedJson<{ query?: string; num?: number }>(request);
  const query = typeof body?.query === 'string' ? body.query.trim() : '';
  if (!query || query.length > MAX_SEARCH_QUERY_LEN) {
    return jsonResponse({ error: 'Consulta de búsqueda inválida.' }, 400);
  }

  const siteFilter = 'site:recetas.elperiodico.com OR site:divinacocina.es';
  const num = Math.max(1, Math.min(Number(body?.num) || 5, 5));

  const serperRes = await fetch(SERPER_SEARCH_URL, {
    method: 'POST',
    headers: {
      'X-API-KEY': env.SERPER_API_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      q: `${query} ${siteFilter}`,
      num,
      gl: 'es',
      hl: 'es',
    }),
  });

  if (!serperRes.ok) {
    return jsonResponse(
      { error: 'No se pudo completar la búsqueda web.' },
      serperRes.status === 429 ? 429 : 502,
    );
  }

  const data = (await serperRes.json()) as {
    organic?: Array<{ title?: string; link?: string; snippet?: string }>;
  };

  const results = (data.organic ?? [])
    .filter((item) => item.title && item.link)
    .map((item) => ({
      title: String(item.title),
      url: String(item.link),
      snippet: String(item.snippet ?? ''),
    }));

  return jsonResponse({ results }, 200);
}

async function handleLatestApkDownload(env: Env): Promise<Response> {
  try {
    const cachedUrl = await env.QUOTA_KV.get(LATEST_APK_CACHE_KEY);
    if (cachedUrl && cachedUrl.startsWith('https://')) {
      return Response.redirect(cachedUrl, 302);
    }
  } catch {
    // Fall through to live GitHub lookup
  }

  try {
    const res = await fetch(GITHUB_LATEST_RELEASE_URL, {
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'SonIA-Proxy',
      },
    });
    if (res.ok) {
      const release = (await res.json()) as {
        assets?: Array<{ name?: string; browser_download_url?: string }>;
      };
      const apk = release.assets?.find(
        (asset) =>
          typeof asset.name === 'string' &&
          asset.name.endsWith('.apk') &&
          typeof asset.browser_download_url === 'string' &&
          asset.browser_download_url.startsWith('https://'),
      );
      if (apk?.browser_download_url) {
        try {
          await env.QUOTA_KV.put(LATEST_APK_CACHE_KEY, apk.browser_download_url, {
            expirationTtl: LATEST_APK_CACHE_TTL_SECONDS,
          });
        } catch {
          // Non-fatal cache write failure
        }
        return Response.redirect(apk.browser_download_url, 302);
      }
    }
  } catch {
    // Fall through to GitHub releases page
  }

  return Response.redirect(GITHUB_RELEASES_FALLBACK_URL, 302);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    if (request.method === 'GET') {
      if (url.pathname === '/descargar' || url.pathname === '/download') {
        return handleLatestApkDownload(env);
      }
      if (url.pathname === '/' || url.pathname === '') {
        return renderHomePage();
      }
      if (url.pathname === '/privacidad' || url.pathname === '/privacy') {
        return renderPrivacyPage();
      }
      if (url.pathname === '/terminos' || url.pathname === '/terms') {
        return renderTermsPage();
      }
      if (url.pathname === '/health') {
        return jsonResponse({ ok: true, service: 'sonia-proxy' }, 200);
      }
    }

    if (request.method === 'GET' && url.pathname === '/v1/entitlement') {
      const user = await verifyClerkJwt(request.headers.get('Authorization'), env);
      if (!user) {
        return jsonResponse({ error: 'No autorizado.' }, 401);
      }
      const record = await getEntitlement(user.userId, env);
      return jsonResponse(record as unknown as Record<string, unknown>, 200);
    }

    if (request.method !== 'POST') {
      return jsonResponse({ error: 'Método no permitido.' }, 405);
    }

    const user = await verifyClerkJwt(request.headers.get('Authorization'), env);
    if (!user) {
      return jsonResponse({ error: 'No autorizado.' }, 401);
    }

    if (url.pathname === '/v1/trial/start') {
      const record = await startOrGetTrial(user.userId, env);
      return jsonResponse(record as unknown as Record<string, unknown>, 200);
    }

    const entitlement = await getEntitlement(user.userId, env);
    if (entitlement.tier === 'none') {
      return jsonResponse(
        { code: 'trial_expired', error: 'Tu prueba gratuita ha finalizado o no está activa.' },
        402,
      );
    }

    if (url.pathname === '/v1/chat/completions') {
      return handleChatCompletions(request, env, user.userId, entitlement.tier);
    }

    if (url.pathname === '/v1/search') {
      return handleSearch(request, env, user.userId, entitlement.tier);
    }

    return jsonResponse({ error: 'Ruta no encontrada.' }, 404);
  },
};
