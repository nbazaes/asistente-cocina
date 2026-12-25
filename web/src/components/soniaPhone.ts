interface ChatExchange {
  readonly question: string;
  readonly reply: string;
}

const EXCHANGES: readonly ChatExchange[] = [
  {
    question: '¿Qué cocino hoy con patatas, cebolla y huevos?',
    reply: 'Puedes hacer una Tortilla de patatas en 45\u00A0min. ¿Escalo las porciones?',
  },
  {
    question: 'No tengo nata para la salsa, ¿qué uso?',
    reply: 'Usa leche de coco o leche entera con una cucharadita de mantequilla.',
  },
  {
    question: 'Te mando una foto del recetario de mi abuela.',
    reply: 'Lista. Guardé los ingredientes y pasos en tu recetario sin internet.',
  },
];

type Phase = 'typing-question' | 'pause-before-reply' | 'typing-reply' | 'hold';

export function initSoniaPhone(container: HTMLElement): void {
  const questionEl = container.querySelector<HTMLElement>('[data-sonia-question]');
  const replyEl = container.querySelector<HTMLElement>('[data-sonia-reply]');
  const loopEl = container.closest<HTMLElement>('[data-loop]') ?? container;

  if (!questionEl || !replyEl) return;
  const qEl: HTMLElement = questionEl;
  const rEl: HTMLElement = replyEl;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const state = {
    seen: false,
    hover: false,
    focus: false,
    hidden: document.hidden,
    held: reducedMotion,
    exchangeIndex: 0,
    charIndex: EXCHANGES[0].reply.length,
    phase: 'hold' as Phase,
    timerId: 0 as number,
  };

  function isRunning(): boolean {
    return state.seen && !state.hover && !state.focus && !state.hidden && !state.held;
  }

  function clearTimer(): void {
    if (state.timerId) {
      window.clearTimeout(state.timerId);
      state.timerId = 0;
    }
  }

  function schedule(delayMs: number): void {
    clearTimer();
    if (!isRunning()) return;
    state.timerId = window.setTimeout(tick, delayMs);
  }

  function renderTyping(): void {
    const current = EXCHANGES[state.exchangeIndex];
    if (state.phase === 'typing-question') {
      const text = current.question.slice(0, state.charIndex);
      qEl.textContent = text;
      qEl.classList.toggle('is-empty', text.length === 0);
      qEl.classList.add('is-typing');
      rEl.textContent = '';
      rEl.classList.add('is-empty');
      rEl.classList.remove('is-typing');
      return;
    }

    if (state.phase === 'pause-before-reply') {
      qEl.textContent = current.question;
      qEl.classList.remove('is-empty', 'is-typing');
      rEl.textContent = '';
      rEl.classList.add('is-empty');
      rEl.classList.remove('is-typing');
      return;
    }

    if (state.phase === 'typing-reply') {
      qEl.textContent = current.question;
      qEl.classList.remove('is-empty', 'is-typing');
      const text = current.reply.slice(0, state.charIndex);
      rEl.textContent = text;
      rEl.classList.toggle('is-empty', text.length === 0);
      rEl.classList.add('is-typing');
      return;
    }

    qEl.textContent = current.question;
    qEl.classList.remove('is-empty', 'is-typing');
    rEl.textContent = current.reply;
    rEl.classList.remove('is-empty', 'is-typing');
  }

  function tick(): void {
    if (!isRunning()) return;
    const current = EXCHANGES[state.exchangeIndex];

    if (state.phase === 'typing-question') {
      state.charIndex += 1;
      renderTyping();
      if (state.charIndex >= current.question.length) {
        state.phase = 'pause-before-reply';
        schedule(480);
      } else {
        schedule(34);
      }
      return;
    }

    if (state.phase === 'pause-before-reply') {
      state.phase = 'typing-reply';
      state.charIndex = 0;
      renderTyping();
      schedule(60);
      return;
    }

    if (state.phase === 'typing-reply') {
      state.charIndex += 1;
      renderTyping();
      if (state.charIndex >= current.reply.length) {
        state.phase = 'hold';
        renderTyping();
        schedule(2600);
      } else {
        schedule(28);
      }
      return;
    }

    // Advance to next Q&A pair
    state.exchangeIndex = (state.exchangeIndex + 1) % EXCHANGES.length;
    state.phase = 'typing-question';
    state.charIndex = 0;
    renderTyping();
    schedule(180);
  }

  const sync = (): void => {
    const running = isRunning();
    loopEl.classList.toggle('is-running', running);
    if (running) {
      schedule(state.phase === 'hold' ? 1400 : 120);
    } else {
      clearTimer();
      qEl.classList.remove('is-typing');
      rEl.classList.remove('is-typing');
    }
  };

  loopEl.addEventListener('pointerenter', (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    state.hover = true;
    sync();
  });
  loopEl.addEventListener('pointerleave', (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    state.hover = false;
    sync();
  });
  loopEl.addEventListener('focusin', () => {
    state.focus = true;
    sync();
  });
  loopEl.addEventListener('focusout', () => {
    state.focus = false;
    sync();
  });

  document.addEventListener('visibilitychange', () => {
    state.hidden = document.hidden;
    sync();
  });

  const observer = new IntersectionObserver(([entry]) => {
    state.seen = Boolean(entry?.isIntersecting);
    sync();
  });
  observer.observe(loopEl);
}
