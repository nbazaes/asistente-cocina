# SonIA Managed Proxy (Cloudflare Worker)

Proxy endurecido para el modo preconfigurado (prueba de 7 días y Plan Pro) de **SonIA**. Mantiene `OPENROUTER_API_KEY`, `SERPER_API_KEY` y `SUPABASE_SERVICE_ROLE_KEY` 100% fuera de la app móvil.

## Protecciones incluidas
- **Autenticación JWT de Clerk (RS256 vía Web Crypto + JWKS cacheado)**.
- **Validación de entitlement en servidor** contra `public.user_entitlements` en Supabase (inmune al reloj del dispositivo).
- **Rate limit por minuto + cuota diaria de IA + cuota semanal de búsqueda** por `user_id` en Cloudflare KV (`QUOTA_KV`).
- **Control estricto de costos en OpenRouter**: el servidor fuerza `OPENROUTER_MODEL`, limita `max_tokens`, máximo 24 mensajes, máximo 1 imagen, payload <= 2 MB y *allowlist* de herramientas de SonIA.
- **Control estricto en Serper**: fuerza `site:recetas.elperiodico.com OR site:divinacocina.es` en servidor y limita longitud de query y resultados (`<= 5`).

## Despliegue rápido

```bash
cd proxy
pnpm install

# 1. Crear namespace KV para cuotas y rate limiting (copia el ID a wrangler.jsonc)
npx wrangler kv namespace create QUOTA_KV

# 2. Configurar secrets en Cloudflare (nunca en código ni en .env de Expo)
npx wrangler secret put OPENROUTER_API_KEY
npx wrangler secret put SERPER_API_KEY
npx wrangler secret put CLERK_JWKS_URL
npx wrangler secret put CLERK_ISSUER
npx wrangler secret put SUPABASE_URL
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY

# 3. Desplegar
pnpm run deploy
```

## Conectar con la app Expo

Agrega las URLs desplegadas en `.env` (desarrollo) y `eas.json` (producción):

```env
EXPO_PUBLIC_MANAGED_AI_PROXY_URL=https://sonia-proxy.<tu-subdominio>.workers.dev/v1
EXPO_PUBLIC_MANAGED_SEARCH_PROXY_URL=https://sonia-proxy.<tu-subdominio>.workers.dev/v1/search
```
