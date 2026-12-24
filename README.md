# Asistente de Cocina

![Expo SDK 57](https://img.shields.io/badge/Expo_SDK-57-000020?logo=expo&logoColor=white)
![React Native 0.86](https://img.shields.io/badge/React_Native-0.86-61DAFB?logo=react&logoColor=black)
![TypeScript 6.0](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white)
![License: MIT](https://img.shields.io/badge/Licencia-MIT-green)

Aplicación móvil **offline-first** de asistencia culinaria con inteligencia artificial multimodal, construida con Expo, React Native y TypeScript. Gestiona tu despensa, escala recetas dinámicamente, importa recetas desde URLs o fotografías y sincroniza tu recetario en la nube.

> [!TIP]
> ¿Quieres probarla en Android? Puedes descargar el APK precompilado desde la sección de [Releases](https://github.com/nbazaes/asistente-cocina/releases).

## Propuesta de valor

**Del "qué cocino hoy" al plato servido, en un solo lugar:**

- **Despensa inteligente** — registra los ingredientes que tienes en casa y descubre al instante qué recetas puedes preparar, ordenadas por porcentaje de coincidencia (`match %`) junto con los ingredientes faltantes.
- **Asistente culinario con IA multimodal y herramientas (Tool Calling)** — el chatbot entiende el contexto de la receta abierta, persiste el historial de conversaciones en SQLite y puede ejecutar herramientas para buscar recetas verificadas en la web (vía Serper API), importar enlaces o extraer recetas estructuradas desde una fotografía (libros, notas manuscritas o capturas).
- **Importación desde URL e imagen** — pega el enlace de cualquier receta con datos estructurados (`JSON-LD / schema.org Recipe`) o adjunta una foto; la app extrae título, ingredientes, pasos, tiempos y porciones listos para guardar.
- **Escalado inteligente por comensales** — recalcula cantidades automáticamente según las porciones deseadas, respetando ingredientes y unidades no escalables (como `"1 pizca de sal"` o `"al gusto"`).
- **Offline-first con sincronización y compartición 1 a 1** — funciona completamente sin conexión como invitado sobre SQLite. Al iniciar sesión con Clerk, migra tus recetas locales y las sincroniza con Supabase mediante una cola de sincronización. También permite compartir e importar recetas directamente mediante códigos (`COCINA-XXXX`).

## Características principales

- Gestión completa de recetas con ingredientes agrupados, pasos con temporizador, dificultad, tipo y etiquetas.
- Búsqueda y filtrado por nombre, categoría o coincidencia con la despensa virtual.
- Chatbot de cocina con historial persistido, contexto de receta activa y reintentos automáticos con *backoff* ante límites de tasa (`429`).
- Extracción de recetas desde imágenes mediante visión con IA y desde sitios web mediante `JSON-LD / schema.org`.
- Soporte para **8 proveedores de IA** con detección automática de proveedor a partir del prefijo de la API key y almacenamiento cifrado en `expo-secure-store`.
- Modos **BYOK** (*Bring Your Own Key*) y soporte arquitectónico para modo gratuito por proxy.
- Autenticación con **Clerk**, sincronización bidireccional con **Supabase** y compartición directa 1 a 1.
- Interfaz editorial con iconografía vectorial (`@expo/vector-icons`), sistema global de alertas personalizadas y `ErrorBoundary`.
- Pipeline de **CI/CD** con GitHub Actions (`tsc --noEmit` en cada push/PR y compilación automática de APK con EAS Build + Release en GitHub al publicar tags `v*`).

## Decisiones de arquitectura

- **Offline-first + Repository Pattern:** toda la persistencia pasa por interfaces (`IRecipeRepository`, `IPantryRepository`) inyectadas vía contexto (`RepositoryProvider`), desacoplando la UI de la implementación en `expo-sqlite` + `drizzle-orm` y facilitando pruebas o cambios de backend.
- **Cola de sincronización local (`sync_queue`):** las operaciones `INSERT`, `UPDATE` y `DELETE` se registran localmente y se sincronizan con Supabase cuando el usuario inicia sesión y tiene conexión, incluyendo migración automática de recetas creadas en modo invitado.
- **Cliente universal multi-proveedor:** un único servicio (`AIChatbotService`) envuelve el SDK oficial de `openai` cambiando `baseURL` y modelo según el proveedor seleccionado, evitando mantener 8 SDKs distintos.
- **Tool Calling desacoplado:** el asistente orquesta tres herramientas (`search_recipes`, `import_recipe`, `import_recipe_from_image`) con normalización y validación de datos antes de persistir en base de datos.

## Proveedores de IA soportados

OpenAI · OpenRouter · DeepSeek · Groq · Mistral · Google Gemini · Together AI · xAI (Grok)

## Stack tecnológico

| Capa | Tecnología |
| --- | --- |
| Framework móvil | **Expo SDK 57** + **Expo Router** (file-based routing) |
| UI & Runtime | **React Native 0.86** + **React 19** (con React Compiler) + **TypeScript 6.0** (`strict`) |
| Base de datos local | **expo-sqlite** + **Drizzle ORM** |
| Estado global | **Zustand v5** (con persistencia segura en `expo-secure-store`) |
| IA y búsqueda web | **OpenAI SDK** (cliente universal) + **Serper API** |
| Autenticación y nube | **Clerk** (`@clerk/expo`) + **Supabase** (`@supabase/supabase-js`) |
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

### Variables de entorno (opcional)

La aplicación funciona de forma local y offline sin configurar variables de entorno. Para habilitar autenticación en la nube y sincronización con Supabase en desarrollo local, crea un archivo `.env` en la raíz:

```env
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
EXPO_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=tu-anon-key
```

> Las API keys de los proveedores de IA y de Serper se configuran directamente desde la pantalla de **Ajustes** dentro de la app y se almacenan de forma cifrada en el dispositivo mediante `expo-secure-store`.

## Estructura del proyecto

```text
app/                         # Rutas de Expo Router (pantallas)
  (tabs)/                    # Tabs principales: inicio, recetas, ajustes
  recipe/                    # Detalle de receta ([id]) y creación (add)
  legal/                     # Política de privacidad
  chatbot.tsx                # Pantalla del asistente con IA
src/
  components/                # Componentes UI (auth, chat, common, recipe)
  config/                    # Configuración de límites y modo gratuito
  data/
    database/                # Conexión SQLite, esquema Drizzle, migraciones y seed
    models/                  # Tipos y modelos de dominio
    repositories/            # Interfaces, implementaciones locales y provider
    storage/                 # Adaptador de almacenamiento seguro (expo-secure-store)
  services/
    auth/                    # Caché de tokens para Clerk
    cloud/                   # Cliente de Supabase
    sync/                    # Sincronización en la nube y compartición 1 a 1
    AIChatbotService.ts      # Cliente IA universal + Tool Calling
    AIProviderConfig.ts      # Registro de los 8 proveedores y auto-detección
    MatchingService.ts       # Cálculo de coincidencia con la despensa
    RecipeImportService.ts   # Extracción JSON-LD / schema.org desde URL
    ScalingService.ts        # Escalado inteligente de ingredientes por porciones
    WebSearchService.ts      # Búsqueda web de recetas (Serper API)
  stores/                    # Stores de Zustand (recetas, ajustes, alertas)
  theme/                     # Paleta editorial, tipografía y espaciado
.github/workflows/           # CI (typecheck) y CD (EAS Build APK + Release)
assets/                      # Iconos e imágenes de la aplicación
```

## Licencia

Este proyecto está bajo la licencia [MIT](LICENSE).
