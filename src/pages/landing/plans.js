// ═══════════════════════════════════════════════════════════════════════════
//  PLANES Y OFERTAS de Eazy Stock (17-sep-2026, plan M1 «Plans & feature gating»;
//  precios y períodos definitivos de Frank el 20-oct-2026, task 1015)
//
//  Un solo sitio para los números: la sección «Precios» del Inicio, la página
//  /planes y Ajustes › Tu plan leen de aquí. Perú ve SOLES; los demás países,
//  DÓLARES. Tres períodos: mensual, trimestral (−10 %) y anual (−20 %); los
//  totales de cada período son una TABLA (redondeos hechos por Frank), no una
//  fórmula, y el BE (enums/Plan.java) tiene la misma tabla para el cobro.
//  Los límites: Basic 1 negocio / 5 trabajadores, Pro ilimitado, AI = Pro + IA
//  (AI «llega pronto»: se muestra pero todavía no se contrata).
// ═══════════════════════════════════════════════════════════════════════════

/** Símbolo de los soles: lo usa el panel del boss, que trabaja siempre en PEN. */
export const CURRENCY = 'S/'
/**
 * Prueba gratis sin tarjeta DESPUÉS de la promo (REGLA POST-PROMO, Frank, 20-oct-2026, task 1018):
 * 1 mes (30 días). Durante la promo nadie ve este número: es gratis hasta PROMO_FREE_UNTIL.
 * Frank avisó que más adelante bajará a 14: se cambia aquí (y app.promo.after-trial-days en el BE).
 * Con 30 los textos dicen «1 mes»; con otro número, «{days} días» (ver trialLengthLabel).
 */
export const TRIAL_DAYS = 30
// Sin descuento de lanzamiento (decisión del dueño, 27-oct-2026): fuera el programa de los
// primeros 50 (fundadores) y el segundo mes rebajado tras la promo. Los únicos descuentos que
// se muestran son los del período (trimestral/anual, precios de lista) y un cupón de Stripe
// cuando el API manda `couponName`.

// ── Promo de lanzamiento (Frank + Fabrizio, 19-oct-2026, task 1001) ──────────
/** Gratis hasta esta fecha, sin tarjeta, para quien se registra antes; el BE manda (app.promo.free-until). */
export const PROMO_FREE_UNTIL = '2026-12-15'
/** Día del mes en que se cobra la suscripción. */
export const BILLING_DAY = 15

// ── Períodos y monedas (20-oct-2026, task 1015) ──────────────────────────────
/** `interval` es lo que entiende el BE en POST /billing/checkout. */
export const PERIODS = [
  { key: 'monthly',   interval: 'MONTHLY',   months: 1,  discount: 0,  label: 'Mensual',    unit: 'mes' },
  { key: 'quarterly', interval: 'QUARTERLY', months: 3,  discount: 10, label: 'Trimestral', unit: 'trimestre' },
  // Semestral (9-dic-2026, nota 274): −15 %.
  { key: 'semiannual', interval: 'SEMIANNUAL', months: 6, discount: 15, label: 'Semestral', unit: 'semestre' },
  { key: 'yearly',    interval: 'YEARLY',    months: 12, discount: 20, label: 'Anual',      unit: 'año' },
]
export const DEFAULT_PERIOD = 'monthly'
export const QUARTERLY_DISCOUNT = 10
export const SEMIANNUAL_DISCOUNT = 15
export const YEARLY_DISCOUNT = 20

/** Las dos monedas de la lista de precios: soles (Perú) y dólares (resto). */
export const PRICE_CURRENCIES = {
  PEN: { symbol: 'S/',  locale: 'es-PE' },
  USD: { symbol: 'US$', locale: 'en-US' },
}

export function periodOf(key) {
  return PERIODS.find((p) => p.key === key || p.interval === key) ?? PERIODS[0]
}

/** Moneda de un negocio por su país: soles en Perú, dólares en el resto (igual que el BE). */
export function currencyForCountry(countryCode) {
  return String(countryCode ?? '').trim().toUpperCase() === 'PE' ? 'PEN' : 'USD'
}

