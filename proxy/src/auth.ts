import type { Env, VerifiedUser } from './types';

interface JwkKey extends JsonWebKey {
  kid?: string;
  alg?: string;
  use?: string;
}

interface JwksPayload {
  keys: JwkKey[];
}

interface JwtHeader {
  alg?: string;
  kid?: string;
}

interface JwtPayload {
  sub?: string;
  exp?: number;
  nbf?: number;
  iss?: string;
}

function base64UrlToBytes(input: string): Uint8Array {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function decodeJsonSegment<T>(segment: string): T | null {
  try {
    const bytes = base64UrlToBytes(segment);
    return JSON.parse(new TextDecoder().decode(bytes)) as T;
  } catch {
    return null;
  }
}

async function fetchJwks(jwksUrl: string): Promise<JwksPayload> {
  const cache = caches.default;
  const cacheKey = new Request(jwksUrl, { method: 'GET' });
  const cached = await cache.match(cacheKey);
  if (cached) {
    return (await cached.json()) as JwksPayload;
  }

  const res = await fetch(jwksUrl, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error('Failed to fetch JWKS');
  }

  const body = await res.text();
  const toCache = new Response(body, {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'public, max-age=3600',
    },
  });
  await cache.put(cacheKey, toCache);
  return JSON.parse(body) as JwksPayload;
}

export async function verifyClerkJwt(
  authHeader: string | null,
  env: Env,
): Promise<VerifiedUser | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 3) {
    return null;
  }

  const [headerB64, payloadB64, signatureB64] = parts;
  const header = decodeJsonSegment<JwtHeader>(headerB64);
  const payload = decodeJsonSegment<JwtPayload>(payloadB64);

  if (!header || !payload || header.alg !== 'RS256' || !payload.sub || !payload.exp) {
    return null;
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (payload.exp <= nowSec) {
    return null;
  }
  if (typeof payload.nbf === 'number' && payload.nbf > nowSec + 30) {
    return null;
  }
  if (env.CLERK_ISSUER && payload.iss && payload.iss !== env.CLERK_ISSUER) {
    return null;
  }

  const jwks = await fetchJwks(env.CLERK_JWKS_URL);
  const matchingKey = header.kid
    ? jwks.keys.find((k) => k.kid === header.kid)
    : jwks.keys[0];
  if (!matchingKey) {
    return null;
  }

  const cryptoKey = await crypto.subtle.importKey(
    'jwk',
    matchingKey,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify'],
  );

  const signedData = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
  const signature = base64UrlToBytes(signatureB64);
  const valid = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    cryptoKey,
    signature,
    signedData,
  );

  if (!valid) {
    return null;
  }

  return {
    userId: payload.sub,
    exp: payload.exp,
  };
}
