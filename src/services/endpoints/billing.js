import api from '../api'

/**
 * Pago con tarjeta vía Stripe (M2, 15-oct-2026). Solo si `stripeEnabled` en
 * GET /me/subscription (la cuenta Stripe es la de Fabrizio / Eazy Life).
 */
export const billingApi = {
  // { plan: 'BASIC'|'PRO', interval: 'MONTHLY'|'QUARTERLY'|'YEARLY', keep?: { businessIds, employeeIds } }
  // → { url } (Stripe Checkout; AI llega pronto). Bajar de plan con needsSelection sin keep →
  // 400 KEEP_SELECTION_REQUIRED; keep fuera de los límites → 400 KEEP_SELECTION_INVALID (API 1.16.0).
  // API 1.17.0 (STRIPE-SPEC.md): en prueba vigente es Checkout en modo setup (guarda la tarjeta,
  // no cobra hasta trialEndsAt) y acepta `promotionCode` (400 PROMO_CODE_INVALID); sin prueba
  // cobra hoy. Con suscripción de Stripe activa → 409 (usar changePlan).
  checkout: (data) => api.post('/billing/checkout', data),
  // 7-nov-2026: documento fiscal antes de pagar. Checkout sin él → 409 TAX_ID_REQUIRED_TO_PAY.
  setTaxId: (taxId) => api.put('/billing/tax-id', { taxId }),
  // { plan, interval, keep? } → cambia el plan pagando (prorrateo: se cobra o abona la diferencia
  // hoy; 402 PAYMENT_FAILED si el cobro falla y no cambia nada) o, con tarjeta guardada en la
  // prueba, el precio del primer cobro (sin cobrar). Mismas reglas de keep. Sin nada en Stripe → 409.
  changePlan: (data) => api.post('/billing/change-plan', data),
  // API 1.39.0 (nota 274): lo que ESTA cuenta paga en cada plan y período (precio especial o cupón ya
  // aplicados): { currency, currentPlan, currentInterval, paysByCard, cardOnFile, trial, specialPlan, couponName,
  //   plans: [{ plan, special, options: [{ interval, months, listTotal, total, perMonth, savingsYear, special,
  //   couponApplied, chargeAt, renewsAt }] }] }. El botón enseña `total` y Stripe cobra ese mismo importe.
  options: () => api.get('/billing/options'),
  // Ya pagando: qué pasa hoy si cambia → { newTotal, dueToday, creditUnused, chargeAt, renewsAt, chargesNow }
  // (dueToday / creditUnused en null si Stripe no lo pudo calcular).
  changePreview: (plan, interval) => api.get('/billing/change-preview', { params: { plan, interval } }),
  // Al volver de Stripe (?session_id=): { status: 'PAID'|'CARD_SAVED'|'PENDING', plan, interval, amount, currency,
  //   receiptUrl, nextChargeAt }
  checkoutResult: (sessionId) => api.get('/billing/checkout-result', { params: { sessionId } }),
  // → { url } (portal del cliente: tarjeta, facturas, cancelar)
  portal:   () => api.post('/billing/portal'),
}
