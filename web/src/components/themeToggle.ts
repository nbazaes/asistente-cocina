import { ICONS } from './icons';

const STORAGE_KEY = 'sonia-web-theme';

type ThemeMode = 'light' | 'dark';

function readSavedTheme(): ThemeMode | null {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === 'light' || saved === 'dark' ? saved : null;
  } catch {
    return null;
  }
}

function saveTheme(theme: ThemeMode): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Storage unavailable in restricted browser contexts
  }
}

function applyTheme(theme: ThemeMode, button: HTMLButtonElement): void {
  document.documentElement.dataset.theme = theme;
  const nextLabel = theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';
  button.setAttribute('aria-label', nextLabel);
  button.setAttribute('title', nextLabel);
  button.innerHTML = theme === 'dark' ? ICONS.sun : ICONS.moon;
}

export function initThemeToggle(): void {
  const button = document.querySelector<HTMLButtonElement>('[data-theme-toggle]');
  if (!button) return;

  // Default to Spore cellar dark ground using SonIA dark brand tokens
  let current: ThemeMode = readSavedTheme() ?? 'dark';
  applyTheme(current, button);

  button.addEventListener('click', () => {
    current = current === 'dark' ? 'light' : 'dark';
    saveTheme(current);
    applyTheme(current, button);
  });
}
