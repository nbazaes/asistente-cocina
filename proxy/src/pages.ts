const SONIA_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="56" height="56" aria-label="SonIA">
  <rect width="1024" height="1024" rx="220" fill="#F6F2E9"/>
  <path d="M424 345C395 325 382 302 382 272C382 215 438 173 512 173S642 215 642 272C642 302 629 325 600 345Z" fill="#4A6B4E" stroke="#2E4A32" stroke-width="20" stroke-linejoin="round"/>
  <path d="M424 345C435 305 589 305 600 345M462 305C432 265 440 205 480 178M562 305C592 265 584 205 544 178" fill="none" stroke="#2E4A32" stroke-width="16" stroke-linecap="round"/>
  <rect x="200" y="336" width="624" height="496" rx="100" fill="#FFFDF8" stroke="#2E4A32" stroke-width="22"/>
  <rect x="268" y="440" width="488" height="312" rx="60" fill="none" stroke="#2E4A32" stroke-width="16"/>
  <g fill="none" stroke="#8C6D46" stroke-width="20" stroke-linecap="round">
    <circle cx="401" cy="578" r="78"/>
    <circle cx="623" cy="578" r="78"/>
    <path d="M479 570Q512 548 545 570M306 574H323M701 574H718"/>
    <path d="M376 592C384 558 426 558 434 592M590 592C598 558 640 558 648 592"/>
    <path d="M454 694Q512 740 570 694"/>
  </g>