/**
 * Moneda de la web pública: soles si el navegador está en español de Perú o en
 * español sin región ('es-PE', 'es'); dólares para todo lo demás (en, it, es-AR, es-CO…).
 */
export function siteCurrency(language = typeof navigator !== 'undefined' ? navigator.language : 'es-PE') {
  const [lang, region] = String(language || 'es').toLowerCase().split(/[-_]/)
  if (lang !== 'es') return 'USD'
  return !region || region === 'pe' ? 'PEN' : 'USD'
}

/** Total que se paga de una vez por el período (tabla). */
export function periodPrice(plan, period = DEFAULT_PERIOD, currency = 'PEN') {
  const prices = plan.prices[currency] ?? plan.prices.USD
  return prices[periodOf(period).key]
}

/** Lo que sale el mes dentro de ese período (total ÷ meses, a 2 decimales). */
export function perMonth(plan, period = DEFAULT_PERIOD, currency = 'PEN') {
  const p = periodOf(period)
  return Math.round((periodPrice(plan, p.key, currency) / p.months) * 100) / 100
}

/** Cuánto se ahorra frente a pagar mes a mes durante el mismo período: { amount, percent }. */
export function savings(plan, period = DEFAULT_PERIOD, currency = 'PEN') {
  const p = periodOf(period)
  const monthly = periodPrice(plan, 'monthly', currency) * p.months
  const amount = Math.round((monthly - periodPrice(plan, p.key, currency)) * 100) / 100
  return { amount, percent: p.discount, monthlyTotal: monthly }
}

/** { symbol: 'S/', number: '1,334' } para pintar el símbolo chico y la cifra grande. */
export function moneyParts(amount, currency = 'PEN') {
  const cur = PRICE_CURRENCIES[currency] ?? PRICE_CURRENCIES.USD
  if (amount == null || Number.isNaN(Number(amount))) return { symbol: cur.symbol, number: '—' }
  const n = Number(amount)
  const decimals = Number.isInteger(n) ? 0 : 2
  return { symbol: cur.symbol, number: n.toLocaleString(cur.locale, { minimumFractionDigits: decimals, maximumFractionDigits: 2 }) }
}

/** «S/ 29.90» · «US$ 8.90» · «S/ 1,334»: decimales solo si los hay. */
export function fmtMoney(amount, currency = 'PEN') {
  const { symbol, number } = moneyParts(amount, currency)
  return `${symbol} ${number}`
}

export function promoActive(today = new Date()) {
  return today.toISOString().slice(0, 10) <= PROMO_FREE_UNTIL
}

/** «15 de diciembre» / «December 15» / «15 dicembre» según el idioma activo. */
export function promoFreeUntilLabel(locale = 'es-PE', withYear = false) {
  const d = new Date(`${PROMO_FREE_UNTIL}T12:00:00`)
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', ...(withYear ? { year: 'numeric' } : {}) }).format(d)
}

/**
 * Cuánto dura la prueba post-promo, en palabras y en el idioma activo: «1 mes» / «1 month» /
 * «1 mese» cuando TRIAL_DAYS es 30; «{days} días» / «days» / «giorni» para cualquier otro número.
 * Va por locale (como promoFreeUntilLabel) para poder meterlo en las variables de los textos.
 */
export function trialLengthLabel(locale = 'es-PE') {
  const lang = String(locale || 'es').slice(0, 2).toLowerCase()
  if (TRIAL_DAYS === 30) return { en: '1 month', it: '1 mese' }[lang] ?? '1 mes'
  return `${TRIAL_DAYS} ${{ en: 'days', it: 'giorni' }[lang] ?? 'días'}`
}

/**
 * Variables para los textos de la promo y los períodos: {date}, {days}, {trial} («1 mes»),
 * {day}, {q}, {y}.
 */
