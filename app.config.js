import { execSync } from "node:child_process";

function git(command) {
  try {
    return execSync(`git ${command}`, { encoding: "utf-8" }).trim();
  } catch {
    return "";
  }
}

function getVersion() {
  const tag = git("describe --tags --abbrev=0");
  if (tag.startsWith("v")) return tag.slice(1);
  return tag || "1.0.0";
}

function getVersionCode() {
  const count = git("rev-list --count HEAD");
  return parseInt(count, 10) || 1;
}

const EAS_PROJECT_ID = "6ffb4f1c-a91f-42d0-bf8d-0dd01543ea12";

const config = {
  name: "SonIA",
  slug: "asistente-cocina",
  version: getVersion(),
  runtimeVersion: {
    policy: "appVersion",
  },
  updates: {
    url: `https://u.expo.dev/${EAS_PROJECT_ID}`,
    checkAutomatically: "ON_LOAD",
    fallbackToCacheTimeout: 0,
  },
  orientation: "portrait",
  icon: "./assets/icon.png",
  userInterfaceStyle: "automatic",
  ios: {
    supportsTablet: true,
  },
  android: {
    package: "com.nbazaes.asistentecocina",
    versionCode: getVersionCode(),
    // TODO(play-store): Remove REQUEST_INSTALL_PACKAGES and in-app APK installer before publishing to Google Play
    permissions: ["android.permission.REQUEST_INSTALL_PACKAGES"],
    adaptiveIcon: {
      backgroundColor: "#F6F2E9",
      foregroundImage: "./assets/android-icon-foreground.png",
      backgroundImage: "./assets/android-icon-background.png",
      monochromeImage: "./assets/android-icon-monochrome.png",
    },
    predictiveBackGestureEnabled: false,
  },
  scheme: "asistente-cocina",
  web: {
    favicon: "./assets/favicon.png",
    bundler: "metro",
    output: "single",
  },
  plugins: [
    "expo-router",
    [
      "expo-splash-screen",
      {
        backgroundColor: "#F6F2E9",
        image: "./assets/splash-icon.png",
        imageWidth: 200,
        resizeMode: "contain",
        dark: {
          backgroundColor: "#131814",
          image: "./assets/splash-icon.png",
        },
      },
    ],
    "expo-sqlite",
    "expo-image-picker",
    "expo-secure-store",
    "expo-status-bar",
    "expo-web-browser",
    "expo-font",
    "@clerk/expo",
  ],
  experiments: {
    reactCompiler: true,
  },
  extra: {
    router: {},
    clerkPublishableKey:
      process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ||
      "pk_live_Y2xlcmsuY2xlcmsuYmF6YWVzLmNsJA",
    managedAiProxyUrl: process.env.EXPO_PUBLIC_MANAGED_AI_PROXY_URL || "",
    managedSearchProxyUrl: process.env.EXPO_PUBLIC_MANAGED_SEARCH_PROXY_URL || "",
    eas: {
      projectId: EAS_PROJECT_ID,
    },
  },
  owner: "nbazaes",
};

export default config;
