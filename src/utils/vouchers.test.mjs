// «Para mi contador» (notas 300 y 301): nada se inventa, los avisos son los de la nota y «Tu Excel» se arma por piezas.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  addCustom, addPiece, buildConfirmBody, cellDoubt, cellText, cleanColumns, genericColumns, hasAccountant, missingColumns,
  moveColumn, newExtras, parseAmount, periodLabel, reviewSummary, rowWarnings, sampleRows, shiftPeriod, sparePieces,
  toggleColumn, toVoucherRows, whatsappLink,
} from './vouchers.js'

const seen = (over = {}) => ({
  ref: 1, docType: 'FACTURA', series: 'F001', number: '000482', issueDate: '2026-12-03', taxId: '20512345678',
  partyName: 'ADELTA S.A.C.', currency: 'PEN', exchangeRate: null, taxable: 100, tax: 18, otherCharges: null, total: 118,
  paymentMethod: null, notes: null, extras: {}, confidence: 'HIGH', photo: 1, source: 'DOCUMENT', supplier: null,
  alreadySaved: false, ...over,
})
const opts = { today: '2026-12-23', rucDigits: 11 }

test('la plantilla genérica: Fecha · Tipo · Serie y número · RUC · Proveedor o cliente · Base · IGV · Total', () => {
  assert.deepEqual(genericColumns().map((c) => c.title), ['Fecha', 'Tipo', 'Serie y número', 'RUC', 'Proveedor', 'Base', 'IGV', 'Total'])
  assert.equal(genericColumns(true)[4].title, 'Cliente')
  assert.deepEqual(sparePieces(genericColumns()).map((p) => p.title), ['Moneda', 'Tipo de cambio', 'Otros cargos', 'Forma de pago', 'Observaciones'])
})

test('las piezas se mueven, se apagan, se añaden y se limpian', () => {
  let cols = genericColumns()
  cols = moveColumn(cols, 7, 0)
  assert.equal(cols[0].key, 'TOTAL')
  assert.equal(moveColumn(cols, 0, 99), cols)
  cols = toggleColumn(cols, 'TAX_ID')
  assert.equal(cols.find((c) => c.key === 'TAX_ID').on, false)
  cols = addPiece(cols, 'PAYMENT_METHOD')
  cols = addPiece(cols, 'TAX_ID') // ya estaba: se enciende, no se repite
  assert.equal(cols.filter((c) => c.key === 'TAX_ID').length, 1)
  assert.equal(cols.find((c) => c.key === 'TAX_ID').on, true)
  cols = addCustom(cols, '  Centro   de costo ', 'a1')
  assert.equal(addCustom(cols, '   '), cols)
  cols = addPiece(cols, 'EXTRA:Guía de remisión')
  const clean = cleanColumns(cols.map((c) => (c.key === 'TOTAL' ? { ...c, title: '  ' } : c.key === 'CUSTOM:a1' ? { ...c, fixed: ' Tienda 1 ' } : c)))
  assert.equal(clean[0].title, 'Total')
  assert.equal(clean.find((c) => c.key === 'CUSTOM:a1').fixed, 'Tienda 1')
  assert.equal(clean.at(-1).title, 'Guía de remisión')
})

test('la vista previa pinta lo que saldría en la celda, vacío donde no hay dato', () => {
  const [a, b] = sampleRows()
  const by = (key, extra = {}) => ({ key, title: '', on: true, fixed: null, ...extra })
  assert.equal(cellText(by('DOC'), a), 'F001-000482')
  assert.equal(cellText(by('TYPE'), b), 'Boleta')
  assert.equal(cellText(by('TAXABLE'), b), '')
  assert.equal(cellText(by('TAX_ID'), b), '')
  assert.match(cellText(by('DATE'), a), /^03\/\d{2}\/\d{4}$/)
  assert.equal(cellText(by('CUSTOM:x', { fixed: 'Tienda 1' }), a), 'Tienda 1')
  assert.equal(cellText(by('EXTRA:guía'), { ...a, extras: { 'Guía': 'T001-9' } }), 'T001-9')
})

test('importes como se escriben', () => {
  assert.equal(parseAmount('1,250.00'), 1250)
  assert.equal(parseAmount('1.250,00'), 1250)
  assert.equal(parseAmount('45,5'), 45.5)
  assert.equal(parseAmount('S/ 118.00'), 118)
  assert.equal(parseAmount('0'), 0)
  assert.equal(parseAmount(''), null)
  assert.equal(parseAmount('abc'), null)
  assert.equal(parseAmount(null), null)
})

test('lo que no se leyó llega vacío y viaja null: nunca un cero inventado', () => {
  const [row] = toVoucherRows([seen({ taxable: null, tax: null, taxId: null, issueDate: null })])
  assert.equal(row.taxable, '')
  assert.equal(row.total, '118.00')
  const body = buildConfirmBody([row], '2026-12')
  assert.equal(body.period, '2026-12')
  assert.equal(body.items[0].taxable, null)
  assert.equal(body.items[0].tax, null)
  assert.equal(body.items[0].taxId, null)
  assert.equal(body.items[0].issueDate, null)
  assert.equal(body.items[0].total, 118)
})

