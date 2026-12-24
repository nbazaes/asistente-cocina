---
version: 1
slug: "app-tabs-index-tsx"
primary_target: "app/(tabs)/index.tsx"
related_targets: ["app/(tabs)/recipes.tsx","app/(tabs)/settings.tsx","app/recipe/[id].tsx","app/onboarding.tsx"]
---

# Surface Brief: Asistente de Cocina (App Shell & Core Surfaces)

- **Scope**: Redesign of the core mobile application (`app/(tabs)/_layout.tsx`, `app/(tabs)/index.tsx`, `app/(tabs)/recipes.tsx`, `app/(tabs)/settings.tsx`, `app/recipe/[id].tsx`, `app/onboarding.tsx`, `src/components/recipe/RecipeCard.tsx`, `src/components/chat/ChatbotView.tsx`, `src/components/billing/UpgradeModal.tsx`, `src/components/auth/AuthModal.tsx`).
- **Visitor Mode**: Operate (everyday home cook operating the phone in the kitchen, often with busy/wet hands, offline-first).
- **Platform**: Adaptive (iOS HIG & Android Material 3 guarantees via Expo SDK 58 / React Native 0.88).
- **Build Path**: Code-first (`.impeccable/config.json`).

## Direction contract

- **THESIS**: *Fichas de Recetario* — a crisp, tactile kitchen recipe box with indexed sage-green tabs on warm cream card stock, structured ingredient rhythms, and live pantry-readiness bars; refuses generic editorial serif-on-cream ornament (`✦`, `◆`), muddy low-contrast sage, and flat un-animated lists.
- **OWN-WORLD**: High-contrast botanical sage (`#4A6B4E` / `#2E4A32`) paired with warm cream index stock (`#F6F2E9` ground, `#FFFDF8` cards, `#E5EEE4` active sage wash, `#1E2620` ink), 1px ruled card dividers, native sans typography with `tabular-nums`, 48dp+ touch targets, and one unified `Ionicons` icon grammar.
- **STORY**: The home cook opens the app, immediately sees what they can cook now and their quick actions (New, Recipes, Chef IA), navigates via crisp animated index tabs, scales servings with live feedback, and checks off ingredients and steps with an animated cooking progress bar.
- **FIRST VIEWPORT**: Clean adaptive header with greeting and kitchen summary pill, 3 tactile quick-action tiles with spring press feedback, indexed category/pantry shelf with horizontal recipe cards carrying crisp difficulty & time metadata, and an animated bottom tab bar.
- **FORM**: *Fichas de Recetario* (Candidate 1, Impeccable's Pick), seed key `c6b7af38`.
- **FINISH**: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
