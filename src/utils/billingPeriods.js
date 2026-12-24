// Pagar por período (nota 274, William, 9-dic-2026). Lógica pura (sin imports; se prueba con node --test):
// cómo se llama cada período en simple, qué dice el botón y qué dice la línea de estado de «Tu plan».
// Los importes de una cuenta vienen SIEMPRE del API (GET /billing/options): aquí no se calcula lo que se cobra.

/** Nombres en simple, en el orden en que se enseñan las tarjetas. */
export const PERIOD_INFO = [
  { interval: 'MONTHLY',    months: 1,  name: 'Mes a mes',       every: 'cada mes',        payOnce: 'mes a mes' },
  { interval: 'QUARTERLY',  months: 3,  name: 'Cada 3 meses',    every: 'cada 3 meses',    payOnce: 'cada 3 meses' },
  { interval: 'SEMIANNUAL', months: 6,  name: 'Cada 6 meses',    every: 'cada 6 meses',    payOnce: 'cada 6 meses' },
  { interval: 'YEARLY',     months: 12, name: 'Una vez al año',  every: 'una vez al año',  payOnce: 'una vez al año' },
]

export function periodInfo(interval) {
  const key = String(interval ?? '').toUpperCase()
  return PERIOD_INFO.find((p) => p.interval === key) ?? PERIOD_INFO[0]
}

const SYMBOL = { PEN: 'S/', USD: 'US$' }

/** «S/ 191.00» · «US$ 9.90»: en lo que se paga, SIEMPRE con dos decimales (igual que el recibo de Stripe). */
export function money2(amount, currency = 'PEN') {
  const symbol = SYMBOL[currency] ?? SYMBOL.USD
  const n = Number(amount)
  if (amount == null || Number.isNaN(n)) return `${symbol} —`
  const [int, dec] = n.toFixed(2).split('.')
  return `${symbol} ${int.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${dec}`
}

/** La opción (período) de un plan dentro de la respuesta de /billing/options; null si no está. */
export function optionOf(options, plan, interval) {
  const p = (options?.plans ?? []).find((x) => String(x.plan).toUpperCase() === String(plan).toUpperCase())
  return p?.options?.find((o) => o.interval === String(interval).toUpperCase()) ?? null
}

export function planOptions(options, plan) {
  return (options?.plans ?? []).find((x) => String(x.plan).toUpperCase() === String(plan).toUpperCase()) ?? null
}

/** La opción que más ahorra al año (para la etiqueta «La que más ahorra»); null si ninguna ahorra. */
export function bestSaving(planOpts) {
  let best = null
  for (const o of planOpts?.options ?? []) {
    if (o.savingsYear != null && Number(o.savingsYear) > 0 && (!best || Number(o.savingsYear) > Number(best.savingsYear))) best = o
  }
  return best
}

/**
 * Las cuatro opciones con los precios de LISTA de un plan de la web pública (plans.js), con la misma forma que
 * las del API: para /planes, donde no hay cuenta.
 */
export function listOptions(prices) {
  if (!prices) return []
  const monthly = Number(prices.monthly)
  const key = { MONTHLY: 'monthly', QUARTERLY: 'quarterly', SEMIANNUAL: 'semiannual', YEARLY: 'yearly' }
  return PERIOD_INFO.filter((p) => prices[key[p.interval]] != null).map((p) => {
    const total = Number(prices[key[p.interval]])
    const savings = Math.round((monthly * 12 - total * (12 / p.months)) * 100) / 100
    return {
      interval: p.interval, months: p.months, listTotal: total, total,
      perMonth: Math.round((total / p.months) * 100) / 100,
      savingsYear: savings > 0 ? savings : null, special: false, couponApplied: false, chargeAt: null, renewsAt: null,
    }
  })
}

/**
 * Qué dice el botón: { key, vars } para t(). Lo que enseña es EXACTAMENTE `option.total`.
 *  - 'pay':    «Pagar S/ 191.00 · una vez al año»
 *  - 'setup':  «Guardar tarjeta · S/ 191.00 una vez al año»
 *  - 'change': «Cambiar a pagar una vez al año»
 */
export function payButton(mode, option, currency, t = (s) => s) {
  const info = periodInfo(option?.interval)
  const total = money2(option?.total, currency)
  if (mode === 'change') return { key: 'Cambiar a pagar {period}', vars: { period: t(info.payOnce) } }
  if (mode === 'setup') return { key: 'Guardar tarjeta · {total} {period}', vars: { total, period: t(info.payOnce) } }
  return { key: 'Pagar {total} · {period}', vars: { total, period: t(info.payOnce) } }
}

