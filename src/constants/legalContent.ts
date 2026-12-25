export interface LegalSection {
  heading: string;
  body: string;
}

export const TERMS_UPDATED_AT = '24 de diciembre de 2026';

export const TERMS_INTRO =
  'Al descargar o utilizar la aplicación SonIA aceptas las presentes Condiciones del Servicio.';

export const TERMS_SECTIONS: LegalSection[] = [
  {
    heading: '1. Descripción del servicio',
    body: 'SonIA ofrece herramientas para organizar recetas, gestionar ingredientes de despensa, escalar porciones y recibir asistencia culinaria mediante inteligencia artificial.',
  },
  {
    heading: '2. Modalidades de uso',
    body:
      '• Modo BYOK (gratuito desde la app): puedes utilizar tus propias claves de API de proveedores compatibles. Los costos, límites y términos de dichos proveedores son responsabilidad del usuario.\n\n' +
      '• Prueba gratuita de 7 días: requiere cuenta verificada e incluye acceso preconfigurado a SonIA y búsqueda web con cuotas de uso razonable (hasta 25 mensajes diarios y 10 búsquedas web semanales). Una prueba por cuenta.\n\n' +
      '• Plan Pro: acceso gestionado sin cuotas diarias ni semanales, sujeto a medidas razonables anti-abuso para proteger la estabilidad del servicio.',
  },
  {
    heading: '3. Uso aceptable',
    body: 'No está permitido intentar eludir las cuotas o controles de autenticación, automatizar peticiones masivas contra el proxy gestionado, ni utilizar el servicio para fines ajenos a la aplicación o contrarios a la ley. Podemos suspender cuentas que realicen abuso técnico del servicio.',
  },
  {
    heading: '4. Aviso culinario y alergias',
    body: 'Las recetas, sustituciones y sugerencias generadas por SonIA provienen de un modelo de lenguaje de inteligencia artificial, por lo que pueden sufrir alucinaciones, contener errores o equivocarse en cantidades, ingredientes o preparaciones. Son únicamente orientativas: debes verificar siempre los ingredientes, proporciones, tiempos y temperaturas de cocción, así como posibles alérgenos o intolerancias antes de preparar o consumir cualquier alimento.',
  },
  {
    heading: '5. Licencia y disponibilidad',
    body: 'La aplicación se ofrece «tal cual» bajo licencia de código abierto MIT en su código cliente. Los servicios en la nube pueden sufrir mantenimientos o cambios razonables para mejorar su seguridad y funcionamiento.',
  },
  {
    heading: '6. Contacto',
    body: 'Para consultas o soporte sobre estas condiciones, escribe a contacto@bazaes.cl.',
  },
];