export function promoVars(locale) {
  return {
    date: promoFreeUntilLabel(locale), days: TRIAL_DAYS, trial: trialLengthLabel(locale),
    day: BILLING_DAY, q: QUARTERLY_DISCOUNT, s: SEMIANNUAL_DISCOUNT, y: YEARLY_DISCOUNT,
  }
}

/**
 * Frase corta de la prueba gratis: durante la promo «Gratis hasta el 15 de diciembre, sin tarjeta»;
 * después «1 mes gratis, sin tarjeta» (o «{days} días gratis…» si TRIAL_DAYS deja de ser 30).
 * `t` es el traductor activo.
 */
export function trialLine(t, locale) {
  return promoActive()
    ? t('Gratis hasta el {date}, sin tarjeta', promoVars(locale))
    : t('{trial} gratis, sin tarjeta', { trial: trialLengthLabel(locale) })
}

/**
 * Planes DEFINIDOS (Frank, 20-oct-2026, task 1016): Basic 1 negocio / 5 trabajadores,
 * Pro HASTA 3 negocios / 20 trabajadores (ya no ilimitado), AI sin límite. Lo que aún
 * no está construido va con `soon: true` y se muestra con el chip «Pronto»: apps
 * móviles, boleta/factura electrónica SUNAT (solo Pro y AI), IA de prueba en Basic y
 * Pro (10 ventas por voz al mes + 1 consejo de oferta por semana, task 1013) y la IA
 * completa + promociones por WhatsApp en AI. Un feature es un string o { text, soon }.
 *
 * LA IA QUE YA EXISTE (29-dic-2026, Frank: «pongámoslo en los planes»): Estoky (chat y voz), la recepción con
 * foto de la factura, «Para mi contador» y la carga de inventario con fotos están en TODOS los planes; lo que
 * cambia es cuánto se usa. Los números son los que cobra la API y hay que cambiarlos en los dos sitios:
 * EstokyChatPolicy (10 / 40 / 300 preguntas al día) y PhotoLoadPolicy (factura 5 al mes / 5 al día / 30 al día;
 * contador 20 / 60 / 200 lecturas al mes). En prueba gratis valen los de Basic.
 */
