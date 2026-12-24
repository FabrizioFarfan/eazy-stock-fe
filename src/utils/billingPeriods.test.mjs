import test from 'node:test'
import assert from 'node:assert/strict'
import { periodInfo, money2, optionOf, bestSaving, listOptions, payButton, statusLine, showPayNudge, payState } from './billingPeriods.js'

const WILLIAM = { plans: [{ plan: 'PRO', special: true, options: [
  { interval: 'MONTHLY', months: 1, listTotal: 63.9, total: 19.9, perMonth: 19.9, savingsYear: null, special: true },
  { interval: 'QUARTERLY', months: 3, listTotal: 172.9, total: 53.7, perMonth: 17.9, savingsYear: 24, special: true },
  { interval: 'SEMIANNUAL', months: 6, listTotal: 325.9, total: 101.5, perMonth: 16.92, savingsYear: 35.8, special: true },
  { interval: 'YEARLY', months: 12, listTotal: 613.9, total: 191, perMonth: 15.92, savingsYear: 47.8, special: true },
] }] }

test('los cuatro períodos tienen nombre en simple', () => {
  assert.equal(periodInfo('MONTHLY').name, 'Mes a mes')
  assert.equal(periodInfo('quarterly').name, 'Cada 3 meses')
  assert.equal(periodInfo('SEMIANNUAL').name, 'Cada 6 meses')
  assert.equal(periodInfo('YEARLY').name, 'Una vez al año')
  assert.equal(periodInfo(null).interval, 'MONTHLY')
})

test('el dinero que se paga va siempre con dos decimales', () => {
  assert.equal(money2(191, 'PEN'), 'S/ 191.00')
  assert.equal(money2(19.9, 'PEN'), 'S/ 19.90')
  assert.equal(money2(1334, 'PEN'), 'S/ 1,334.00')
  assert.equal(money2(9.9, 'USD'), 'US$ 9.90')
  assert.equal(money2(null, 'PEN'), 'S/ —')
})

test('el botón dice exactamente lo que cobra Stripe', () => {
  const yearly = optionOf(WILLIAM, 'pro', 'YEARLY')
  const b = payButton('pay', yearly, 'PEN')
  assert.equal(b.key.replace('{total}', b.vars.total).replace('{period}', b.vars.period), 'Pagar S/ 191.00 · una vez al año')
  const q = payButton('pay', optionOf(WILLIAM, 'PRO', 'QUARTERLY'), 'PEN')
  assert.equal(q.vars.total, 'S/ 53.70')
  assert.equal(payButton('change', yearly, 'PEN').key, 'Cambiar a pagar {period}')
  assert.equal(payButton('setup', yearly, 'PEN').vars.total, 'S/ 191.00')
})

test('la que más ahorra es la anual', () => {
  assert.equal(bestSaving(WILLIAM.plans[0]).interval, 'YEARLY')
  assert.equal(bestSaving({ options: [{ interval: 'MONTHLY', savingsYear: null }] }), null)
})

test('precios de lista de la web: mismas cuentas que el API', () => {
  const o = listOptions({ monthly: 63.9, quarterly: 172.9, semiannual: 325.9, yearly: 613.9 })
  assert.deepEqual(o.map((x) => x.interval), ['MONTHLY', 'QUARTERLY', 'SEMIANNUAL', 'YEARLY'])
  assert.deepEqual(o.map((x) => x.savingsYear), [null, 75.2, 115, 152.9])
  assert.equal(o[3].perMonth, 51.16)
  assert.equal(listOptions({ monthly: 29.9, quarterly: 80.9, yearly: 286.9 }).length, 3)
})

test('línea de estado en simple', () => {
  const noPay = statusLine({ plan: 'PRO', status: 'ACTIVE' }, 'Pro')
  assert.equal(noPay.key, 'Estás en el plan {plan}. Aún no has puesto tu forma de pago.')
  assert.equal(noPay.needsPayment, true)
  const card = statusLine({ plan: 'PRO', status: 'ACTIVE', stripeSubscriptionId: 'sub_1', interval: 'YEARLY', paidUntil: '2027-12-15T10:00:00' }, 'Pro', () => '15 dic 2027')
  assert.equal(card.needsPayment, false)
  assert.equal(card.vars.every, 'una vez al año')
  assert.equal(card.vars.date, '15 dic 2027')
  assert.equal(statusLine({ plan: 'BASIC', status: 'TRIAL', trialEndsAt: '2026-12-15' }, 'Basic').needsPayment, true)
  assert.equal(statusLine({ plan: 'BASIC', status: 'TRIAL', cardOnFile: true }, 'Basic').needsPayment, false)
  assert.equal(statusLine({ plan: 'BASIC', status: 'EXPIRED' }, 'Basic').tone, 'red')
  assert.equal(statusLine({ plan: 'BASIC', status: 'ACTIVE', paidUntil: '2027-01-01' }, 'Basic').needsPayment, false)
  assert.equal(statusLine(null), null)
})

test('el aviso del menú solo sale al dueño sin forma de pago', () => {
  assert.equal(showPayNudge({ stripeEnabled: true, status: 'ACTIVE' }, 'OWNER'), true)
  assert.equal(showPayNudge({ stripeEnabled: true, status: 'TRIAL' }, 'OWNER'), true)
  assert.equal(showPayNudge({ stripeEnabled: true, status: 'ACTIVE' }, 'EMPLOYEE'), false)
  assert.equal(showPayNudge({ stripeEnabled: false, status: 'ACTIVE' }, 'OWNER'), false)
  assert.equal(showPayNudge({ stripeEnabled: true, status: 'ACTIVE', hasPaymentMethod: true }, 'OWNER'), false)
  assert.equal(showPayNudge({ stripeEnabled: true, status: 'ACTIVE', paidUntil: '2027-01-01' }, 'OWNER'), false)
  assert.equal(showPayNudge({ stripeEnabled: true, status: 'EXPIRED' }, 'OWNER'), false)
  assert.equal(showPayNudge(null, 'OWNER'), false)
})

test('payState: cómo paga cada cuenta en el panel de plataforma', () => {
  assert.deepEqual(payState({ status: 'ACTIVE', plan: 'PRO' }), { kind: 'none', period: null, date: null })   // William hoy
  assert.deepEqual(payState({ status: 'ACTIVE', stripeSubscriptionId: 'sub_1', interval: 'QUARTERLY', paidUntil: '2027-03-15' }), { kind: 'card', period: 'Cada 3 meses', date: '2027-03-15' })
  assert.deepEqual(payState({ status: 'TRIAL', cardOnFile: true, interval: 'MONTHLY', firstChargeAt: '2027-01-15' }), { kind: 'saved', period: 'Mes a mes', date: '2027-01-15' })
  assert.deepEqual(payState({ status: 'ACTIVE', paidUntil: '2027-01-31' }), { kind: 'manual', period: null, date: '2027-01-31' })
  assert.equal(payState({ status: 'CANCELED', stripeSubscriptionId: 'sub_1' }).kind, 'none')
  assert.equal(payState(null).kind, 'none')
})
