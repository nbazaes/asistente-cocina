# SonIA: asistente IA de cocina

![Expo SDK 58](https://img.shields.io/badge/Expo_SDK-58-000020?logo=expo&logoColor=white)
![React Native 0.88](https://img.shields.io/badge/React_Native-0.88-61DAFB?logo=react&logoColor=black)
![TypeScript 6.0](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare_Workers-Proxy-F38020?logo=cloudflare&logoColor=white)
![Astro 7](https://img.shields.io/badge/Astro-7-BC52EE?logo=astro&logoColor=white)
![License: MIT](https://img.shields.io/badge/Licencia-MIT-green)

Aplicación móvil **offline-first** de asistencia culinaria con inteligencia artificial multimodal, construida con Expo, React Native y TypeScript. Gestiona tu despensa, escala recetas dinámicamente, importa recetas desde URLs o fotografías y sincroniza tu recetario en la nube.

> [!TIP]
> ¿Quieres probarla en Android? Puedes descargar el APK precompilado desde la sección de [Releases](https://github.com/nbazaes/asistente-cocina/releases) o visitar el sitio oficial en [sonia.bazaes.cl](https://sonia.bazaes.cl).

## Propuesta de valor

**Del "qué cocino hoy" al plato servido, en un solo lugar:**

- **Despensa inteligente** — registra los ingredientes que tienes en casa y descubre al instante qué recetas puedes preparar, ordenadas por porcentaje de coincidencia (`match %`) junto con los ingredientes faltantes.
- **Asistente culinario con IA multimodal y herramientas (Tool Calling)** — SonIA entiende el contexto de la receta abierta, persiste el historial de conversaciones en SQLite y puede ejecutar herramientas para buscar recetas verificadas en la web (vía Serper API), importar enlaces o extraer recetas estructuradas desde una fotografía (libros, notas manuscritas o capturas).
- **Importación desde URL e imagen** — pega el enlace de cualquier receta con datos estructurados (`JSON-LD / schema.org Recipe`) o adjunta una foto; la app extrae título, ingredientes, pasos, tiempos y porciones listos para guardar.
- **Escalado inteligente por comensales** — recalcula cantidades automáticamente según las porciones deseadas, respetando ingredientes y unidades no escalables (como `"1 pizca de sal"` o `"al gusto"`).
- **Offline-first con sincronización y compartición 1 a 1** — funciona completamente sin conexión como invitado sobre SQLite. Al iniciar sesión con Clerk, migra tus recetas locales y las sincroniza con Supabase mediante una cola de sincronización. También permite compartir e importar recetas directamente mediante códigos (`COCINA-XXXX`).

## Características principales

- Gestión completa de recetas con ingredientes agrupados, pasos con temporizador, dificultad, tipo y etiquetas.
- Búsqueda y filtrado por nombre, categoría o coincidencia con la despensa virtual.
- Chatbot de cocina (SonIA) con saludo animado en chats nuevos, historial persistido, contexto de receta activa y reintentos automáticos con *backoff* ante límites de tasa (`429`).
- Extracción de recetas desde imágenes mediante visión con IA y desde sitios web mediante `JSON-LD / schema.org`, con validación y endurecimiento de URLs.
- **Onboarding, prueba de 7 días y modo BYOK** — pantalla de bienvenida con opción de activar una prueba gratuita de 7 días preconfigurada (hasta 25 mensajes diarios con SonIA y 10 búsquedas web semanales), Plan Pro sin esos límites de cuota, o modo **BYOK** (*Bring Your Own Key*).
- Soporte para **8 proveedores de IA** con detección automática de proveedor a partir del prefijo de la API key y almacenamiento cifrado en `expo-secure-store`.
- Autenticación con **Clerk** (OAuth/SSO con pantalla de `sso-callback` y soporte de `redirectUri` separado para Expo Go vs. APK), sincronización bidireccional con **Supabase**, edición de cuenta y compartición directa 1 a 1.
- Interfaz editorial (*Fichas de Recetario*) con modo claro/oscuro automático, animaciones, iconografía vectorial (`@expo/vector-icons`), ajustes reorganizados en secciones, sistema global de alertas personalizadas y `ErrorBoundary`.
- **Proxy gestionado en Cloudflare Workers** (`proxy/`) para OpenRouter y Serper, con validación de JWT de Clerk (RS256), *entitlements* en **Cloudflare D1** y cuotas/rate limiting en **Cloudflare KV**.
- **Sitio web independiente en Astro** (`web/`) con landing page, demo interactiva de recetas, descarga de APK y páginas legales (política de privacidad y términos y condiciones).
- Pipeline de **CI/CD** con GitHub Actions (`tsc --noEmit` en cada push/PR y compilación automática de APK con EAS Build + Release en GitHub al publicar tags `v*`).

## Decisiones de arquitectura

- **Offline-first + Repository Pattern:** toda la persistencia pasa por interfaces (`IRecipeRepository`, `IPantryRepository`) inyectadas vía contexto (`RepositoryProvider`), desacoplando la UI de la implementación en `expo-sqlite` + `drizzle-orm` y facilitando pruebas o cambios de backend.
- **Cola de sincronización local (`sync_queue`):** las operaciones `INSERT`, `UPDATE` y `DELETE` se registran localmente y se sincronizan con Supabase cuando el usuario inicia sesión y tiene conexión, incluyendo migración automática de recetas creadas en modo invitado.
- **Cliente universal multi-proveedor:** un único servicio (`AIChatbotService`) envuelve el SDK oficial de `openai` cambiando `baseURL` y modelo según el proveedor seleccionado, evitando mantener 8 SDKs distintos.
- **Proxy gestionado sin secretos en el cliente:** en modo prueba/Pro las peticiones a OpenRouter y Serper pasan por un Cloudflare Worker (`sonia.bazaes.cl`), que verifica el JWT de Clerk, comprueba el estado de la suscripción en Cloudflare D1 y aplica cuotas en Cloudflare KV.
- **Tool Calling desacoplado:** el asistente orquesta tres herramientas (`search_recipes`, `import_recipe`, `import_recipe_from_image`) con normalización y validación de datos antes de persistir en base de datos.

## Proveedores de IA soportados

OpenAI · OpenRouter · DeepSeek · Groq · Mistral · Google Gemini · Together AI · xAI (Grok)

## Stack tecnológico

| Capa | Tecnología |
| --- | --- |
| Framework móvil | **Expo SDK 58** + **Expo Router** (file-based routing) |
| UI & Runtime | **React Native 0.88** + **React 19** (con React Compiler) + **TypeScript 6.0** (`strict`) |
| Base de datos local | **expo-sqlite** + **Drizzle ORM** |
| Estado global | **Zustand v5** (con persistencia segura en `expo-secure-store`) |
| IA y búsqueda web | **OpenAI SDK** (cliente universal) + **Serper API** |
| Autenticación y nube | **Clerk** (`@clerk/expo`) + **Supabase** (`@supabase/supabase-js`) |
| Proxy gestionado | **Cloudflare Workers** + **Cloudflare D1** + **Cloudflare KV** (`proxy/`) |
| Sitio web | **Astro 7** (`web/`) |
| Build & CI/CD | **EAS Build** + **GitHub Actions** + **pnpm 11** |

## Requisitos

- **Node.js 22** o superior (recomendado, alineado con CI)
- **pnpm 11**
- **Expo CLI** (`npx expo`)

## Instalación y ejecución

```bash
# 1. Clonar el repositorio
git clone https://github.com/nbazaes/asistente-cocina.git
cd asistente-cocina

# 2. Instalar dependencias
pnpm install

# 3. Iniciar servidor de desarrollo
pnpm start
```

Comandos por plataforma:

```bash
pnpm run android   # Ejecutar en Android
pnpm run ios       # Ejecutar en iOS
pnpm run web       # Ejecutar en navegador
```

Verificación de tipos:

```bash
pnpm exec tsc --noEmit
```

### Subproyectos (`proxy/` y `web/`)

```bash
# Proxy gestionado (Cloudflare Worker)
pnpm --dir proxy install
pnpm --dir proxy dev          # Desarrollo local con Wrangler
pnpm --dir proxy typecheck
pnpm --dir proxy deploy

# Sitio web (Astro)
pnpm --dir web install
pnpm --dir web dev            # Servidor local de Astro
pnpm --dir web build
pnpm --dir web typecheck
```

Consulta [proxy/README.md](proxy/README.md) para los detalles de despliegue y configuración de secretos en Cloudflare.

### Variables de entorno (opcional)

La aplicación funciona de forma local y offline sin configurar variables de entorno. Para habilitar autenticación en la nube, sincronización con Supabase y el proxy gestionado en desarrollo local, crea un archivo `.env` en la raíz:

```env
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
EXPO_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=tu-anon-key
EXPO_PUBLIC_MANAGED_AI_PROXY_URL=https://sonia.bazaes.cl/v1
EXPO_PUBLIC_MANAGED_SEARCH_PROXY_URL=https://sonia.bazaes.cl/v1/search
```

> Las API keys de los proveedores de IA y de Serper (en modo BYOK) se configuran directamente desde la pantalla de **Ajustes** dentro de la app y se almacenan de forma cifrada en el dispositivo mediante `expo-secure-store`.

## Estructura del proyecto

```text
app/                         # Rutas de Expo Router (pantallas)
  (tabs)/                    # Tabs principales: inicio, recetas, ajustes
  recipe/                    # Detalle de receta ([id]) y creación (add)
  legal/                     # Política de privacidad y términos y condiciones
  chatbot.tsx                # Pantalla del asistente con IA (SonIA)
  onboarding.tsx             # Bienvenida, prueba de 7 días y selección de modo
  sso-callback.tsx           # Callback de autenticación OAuth/SSO con Clerk
src/
  components/                # Componentes UI (auth, billing, chat, common, motion, recipe, settings)
  config/                    # Configuración de plan gestionado / prueba (managedTier.ts y alias freeTier.ts)
  constants/                 # Contenido legal compartido (legalContent.ts)
  data/
    database/                # Conexión SQLite, esquema Drizzle, migraciones y seed
    models/                  # Tipos y modelos de dominio
    repositories/            # Interfaces, implementaciones locales y provider
    storage/                 # Adaptador de almacenamiento seguro (expo-secure-store)
  services/
    auth/                    # Caché de tokens para Clerk
    billing/                 # Gestión de prueba y entitlements (SubscriptionService.ts)
    cloud/                   # Cliente de Supabase
    sync/                    # Sincronización en la nube y compartición 1 a 1
    AIChatbotService.ts      # Cliente IA universal + Tool Calling
    AIProviderConfig.ts      # Registro de los 8 proveedores y auto-detección
    MatchingService.ts       # Cálculo de coincidencia con la despensa
    RecipeImportService.ts   # Extracción JSON-LD / schema.org desde URL
    ScalingService.ts        # Escalado inteligente de ingredientes por porciones
    WebSearchService.ts      # Búsqueda web de recetas (Serper API)
  stores/                    # Stores de Zustand (recetas, ajustes, alertas)
  theme/                     # Paleta claro/oscuro (colors.ts), ThemeProvider y tipografía/espaciado
  utils/                     # Utilidades (validación y manejo de URLs)
proxy/                       # Cloudflare Worker (OpenRouter, Serper, D1, KV)
web/                         # Sitio web estático en Astro (sonia.bazaes.cl)
.github/workflows/           # CI (typecheck) y CD (EAS Build APK + Release)
assets/                      # Iconos, avatar, logo SVG e imágenes de la aplicación
```

## Documentación adicional

- [PRODUCT.md](PRODUCT.md) — Visión de producto y alcance.
- [DESIGN.md](DESIGN.md) — Sistema visual y lineamientos de diseño (*Fichas de Recetario*).
- [proxy/README.md](proxy/README.md) — Configuración y despliegue del proxy gestionado en Cloudflare.

## Licencia

Este proyecto está bajo la licencia [MIT](LICENSE).
