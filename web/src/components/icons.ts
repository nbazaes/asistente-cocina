const SVG_ATTRS =
  'xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';

export const ICONS = {
  check: `<svg ${SVG_ATTRS} viewBox="0 0 24 24" width="13" height="13"><path d="M5 12.5 9.5 17 19 7.5"/></svg>`,
  minus: `<svg ${SVG_ATTRS} viewBox="0 0 24 24" width="15" height="15"><path d="M5 12h14"/></svg>`,
  plus: `<svg ${SVG_ATTRS} viewBox="0 0 24 24" width="15" height="15"><path d="M12 5v14M5 12h14"/></svg>`,
  sun: `<svg ${SVG_ATTRS} viewBox="0 0 24 24" width="18" height="18"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>`,
  moon: `<svg ${SVG_ATTRS} viewBox="0 0 24 24" width="18" height="18"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z"/></svg>`,
} as const;