export const PLANS = [
  {
    key: 'basic',
    name: 'Basic',
    tagline: 'Para una tienda que quiere dejar el cuaderno.',
    /** Totales a pagar de una vez por período (tabla de Frank; Basic y Pro: lista nueva del 11-dic-2026, nota 276). */
    prices: {
      PEN: { monthly: 29.90, quarterly: 80.90, semiannual: 152.90, yearly: 286.90 },
      USD: { monthly: 8.90, quarterly: 23.90, semiannual: 45.90, yearly: 85.90 },
    },
    tone: 'from-slate-500 to-slate-700',
    limits: [
      ['1', 'negocio'],
      ['5', 'trabajadores'],
    ],
    features: [
      'Inventario, ventas, fiado y recepciones',
      'Cierre de caja por medio de pago y fondo de caja',
      'Cotizaciones, nota de pedido y estado de cuenta en PDF o WhatsApp',
      'Importar y exportar desde Excel, o lo cargamos nosotros',
      'Reportes: ventas, ganancia, vencimientos, mejores clientes y vendedores',
      'Permisos por trabajador · tutoriales · ES · EN · IT',
      'Estoky, tu asistente con IA: 10 preguntas al día, escritas o por voz',
      'Recibe mercadería con una foto de la factura: 5 lecturas al mes',
      '«Para mi contador»: 20 lecturas de comprobantes al mes, listas en Excel',
      'Carga tu inventario con fotos cuando empiezas',
      { text: 'Apps para Android e iOS', soon: true },
      { text: 'IA de prueba: 10 ventas por voz al mes y 1 consejo de oferta por semana', soon: true },
    ],
    cta: 'Empezar con Basic',
  },
  {
    key: 'pro',
    name: 'Pro',
    tagline: 'Para el dueño con hasta 3 tiendas o un equipo grande.',
    prices: {
      PEN: { monthly: 63.90, quarterly: 172.90, semiannual: 325.90, yearly: 613.90 },
      USD: { monthly: 18.90, quarterly: 50.90, semiannual: 96.90, yearly: 181.90 },
    },
    tone: 'from-blue-600 to-indigo-600',
    highlight: true,
    badge: 'Más elegido',
    limits: [
      ['3', 'negocios'],
      ['20', 'trabajadores'],
    ],
    features: [
      'Todo lo de Basic',
      'Hasta 3 negocios en una sola cuenta, con el resumen de todos',
      'Hasta 20 trabajadores con permisos por persona',
      'Cambia de negocio sin cerrar sesión',
      'Estoky con más cuerda: 40 preguntas al día',
      'Factura con una foto todos los días: 5 lecturas al día',
      '«Para mi contador»: 60 lecturas de comprobantes al mes',
      { text: 'Boleta y factura electrónica SUNAT desde la venta', soon: true },
      { text: 'IA de prueba: 10 ventas por voz al mes y 1 consejo de oferta por semana', soon: true },
      'Soporte prioritario por WhatsApp',
    ],
    cta: 'Empezar con Pro',
  },
  {
    key: 'ai',
    name: 'AI',
    tagline: 'Para vender hablando y dejar que la IA mire tus números.',
    prices: {
      PEN: { monthly: 139, quarterly: 375, semiannual: 708, yearly: 1334 },
      USD: { monthly: 39.90, quarterly: 107.70, semiannual: 203.40, yearly: 383 },
    },
    tone: 'from-violet-500 to-fuchsia-600',
    badge: 'Con IA',
    /** Llega pronto (20-oct-2026): se muestra con sus funciones, pero no se puede pagar todavía. */
    comingSoon: true,
    limits: [
      ['∞', 'negocios'],
      ['∞', 'trabajadores'],
    ],
    features: [
      'Todo lo de Pro, sin límite de negocios ni trabajadores',
      { text: 'Ventas por nota de voz, sin límite', soon: true },
      { text: 'Pregúntale a tu negocio: cuánto vendiste, qué reponer, qué vence', soon: true },
      { text: 'Consejos de ofertas: qué producto, a cuánto y hasta cuándo', soon: true },
      { text: 'Promociones por WhatsApp a tus clientes de siempre', soon: true },
      { text: 'Análisis: lo que más vendes, lo lento y lo que vence', soon: true },
    ],
    cta: 'Empezar con AI',
  },
]

/** Filas de la tabla comparativa de /planes: [texto, basic, pro, ai]. true = ✓, string = texto. */
/**
 * Tabla comparativa de /planes. Celda: true / false / string / 'soon' (chip «Pronto»)
 * / { text, soon } (texto con chip).
 */
export const COMPARE = [
  ['Negocios',                                  '1',            'Hasta 3',  'Ilimitados'],
  ['Trabajadores',                              'Hasta 5',      'Hasta 20', 'Ilimitados'],
  ['Inventario, ventas, fiado y recepciones',   true, true, true],
  ['Cierre de caja y fondo de caja',            true, true, true],
  ['Cotizaciones, nota de pedido y pedidos al proveedor en PDF', true, true, true],
  ['Importar / exportar Excel',                 true, true, true],
  ['Reportes y análisis de clientes',           true, true, true],
  ['Permisos por trabajador',                   true, true, true],
  ['Lista «Para etiquetar» e impresión de etiquetas', true, true, true],
  ['Corregir una venta ya hecha, con historial', true, true, true],
  ['Estoky, tu asistente con IA (chat y voz)',  '10 preguntas al día', '40 preguntas al día', '300 preguntas al día'],
  ['Recepción con foto de la factura',          '5 lecturas al mes', '5 lecturas al día', '30 lecturas al día'],
  ['«Para mi contador»: comprobantes a Excel',  '20 lecturas al mes', '60 lecturas al mes', '200 lecturas al mes'],
  ['Carga de inventario con fotos',             true, true, true],
  ['Varios negocios en una cuenta, con resumen', false, true, true],
  ['Soporte prioritario por WhatsApp',          false, true, true],
  ['Apps para Android e iOS',                   'soon', 'soon', 'soon'],
  ['Boleta y factura electrónica SUNAT',        false, 'soon', 'soon'],
  ['Ventas por nota de voz',                    { text: '10 al mes', soon: true }, { text: '10 al mes', soon: true }, { text: 'Sin límite', soon: true }],
  ['Consejo de oferta con IA',                  { text: '1 por semana', soon: true }, { text: '1 por semana', soon: true }, { text: 'Todos los días', soon: true }],
  ['Promociones por WhatsApp a tus clientes',   false, false, 'soon'],
]

