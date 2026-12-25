export function initNavScroll(): void {
  // Mobile navigation drawer toggle (< 48rem)
  const navToggle = document.querySelector<HTMLButtonElement>('[data-nav-toggle]');
  const navMenu = document.getElementById('site-nav-menu');

  function closeMobileMenu(): void {
    if (!navToggle || !navMenu) return;
    navMenu.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Abrir menú de navegación');
  }

  if (navToggle && navMenu) {
    navToggle.addEventListener('click', () => {
      const nextOpen = !navMenu.classList.contains('is-open');
      navMenu.classList.toggle('is-open', nextOpen);
      navToggle.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
      navToggle.setAttribute('aria-label', nextOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación');
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && navMenu.classList.contains('is-open')) {
        closeMobileMenu();
        navToggle.focus();
      }
    });

    navMenu.addEventListener('click', (event) => {
      if ((event.target as HTMLElement | null)?.closest('a')) {
        closeMobileMenu();
      }
    });
  }

  const trackedLinks = Array.from(
    document.querySelectorAll<HTMLAnchorElement>('.site-nav a[href^="#"], .legal-toc a[href^="#"]'),
  );
  if (trackedLinks.length === 0) return;

  const sectionPairs = trackedLinks
    .map((link) => {
      const id = link.getAttribute('href')?.slice(1);
      const section = id ? document.getElementById(id) : null;
      return section ? { link, section } : null;
    })
    .filter((item): item is { link: HTMLAnchorElement; section: HTMLElement } => item !== null);

  if (sectionPairs.length === 0) return;

  function setActive(activeLink: HTMLAnchorElement | null): void {
    for (const { link } of sectionPairs) {
      if (link === activeLink) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    }
  }

  function syncFromHash(): void {
    const id = window.location.hash.slice(1);
    if (!id) return;
    const matched = sectionPairs.find((pair) => pair.section.id === id);
    if (matched) setActive(matched.link);
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const allAnchors = Array.from(document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]'));
  for (const anchor of allAnchors) {
    anchor.addEventListener('click', (event) => {
      const id = anchor.getAttribute('href')?.slice(1);
      if (!id) return;
      const target = document.getElementById(id);
      if (!target) return;
      event.preventDefault();
      closeMobileMenu();
      target.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
      window.history.pushState(null, '', `#${id}`);
      const matched = sectionPairs.find((pair) => pair.section === target);
      if (matched) setActive(matched.link);
    });
  }

  window.addEventListener('hashchange', syncFromHash);
  syncFromHash();

  const visible = new Map<HTMLElement, number>();
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const el = entry.target as HTMLElement;
        if (entry.isIntersecting) {
          visible.set(el, entry.intersectionRatio);
        } else {
          visible.delete(el);
        }
      }
      if (visible.size === 0) {
        if (window.scrollY < 240) setActive(null);
        return;
      }
      let best: HTMLElement | null = null;
      let bestRatio = -1;
      for (const [el, ratio] of visible.entries()) {
        if (ratio > bestRatio) {
          best = el;
          bestRatio = ratio;
        }
      }
      const matched = sectionPairs.find((pair) => pair.section === best);
      setActive(matched?.link ?? null);
    },
    { rootMargin: '-18% 0px -55% 0px', threshold: [0, 0.25, 0.5, 0.75] },
  );

  for (const { section } of sectionPairs) {
    observer.observe(section);
  }
}