/**
 * La línea de estado de arriba de «Tu plan», en simple: { key, vars, tone, needsPayment }.
 * `needsPayment` = todavía no ha puesto cómo pagar (para el aviso discreto del menú).
 */
export function statusLine(sub, planName, formatDate = (d) => d) {
  if (!sub) return null
  const plan = planName ?? sub.plan
  const paysByCard = !!sub.stripeSubscriptionId && !['CANCELED', 'EXPIRED'].includes(sub.status)
  const every = periodInfo(sub.interval).every
  if (sub.status === 'EXPIRED' || sub.status === 'CANCELED') {
    return { key: 'Tu plan {plan} está en pausa: elige cómo pagar para volver a vender.', vars: { plan }, tone: 'red', needsPayment: true }
  }
  if (sub.status === 'PAST_DUE') {
    return { key: 'No pudimos cobrar tu plan {plan}. Revisa tu forma de pago para no quedarte en solo lectura.', vars: { plan }, tone: 'amber', needsPayment: true }
  }
  if (paysByCard) {
    return {
      key: sub.paidUntil ? 'Estás en el plan {plan} y pagas {every}. Próximo cobro: {date}.' : 'Estás en el plan {plan} y pagas {every}.',
      vars: { plan, every, date: formatDate(sub.paidUntil) }, tone: 'emerald', needsPayment: false, everyKey: every,
    }
  }
  if (sub.cardOnFile) {
    return {
      key: 'Estás probando el plan {plan}. Tu tarjeta ya está guardada: el primer cobro es el {date}.',
      vars: { plan, date: formatDate(sub.firstChargeAt ?? sub.trialEndsAt) }, tone: 'emerald', needsPayment: false,
    }
  }
  if (sub.status === 'TRIAL') {
    return {
      key: 'Estás probando el plan {plan} gratis hasta el {date}. Aún no has puesto tu forma de pago.',
      vars: { plan, date: formatDate(sub.trialEndsAt) }, tone: 'blue', needsPayment: true,
    }
  }
  if (sub.paidUntil) {
    return { key: 'Estás en el plan {plan}, pagado hasta el {date}.', vars: { plan, date: formatDate(sub.paidUntil) }, tone: 'emerald', needsPayment: false }
  }
  return { key: 'Estás en el plan {plan}. Aún no has puesto tu forma de pago.', vars: { plan }, tone: 'blue', needsPayment: true }
}

/** ¿Se enseña el aviso discreto «Elige cómo pagar y ahorra hasta 20 %»? Solo al dueño, con Stripe, sin forma de pago. */
export function showPayNudge(sub, role) {
  if (role !== 'OWNER' || !sub?.stripeEnabled) return false
  if (sub.hasPaymentMethod || sub.cardOnFile || sub.stripeSubscriptionId) return false
  if (sub.status === 'ACTIVE' && sub.paidUntil) return false   // ya pagó a mano (transferencia)
  return sub.status === 'TRIAL' || sub.status === 'ACTIVE'
}

/**
 * Panel de plataforma (Frank, 24-dic-2026: «no veo si William puso o no su tarjeta, si paga mensual o cada 3 meses»).
 * Cómo paga una cuenta, sacado de su suscripción:
 *  - 'card':   suscripción de Stripe viva → tarjeta puesta y cobro automático; `date` = próximo cobro.
 *  - 'saved':  tarjeta guardada durante la prueba; `date` = primer cobro.
 *  - 'manual': sin tarjeta, pero con un pago anotado a mano; `date` = pagado hasta.
 *  - 'none':   sin tarjeta y sin ningún pago.
 * `period` = nombre del período elegido (null si aún no eligió).
 */
export function payState(sub) {
  if (!sub) return { kind: 'none', period: null, date: null }
  const period = sub.interval ? periodInfo(sub.interval).name : null
  if (sub.stripeSubscriptionId && sub.status !== 'CANCELED') return { kind: 'card', period, date: sub.paidUntil ?? null }
  if (sub.cardOnFile) return { kind: 'saved', period, date: sub.firstChargeAt ?? sub.trialEndsAt ?? null }
  if (sub.paidUntil) return { kind: 'manual', period, date: sub.paidUntil }
  return { kind: 'none', period, date: null }
}