/**
 * Hueco para un texto del dueño sobre funciones nuevas (PLANS-SPEC.md, 25-oct-2026). Vacío = no se
 * ve; con texto, /planes y Ajustes › Tu plan lo muestran en una nota sobre las tarjetas. Va en
 * español; si se escribe aquí, añadir su traducción en i18n/dict/planLimits.js (en, it).
 */
export const PLANS_NEW_FEATURES_NOTE = 'Nuevo: Estoky, tu asistente con IA, y la lectura de facturas con una foto ya vienen en todos los planes.'

/** Planes que se pueden elegir al registrarse en la web (AI se ve con «Pronto»). `null` → el API pone PRO. */
export const REGISTER_DEFAULT_PLAN = 'PRO'

/** Ofertas vigentes: se muestran en la landing y en /planes. */
export const OFFERS = [
  {
    key: 'trial',
    icon: 'Sparkles',
    tone: 'from-amber-400 to-orange-500',
    title: 'Gratis hasta el {date}, sin tarjeta',
    desc: 'Creas tu cuenta en un minuto y usas todo Eazy Stock con tu negocio real, gratis, hasta el {date}. Recién entonces eliges tu plan; si no te ordena la tienda, no nos debes nada.',
    /** Cuando pasa la promo (regla post-promo, task 1018): {trial} gratis, sin tarjeta. */
    afterPromo: {
      title: '{trial} gratis, sin tarjeta',
      desc: 'Creas tu cuenta en un minuto y usas todo Eazy Stock con tu negocio real durante {trial}, sin tarjeta. Recién entonces eliges tu plan; si no te ordena la tienda, no nos debes nada.',
    },
  },
  {
    key: 'periods',
    icon: 'CalendarClock',
    tone: 'from-emerald-500 to-teal-600',
    title: 'Paga el trimestre o el año y ahorra',
    desc: 'Cualquier plan pagado por trimestre sale {q} % más barato y pagado por año, {y} % más barato, de una sola vez. Y siempre con la prueba gratis primero, sin tarjeta.',
  },
]

