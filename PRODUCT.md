# Product

<!-- impeccable:product-schema 1 -->

## Platform

adaptive

## Users

Cocinero/a cotidiano en casa que usa el teléfono directamente en la cocina (frecuentemente con manos ocupadas o húmedas, iluminación variable y sin depender de conexión a internet) para decidir qué cocinar hoy, seguir pasos y gestionar sus recetas habituales.

## Product Purpose

Resolver del "qué cocino hoy" al plato servido en un solo lugar: gestionar un recetario personal offline-first, cruzarlo con la despensa disponible, escalar ingredientes según comensales y apoyarse en un Chef IA multimodal para dudas, búsqueda de recetas probadas e importación desde enlaces o fotos.

## Positioning

Combina un recetario y despensa 100% offline-first sobre SQLite con un Chef IA multimodal con contexto de la receta abierta, importación estructurada desde URL (`JSON-LD`) o fotografías, y flexibilidad real entre prueba preconfigurada de 7 días (con sincronización Clerk + Supabase) o modo BYOK sin cuenta y sin suscripción.

## Operating Context

- Uso móvil en la cocina (iOS y Android vía Expo SDK 58 / React Native 0.88).
- Flujos diarios: abrir dashboard para elegir plato o acceso rápido, explorar/filtrar recetario por categoría o coincidencia con despensa, seguir receta paso a paso escalando porciones, consultar al Chef IA (con o sin contexto de receta activa), añadir/importar recetas y gestionar cuenta/plan/claves en Ajustes.
- Todo el contenido, copy y respuestas de IA están en español.
- Compartición directa de recetas 1 a 1 mediante códigos (`COCINA-XXXX`).

## Capabilities and Constraints

- **Preservar intactos**: todos los flujos funcionales actuales (`app/onboarding.tsx`, `app/(tabs)/index.tsx`, `app/(tabs)/recipes.tsx`, `app/(tabs)/settings.tsx`, `app/recipe/[id].tsx`, `app/recipe/add.tsx`, `app/chatbot.tsx`, `app/legal/politica-privacidad.tsx`), capa de datos SQLite/Drizzle, sincronización Clerk/Supabase, prueba de 7 días y BYOK.
- **Stack**: Expo SDK 58 + Expo Router + React Native 0.88 + React 19 + TypeScript estricto + Zustand v5 + `@expo/vector-icons`.
- **Requerimiento explícito del usuario**: rehacer la interfaz, añadir animaciones con propósito y usar iconos consistentes en toda la app.
- **Sin carpetas nativas bare (`ios/` / `android/`)**: proyecto CNG gestionado por Expo; las animaciones y componentes deben funcionar de forma fluida y confiable con el stack actual o librerías compatibles con Expo SDK 58.

## Brand Commitments

- **Nombre e identidad principal**: **SonIA** (asistente de cocina con logotipo oficial en `assets/sonia-logo.svg` y avatar en `assets/sonia-avatar.png`).
- **Idioma y tono**: Español cercano, claro y práctico.
- **Paleta principal vinculante**: Mantener la paleta principal de colores **crema** y **sage green** (verde salvia).

## Evidence on Hand

- Recetas reales de ejemplo precargadas en `src/data/database/seed.ts`.
- Flujos reales implementados en `app/` y `src/components/`.
- No fabricar testimonios, métricas de usuarios ni precios comerciales no confirmados.

## Product Principles

1. **Legibilidad en la cocina**: acciones principales alcanzables con una mano, jerarquía clara y cero ruido visual mientras se cocina.
2. **Offline-first sin fricción**: la app responde al instante desde SQLite; la nube y la IA enriquecen sin bloquear.
3. **Consistencia táctil y visual**: iconos de una sola familia coherente y transiciones/animaciones que comuniquen estado y continuidad, nunca adorno gratuito.
4. **Honestidad de configuración**: elegir entre prueba de 7 días preconfigurada o BYOK es transparente y reversible en cualquier momento.

## Roadmap Pre-Play Store

- **Retirar auto-actualizador directo de APK antes de publicar en Google Play**: mientras SonIA se distribuye por fuera de la tienda (beta Android), la app descarga nuevas versiones y abre el instalador del sistema usando `expo-file-system`, `expo-intent-launcher` y el permiso `android.permission.REQUEST_INSTALL_PACKAGES`. Antes del lanzamiento en Google Play Store, eliminar ese permiso y el flujo de descarga/instalación directa de APK (ver checklist detallado en `AGENTS.md`); mantener `expo-updates` para parches rápidos JS.