test('los avisos de la nota 300', () => {
  const rows = toVoucherRows([
    seen(),
    seen({ ref: 2, number: '000483', total: 120 }),                       // base + IGV ≠ total
    seen({ ref: 3, number: '000484', taxId: '2051234567' }),              // RUC de 10 cifras
    seen({ ref: 4, number: '000485', issueDate: '2027-01-15' }),          // fecha futura
    seen({ ref: 5, number: '482', confidence: 'LOW' }),                   // repetido (000482 = 482)
    seen({ ref: 6, number: '000490', alreadySaved: true }),               // ya guardado de antes
    seen({ ref: 7, number: '000491', taxable: 100, tax: 18, otherCharges: 2, total: 120 }), // con otros cargos sí cuadra
  ])
  assert.deepEqual(rowWarnings(rows[0], rows, opts), ['DUPLICATE'])
  assert.deepEqual(rowWarnings(rows[1], rows, opts), ['SUM'])
  assert.deepEqual(rowWarnings(rows[2], rows, opts), ['RUC'])
  assert.deepEqual(rowWarnings(rows[3], rows, opts), ['DATE'])
  assert.deepEqual(rowWarnings(rows[4], rows, opts), ['DUPLICATE'])
  assert.deepEqual(rowWarnings(rows[5], rows, opts), ['SAVED'])
  assert.deepEqual(rowWarnings(rows[6], rows, opts), [])
  assert.equal(rows[5].skip, true) // lo ya guardado no se vuelve a guardar
  const summary = reviewSummary(rows, opts)
  assert.equal(summary.count, 6)
  assert.equal(summary.skipped, 1)
  assert.equal(summary.withWarnings, 5)
  assert.equal(buildConfirmBody(rows, '2026-12').items.length, 6)
  // sin país con RUC de 11, no se avisa del RUC
  assert.deepEqual(rowWarnings(rows[2], rows, { ...opts, rucDigits: null }), [])
})

test('amarillo: lo vacío y lo que Estoky leyó con dudas, hasta que el dueño lo toca', () => {
  const [ok, low] = toVoucherRows([seen({ paymentMethod: null }), seen({ ref: 2, confidence: 'LOW' })])
  assert.equal(cellDoubt(ok, 'total', ok.total), false)
  assert.equal(cellDoubt(ok, 'paymentMethod', ok.paymentMethod), true)
  assert.equal(cellDoubt(low, 'total', low.total), true)
  assert.equal(cellDoubt({ ...low, touched: { total: true } }, 'total', low.total), false)
})

test('una columna encendida y vacía en TODOS se pregunta; vacía sólo en algunos, no', () => {
  const rows = toVoucherRows([seen({ paymentMethod: null }), seen({ ref: 2, number: '9', paymentMethod: null, taxId: null })])
  const cols = addCustom(addPiece(addPiece(genericColumns(), 'PAYMENT_METHOD'), 'EXTRA:Placa'), 'Centro', 'c')
  assert.deepEqual(missingColumns(cols, rows).map((c) => c.key), ['PAYMENT_METHOD', 'EXTRA:Placa'])
  assert.deepEqual(missingColumns(toggleColumn(cols, 'PAYMENT_METHOD'), rows).map((c) => c.key), ['EXTRA:Placa'])
  rows[0].paymentMethod = 'Contado'
  rows[0].extras = { placa: 'ABC-123' }
  assert.deepEqual(missingColumns(cols, rows), [])
  assert.deepEqual(missingColumns(cols, []), [])
})

test('la nota de crédito resta en la suma', () => {
  const rows = toVoucherRows([seen(), seen({ ref: 2, number: '31', docType: 'NOTA_CREDITO', taxable: 20, tax: 3.6, total: 23.6 })])
  assert.equal(reviewSummary(rows, opts).total, 94.4)
})

test('un dato nuevo se ofrece una sola vez', () => {
  const cols = addPiece(genericColumns(), 'EXTRA:Guía de remisión')
  assert.deepEqual(newExtras(['Guía de remisión', 'Placa', 'Orden de compra'], cols, ['placa']), ['Orden de compra'])
})

test('meses y contacto del contador', () => {
  assert.equal(shiftPeriod('2026-12', 1), '2027-01')
  assert.equal(shiftPeriod('2026-01', -1), '2025-12')
  assert.equal(periodLabel('2026-12', 'es'), 'Diciembre de 2026')
  assert.equal(hasAccountant({ accountantPhone: '+51 999 111 222' }), true)
  assert.equal(hasAccountant({ accountantEmail: 'conta@estudio.pe' }), true)
  assert.equal(hasAccountant({ accountantName: 'Rosa' }), false)
  assert.equal(whatsappLink('+51 999 111 222', 'Hola'), 'https://wa.me/51999111222?text=Hola')
})
