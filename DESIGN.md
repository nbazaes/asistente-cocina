# Design System — SonIA

## Identidad y Visual World: Fichas de Recetario

**SonIA** es la identidad principal de la app (logo limpio sin metadatos en `assets/sonia-logo.svg`, íconos nativos en `assets/icon.png` / `assets/android-icon-*.png`, avatar en `assets/sonia-avatar.png` y componente `<SoniaAvatar />`). Interfaz diseñada para el cocinero cotidiano en casa (modo **Operate**, plataforma **Adaptive** iOS/Android vía Expo SDK 58 / React Native 0.88). Traduce un recetario físico de fichas indexadas en **crema cálido y verde salvia botánico** a controles nativos legibles con manos ocupadas.

---

## Paleta de Color (`src/theme/colors.ts` + `ThemeProvider.tsx`)

Soporta selección de **Sistema**, **Claro** y **Oscuro** desde **Ajustes → Apariencia** (`themePreference` persistido en `expo-secure-store`, `userInterfaceStyle: "automatic"` en `app.config.js`).

| Rol | Token | Claro | Oscuro | Uso |
| --- | --- | --- | --- | --- |
| Fondo base | `colors.background` | `#F6F2E9` | `#131814` | Fondo crema cálido / pizarra-salvia profundo |
| Superficie principal | `colors.surface` | `#FFFDF8` | `#1C231E` | Fichas de receta, modales, barra de pestañas |
| Superficie tonal | `colors.surfaceAlt` | `#EFE9DC` | `#252E27` | Chips secundarios, barras de progreso vacías |
| Lavado salvia | `colors.surfaceMint` | `#E5EEE4` | `#213024` | Píldora activa de pestaña, iconos de sección, badges |
| Borde salvia activo | `colors.surfaceSageStrong` | `#D4E4D2` | `#334A38` | Borde de estados seleccionados |
| Acento primario | `colors.primary` | `#4A6B4E` | `#6E9A74` | CTA principales, barra de progreso, ficha de platos |
| Salvia alto contraste | `colors.primaryDark` | `#2E4A32` | `#B8D4BB` | Iconos activos, títulos de estado |
| Acento secundario | `colors.secondary` | `#8C6D46` | `#C9A97E` | Categoría postres, acento cálido complementario |
| Tinta principal | `colors.text` | `#1E2620` | `#F2EEE5` | Títulos y cuerpo principal (>11:1 de contraste) |
| Tinta secundaria | `colors.textSecondary` | `#525E55` | `#B3BEB5` | Subtítulos, metadatos, etiquetas |
| Borde de ficha | `colors.border` | `#DCD4C2` | `#323D34` | Regla limpia de 1px alrededor de fichas |
| Error / Éxito / Aviso | `error` / `success` / `warning` | `#B84A39` / `#3B6E47` / `#9E6B24` | `#E07B6B` / `#7FC28B` / `#E0B46A` | Estados semánticos con fondos tintados |

---

## Tipografía

- **Títulos principales (H1 / `fonts.display`)**: serif (`Baskerville` en iOS, `serif` en Android) para dar carácter cálido de recetario a encabezados principales.
- **Cuerpo y controles (`fonts.heading` / `fonts.body`)**: familia nativa sans-serif (`System` / `Roboto`) para máxima legibilidad rápida en cocina.
- **Cifras tabulares (`tabularNums`)**: aplicadas a tiempos de cocción, porciones, contadores de recetas, porcentajes de despensa y progreso paso a paso (`fontVariant: ['tabular-nums']`).
- **Escala**: `xs: 12`, `sm: 14`, `md: 16`, `lg: 18`, `xl: 22`, `xxl: 28`, `hero: 34`.

---

## Sistema Unificado de Iconos (`src/components/common/AppIcon.tsx`)

- **Familia única**: `Ionicons` (`@expo/vector-icons`) en toda la app.
- **Semántica de peso**: variantes `-outline` en reposo y rellenas en estado activo/seleccionado.
- **Prohibición de glifos Unicode**: cero `✦`, `◆`, `•`, `→`, `←`, `✓`, `⚠️` o emojis usados como iconos de interfaz.
- **Tamaños estándar**: `xs: 14`, `sm: 16`, `md: 20`, `lg: 24`, `xl: 30`.

---

## Sistema de Animaciones (`src/components/motion/index.tsx`)

Todas las primitivas usan `Animated` nativo (`useNativeDriver: true` donde aplica) y respetan automáticamente la preferencia del sistema `AccessibilityInfo.isReduceMotionEnabled()` mediante `useReducedMotion()`:

1. **`PressableScale`**: respuesta táctil *spring* amortiguada (`scale: 0.97`, `speed: 28`, `bounciness: 3`) en fichas de receta, botones de acción rápida, tarjetas de elección del onboarding y FAB de Chef IA.
2. **`FadeSlideIn`**: entrada suave *ease-out* (`translateY: 12 → 0`, `opacity: 0 → 1`) con escalonamiento controlado en Dashboard, Detalle de receta y pasos del Onboarding.
3. **`AnimatedProgressBar`**: barra de progreso animada para el porcentaje de coincidencia con la despensa (`recipes.tsx`, `RecipeCard.tsx`) y el progreso vivo en cocina (`app/recipe/[id].tsx`).
4. **Indicador de pestaña (`app/(tabs)/_layout.tsx`)**: transición *spring* de escala en la píldora verde salvia al cambiar de pestaña.
5. **Avatar animado y Splash (`AnimatedSoniaAvatar.tsx` + `AnimatedSplashOverlay.tsx`)**: geometría vectorial oficial (`react-native-svg`) en 3 capas `Animated.View` con `useNativeDriver: true` (flotación de cabeza, balanceo del moño y parpadeo de ojos). Se usa en el relevo desde `expo-splash-screen` (sin texto, alineado 1:1 con `assets/splash-icon.png` en claro `#F6F2E9` y oscuro `#131814`) y en el hero de `app/onboarding.tsx` vía `<SoniaAvatar animated />`.