export const PLAN_FAQS = [
  ['¿Qué pasa cuando termine la prueba gratis?', 'Eliges tu plan y sigues donde estabas: no se borra nada. Si no eliges, tu cuenta queda en modo lectura hasta que decidas, con todos tus datos intactos.'],
  ['¿Hasta cuándo es gratis?', 'Hasta el {date}, para quien se registra antes de esa fecha. Después, cada cuenta nueva tiene {trial} gratis. La promo no pide tarjeta: la pones solo cuando decides seguir.'],
  ['¿Puedo cambiar de plan más adelante?', 'Sí, cuando quieras y desde Ajustes. Al subir de plan el cambio es inmediato. Al bajar, mantienes lo que tienes hasta el cierre del período y te avisamos si algo supera el límite del plan nuevo.'],
  ['Tengo dos tiendas, ¿necesito dos cuentas?', 'No. Con Pro o AI manejas todos tus negocios desde una sola cuenta y un solo panel; cada tienda tiene su stock, su caja y su gente por separado.'],
  ['¿Qué cuenta como trabajador?', 'Cada persona con su propio usuario: vendedores, almacenero, contador. El dueño no cuenta. Un trabajador dado de baja libera su lugar.'],
  ['¿La inteligencia artificial se paga aparte?', 'No. Estoky, la lectura de facturas con una foto, «Para mi contador» y la carga de inventario con fotos vienen en todos los planes y también en la prueba gratis. Lo que cambia es cuánto los usas: en Basic, 10 preguntas al día a Estoky, 5 facturas con foto al mes y 20 lecturas de comprobantes al mes; en Pro, 40 preguntas al día, 5 facturas con foto al día y 60 lecturas al mes.'],
  ['¿La IA registra ventas sola?', 'Nunca. Estoky deja la venta o la compra preparada y tú la confirmas en pantalla. Con las fotos es igual: te enseña lo que leyó, renglón por renglón, y nada entra a tu inventario hasta que lo revisas.'],
  ['¿Cómo se paga?', 'Con tarjeta desde Ajustes › Tu plan, de cuatro formas: mes a mes, cada 3 meses ({q} % menos), cada 6 meses ({s} % menos) o una vez al año ({y} % menos). Antes de pagar ves cuánto se cobra hoy y cuándo es el siguiente cobro, y puedes cambiar de forma de pago cuando quieras: lo que ya pagaste se descuenta. También por transferencia o billetera digital escribiéndonos por WhatsApp. Los precios están en soles para Perú y en dólares para los demás países.'],
  ['¿Cuándo llega el plan AI?', 'Pronto. Las funciones de inteligencia artificial están en desarrollo; mientras tanto eliges Basic o Pro y te pasas a AI cuando salga, sin perder nada y sin volver a empezar.'],
]

// ── Lo que todavía no está (Frank, 28-oct-2026) ──────────────────────────────
/**
 * «Son cosas que pondremos, pero ahora no están: que no lo vea la gente; poco a poco lo soltamos.» Con `false`, ninguna
 * pantalla pública ni del registro enseña lo que aún no existe: el plan AI («Llega pronto»), las funciones con
 * `soon: true` (apps, SUNAT, ventas por voz, consejos y promociones con IA), sus filas de la tabla, las preguntas de la
 * IA ni la sección «Lo que viene». Para soltar algo: quitarle `soon` cuando exista, o poner esto en `true` para
 * pre-anunciarlo todo. `PLANS` sigue completo para lo interno (nombres, panel del boss, un plan ya contratado).
 */
export const SHOW_UPCOMING = false

const isSoon = (v) => v === 'soon' || (v && typeof v === 'object' && v.soon)
const shownFeatures = (features = []) => features.filter((f) => !isSoon(f))

/** Los planes que se enseñan (sin el que «llega pronto») y, en cada uno, solo lo que ya existe. */
export const SHOWN_PLANS = SHOW_UPCOMING
  ? PLANS
  : PLANS.filter((p) => !p.comingSoon).map((p) => ({ ...p, features: shownFeatures(p.features) }))

/** La tabla comparativa con una columna por plan enseñado, sin filas de cosas que aún no están. */
export const SHOWN_COMPARE = SHOW_UPCOMING
  ? COMPARE
  : COMPARE
      .map(([label, ...vals]) => [label, ...vals.slice(0, SHOWN_PLANS.length)])
      .filter(([, ...vals]) => !vals.some(isSoon) && vals.some((v) => v !== false))

/** Preguntas de /planes sin las de la IA mientras no exista. */
const AI_FAQS = ['¿Cuándo llega el plan AI?']
export const SHOWN_PLAN_FAQS = SHOW_UPCOMING ? PLAN_FAQS : PLAN_FAQS
  .filter(([q]) => !AI_FAQS.includes(q))
  .map(([q, a]) => (q === '¿Tengo dos tiendas, ¿necesito dos cuentas?' || q === 'Tengo dos tiendas, ¿necesito dos cuentas?')
    ? [q, 'No. Con Pro manejas hasta 3 negocios desde una sola cuenta y un solo panel; cada tienda tiene su stock, su caja y su gente por separado.']
    : [q, a])