</svg>`;

function renderLayout(title: string, description: string, bodyHtml: string): Response {
  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title} — SonIA</title>
  <meta name="description" content="${description}" />
  <style>
    :root {
      --bg: #F6F2E9;
      --surface: #FFFDF8;
      --surface-alt: #EFE9DC;
      --sage: #4A6B4E;
      --sage-dark: #2E4A32;
      --sage-soft: #E5EEE4;
      --walnut: #8C6D46;
      --ink: #1E2620;
      --ink-muted: #525E55;
      --border: #DCD4C2;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: var(--bg);
      color: var(--ink);
      line-height: 1.65;
    }
    .wrap { max-width: 780px; margin: 0 auto; padding: 32px 20px 64px; }
    header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding-bottom: 20px;
      border-bottom: 1px solid var(--border);
      margin-bottom: 32px;
      flex-wrap: wrap;
    }
    .brand { display: flex; align-items: center; gap: 12px; text-decoration: none; color: var(--ink); }
    .brand-name { font-family: Georgia, "Times New Roman", serif; font-size: 1.6rem; font-weight: 700; margin: 0; }
    nav { display: flex; gap: 16px; flex-wrap: wrap; }
    nav a { color: var(--sage-dark); text-decoration: none; font-weight: 600; font-size: 0.95rem; }
    nav a:hover { text-decoration: underline; }
    h1 { font-family: Georgia, "Times New Roman", serif; font-size: 2rem; line-height: 1.2; margin: 0 0 12px; color: var(--ink); }
    h2 { font-size: 1.15rem; margin: 28px 0 8px; color: var(--sage-dark); }
    p, li { color: var(--ink-muted); font-size: 0.98rem; }
    ul { padding-left: 20px; }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 24px;
      margin-bottom: 20px;
    }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 14px; margin: 24px 0; }
    .feature { background: var(--surface); border: 1px solid var(--border); border-top: 3px solid var(--sage); border-radius: 14px; padding: 18px; }
    .feature h3 { margin: 0 0 6px; font-size: 1.02rem; color: var(--ink); }
    .feature p { margin: 0; font-size: 0.92rem; }
    .pill { display: inline-block; background: var(--sage-soft); color: var(--sage-dark); border-radius: 999px; padding: 4px 12px; font-size: 0.82rem; font-weight: 700; margin-bottom: 12px; }
    .meta { font-size: 0.86rem; color: var(--walnut); margin-bottom: 20px; }
    footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid var(--border); font-size: 0.88rem; color: var(--ink-muted); display: flex; justify-content: space-between; flex-wrap: wrap; gap: 12px; }
    footer a { color: var(--sage-dark); }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <a class="brand" href="/">
        ${SONIA_SVG}
        <span class="brand-name">SonIA</span>
      </a>
      <nav>
        <a href="/">Inicio</a>
        <a href="/privacidad">Privacidad</a>
        <a href="/terminos">Términos</a>
      </nav>
    </header>
    ${bodyHtml}
    <footer>
      <span>© ${new Date().getUTCFullYear()} SonIA — Asistente de Cocina</span>
      <span>Contacto: <a href="mailto:contacto@bazaes.cl">contacto@bazaes.cl</a></span>
    </footer>
  </div>
</body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}

export function renderHomePage(): Response {
  return renderLayout(
    'Tu Asistente de Cocina',
    'SonIA es una aplicación móvil offline-first para gestionar tu recetario, despensa inteligente y cocinar con asistencia de IA multimodal.',
    `
    <section class="card">
      <span class="pill">Aplicación móvil · Offline-first</span>
      <h1>Del «qué cocino hoy» al plato servido, con SonIA</h1>
      <p>
        <strong>SonIA</strong> es un asistente de cocina móvil diseñado para el día a día en casa.
        Organiza tus recetas personales sin depender de conexión, cruza tus ingredientes con la despensa,
        escala porciones al instante y consulta a SonIA por texto o fotografía.
      </p>
    </section>

    <section class="grid">
      <div class="feature">
        <h3>Recetario y despensa</h3>
        <p>Guarda recetas en SQLite local, marca ingredientes y descubre qué puedes preparar con lo que tienes.</p>
      </div>
      <div class="feature">
        <h3>Asistente IA multimodal</h3>
        <p>Pide sustituciones, busca recetas probadas en la web o extrae recetas desde un enlace o fotografía.</p>
      </div>
      <div class="feature">
        <h3>Tú eliges cómo usarla</h3>
        <p>Prueba todo preconfigurado durante 7 días con cuenta o usa tus propias claves (BYOK) 100% en local.</p>
      </div>
    </section>

    <section class="card">
      <h2>Transparencia y documentación</h2>
      <p>
        Revisa cómo tratamos tus datos en nuestra <a href="/privacidad">Política de Privacidad</a>
        y las reglas de uso en nuestras <a href="/terminos">Condiciones del Servicio</a>.
        El código fuente está disponible en <a href="https://github.com/nbazaes/asistente-cocina">GitHub</a>.
      </p>
    </section>
    `,
  );
}

export function renderPrivacyPage(): Response {
  return renderLayout(
    'Política de Privacidad',
    'Política de Privacidad de la aplicación móvil SonIA (Asistente de Cocina).',
    `
    <article class="card">
      <h1>Política de Privacidad</h1>
      <p class="meta">Última actualización: 24 de diciembre de 2026</p>

      <p>
        En <strong>SonIA</strong> (desarrollada por Nicolás Bazaes, contacto en
        <a href="mailto:contacto@bazaes.cl">contacto@bazaes.cl</a>) respetamos tu privacidad.
        Esta política explica qué datos se procesan según el modo que elijas dentro de la aplicación.
      </p>

      <h2>1. Modo local / invitado (sin cuenta)</h2>
      <p>
        Puedes usar el recetario, la despensa, el escalado de porciones y el modo BYOK sin crear cuenta.
        En este modo tus recetas, ingredientes e historial de chat se guardan exclusivamente en una base de datos
        local (SQLite) en tu dispositivo.
      </p>

      <h2>2. Cuenta y autenticación (Clerk / Google OAuth)</h2>
      <p>
        Si eliges iniciar sesión (por correo electrónico o mediante Google OAuth a través de <strong>Clerk</strong>),
        recibimos únicamente tu identificador de usuario, correo electrónico y nombre de perfil.
        No solicitamos acceso a tus archivos, contactos ni calendario de Google.
        Estos datos se utilizan exclusivamente para autenticar tu sesión, gestionar tu prueba gratuita de 7 días o Plan Pro
        y sincronizar tus recetas entre dispositivos.
      </p>

      <h2>3. Uso de IA y búsqueda web</h2>
      <ul>
        <li>
          <strong>Modo gestionado (Prueba de 7 días / Plan Pro):</strong> tus consultas culinarias y las fotografías
          de recetas que adjuntes voluntariamente se envían de forma cifrada (HTTPS) a través de nuestro proxy
          (Cloudflare Workers) hacia proveedores de IA (OpenRouter) y búsqueda de recetas (Serper.dev) solo para
          generar la respuesta solicitada. No vendemos ni usamos tus consultas para publicidad.
        </li>
        <li>
          <strong>Modo BYOK (tus propias claves):</strong> las API keys que ingreses se guardan cifradas únicamente
          en el almacenamiento seguro de tu dispositivo (<code>expo-secure-store</code>) y se envían directamente
          al proveedor que configures.
        </li>
      </ul>

      <h2>4. Datos de prueba y cuotas</h2>
      <p>
        Para administrar el periodo de prueba de 7 días y evitar abusos del servicio, almacenamos en nuestra base de datos
        (Cloudflare D1/KV) tu identificador de usuario, las fechas de inicio/fin de la prueba o suscripción y contadores
        temporales de uso.
      </p>

      <h2>5. Lo que NO hacemos</h2>
      <p>
        No mostramos publicidad, no usamos rastreadores de terceros ni vendemos ni cedemos tus datos personales.
      </p>

      <h2>6. Eliminación de datos y contacto</h2>
      <p>
        Puedes eliminar tus datos locales borrando o desinstalando la app. Si deseas eliminar tu cuenta y los registros
        asociados en la nube, escríbenos a <a href="mailto:contacto@bazaes.cl">contacto@bazaes.cl</a> desde tu correo
        registrado y procesaremos la solicitud en un plazo máximo de 7 días.
      </p>
    </article>
    `,
  );
}

export function renderTermsPage(): Response {
  return renderLayout(
    'Condiciones del Servicio',
    'Condiciones del Servicio de la aplicación móvil SonIA (Asistente de Cocina).',
    `
    <article class="card">
      <h1>Condiciones del Servicio</h1>
      <p class="meta">Última actualización: 24 de diciembre de 2026</p>

      <p>
        Al descargar o utilizar la aplicación <strong>SonIA</strong> aceptas las presentes Condiciones del Servicio.
      </p>

      <h2>1. Descripción del servicio</h2>
      <p>
        SonIA ofrece herramientas para organizar recetas, gestionar ingredientes de despensa, escalar porciones
        y recibir asistencia culinaria mediante inteligencia artificial.
      </p>

      <h2>2. Modalidades de uso</h2>
      <ul>
        <li>
          <strong>Modo BYOK (gratuito desde la app):</strong> puedes utilizar tus propias claves de API de proveedores
          compatibles. Los costos, límites y términos de dichos proveedores son responsabilidad del usuario.
        </li>
        <li>
          <strong>Prueba gratuita de 7 días:</strong> requiere cuenta verificada e incluye acceso preconfigurado a SonIA
          y búsqueda web con cuotas de uso razonable (hasta 25 mensajes diarios y 10 búsquedas web semanales).
          Una prueba por cuenta.
        </li>
        <li>
          <strong>Plan Pro:</strong> acceso gestionado sin cuotas diarias ni semanales, sujeto a medidas razonables
          anti-abuso para proteger la estabilidad del servicio.
        </li>
      </ul>

      <h2>3. Uso aceptable</h2>
      <p>
        No está permitido intentar eludir las cuotas o controles de autenticación, automatizar peticiones masivas
        contra el proxy gestionado, ni utilizar el servicio para fines ajenos a la aplicación o contrarios a la ley.
        Podemos suspender cuentas que realicen abuso técnico del servicio.
      </p>

      <h2>4. Aviso culinario y alergias</h2>
      <p>
        Las recetas, sustituciones y sugerencias generadas por SonIA provienen de un modelo de lenguaje de
        inteligencia artificial, por lo que pueden sufrir alucinaciones, contener errores o equivocarse en
        cantidades, ingredientes o preparaciones. Son únicamente orientativas: debes verificar siempre los
        ingredientes, proporciones, tiempos y temperaturas de cocción, así como posibles alérgenos o
        intolerancias antes de preparar o consumir cualquier alimento.
      </p>

      <h2>5. Licencia y disponibilidad</h2>
      <p>
        La aplicación se ofrece «tal cual» bajo licencia de código abierto MIT en su código cliente.
        Los servicios en la nube pueden sufrir mantenimientos o cambios razonables para mejorar su seguridad y funcionamiento.
      </p>

      <h2>6. Contacto</h2>
      <p>
        Para consultas o soporte sobre estas condiciones, escribe a
        <a href="mailto:contacto@bazaes.cl">contacto@bazaes.cl</a>.
      </p>
    </article>
    `,
  );
}
