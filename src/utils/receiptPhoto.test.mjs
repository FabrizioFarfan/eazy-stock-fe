import test from 'node:test'
import assert from 'node:assert/strict'
import { toReceiptRows, receiptSummary, newProductBody, buildReceiptDraft } from './receiptPhoto.js'

const cemento = { id: 'p1', name: 'Cemento Sol 42.5 kg', purchasePrice: 27 }
const clavo2 = { id: 'p2', name: 'Clavo 2 pulgadas', purchasePrice: 5 }
const clavo3 = { id: 'p3', name: 'Clavo 3 pulgadas', purchasePrice: 6 }
const lines = [
  { ref: 1, name: 'CEM SOL 42.5KG', code: null, quantity: 10, unit: 'unidad', unitCost: 28.5, confidence: 'HIGH', photo: 1, match: cemento, candidates: [] },
  { ref: 2, name: 'CLAVO', code: null, quantity: null, unit: 'kilo', unitCost: null, confidence: 'LOW', photo: 1, match: null, candidates: [clavo2, clavo3] },
  { ref: 3, name: 'Thinner acrílico galón', code: 'TH-1', quantity: 2, unit: 'caja', unitCost: 29.5, confidence: 'MEDIUM', photo: 2, match: null, candidates: [] },
]

test('líneas leídas → filas: reconocida, por elegir y nueva', () => {
  const rows = toReceiptRows(lines)
  assert.deepEqual(rows.map((r) => r.mode), ['match', 'pick', 'new'])
  assert.equal(rows[0].product.id, 'p1')
  assert.deepEqual([rows[0].qty, rows[0].cost], ['10', '28.5'])
  // la reconocida también se ofrece entre las opciones al pulsar «Cambiar»
  assert.deepEqual(rows[0].candidates.map((c) => c.id), ['p1'])
  assert.deepEqual(rows[1].candidates.map((c) => c.id), ['p2', 'p3'])
  assert.deepEqual([rows[1].qty, rows[1].cost, rows[1].unit], ['', '', 'kilo'])
  // una unidad que no existe pasa a «unidad»; el nombre del nuevo arranca con lo leído
  assert.deepEqual([rows[2].unit, rows[2].newName, rows[2].code], ['unidad', 'Thinner acrílico galón', 'TH-1'])
  assert.deepEqual(toReceiptRows(undefined), [])
})

test('resumen: no se sigue sin decir cuál es, sin cantidad o con números mal escritos', () => {
  const rows = toReceiptRows(lines)
  let s = receiptSummary(rows)
  assert.deepEqual(s.problems, { 2: 'PICK' })
  assert.equal(s.ok, false)
  assert.deepEqual([s.lines, s.toCreate, s.total], [3, 1, 344])
  // se elige el clavo de 2, pero falta la cantidad
  rows[1] = { ...rows[1], mode: 'match', product: clavo2 }
  assert.deepEqual(receiptSummary(rows).problems, { 2: 'QTY' })
  rows[1] = { ...rows[1], qty: '3,5', cost: 'abc' }
  assert.deepEqual(receiptSummary(rows).problems, { 2: 'COST' })
  // el costo puede ir vacío: se pone después en la recepción
  rows[1] = { ...rows[1], cost: '' }
  s = receiptSummary(rows)
  assert.equal(s.ok, true)
  assert.equal(s.total, 344)
  // saltar una línea la saca de la cuenta
  rows[2] = { ...rows[2], mode: 'skip' }
  assert.deepEqual([receiptSummary(rows).lines, receiptSummary(rows).toCreate, receiptSummary(rows).total], [2, 0, 285])
  // todo saltado: no hay nada que pasar
  assert.equal(receiptSummary(rows.map((r) => ({ ...r, mode: 'skip' }))).ok, false)
})

test('nuevos: hace falta nombre y no pueden repetirse', () => {
  const row = toReceiptRows([lines[2]])[0]
  assert.deepEqual(receiptSummary([{ ...row, newName: '   ' }]).problems, { 3: 'NAME' })
  assert.deepEqual(receiptSummary([row, { ...row, key: 9, newName: 'thinner  ACRÍLICO galón' }]).problems, { 9: 'DUPLICATE' })
  assert.deepEqual(newProductBody({ ...row, newName: '  Thinner   acrílico 1 gal ' }, 's1'), {
    name: 'Thinner acrílico 1 gal', unit: 'unidad', providerCode: 'TH-1', supplierId: 's1',
    purchasePrice: 29.5, salePrice: 0, priceIsVariable: true,
  })
  assert.equal(newProductBody({ ...row, cost: '', code: '' }, 's1').purchasePrice, 0)
  assert.equal(newProductBody({ ...row, cost: '', code: '' }, 's1').providerCode, undefined)
})

test('borrador de la recepción: líneas, total del documento y el mismo producto dos veces', () => {
  const rows = toReceiptRows(lines)
  rows[1] = { ...rows[1], mode: 'match', product: clavo2, qty: '4', cost: '' }
  rows[2] = { ...rows[2], mode: 'skip' }
  const supplier = { id: 's1', name: 'Adelta' }
  const draft = buildReceiptDraft({ supplier, rows, productOf: (r) => r.product, referenceDocument: ' F001-482 ', documentTotal: 305 })
  assert.deepEqual(draft.items.map((i) => [i.product.id, i.quantity, i.unitCost]), [['p1', 10, 28.5], ['p2', 4, 5]])
  // sin costo leído, queda el que ya tenía el producto
  assert.deepEqual([draft.totalAmount, draft.totalTouched, draft.referenceDocument, draft.supplier.id], [305, false, 'F001-482', 's1'])
  // el documento dice otro total (impuestos): se respeta y se marca para que la recepción enseñe la diferencia
  const taxed = buildReceiptDraft({ supplier, rows, productOf: (r) => r.product, referenceDocument: '', documentTotal: 359.9 })
  assert.deepEqual([taxed.totalAmount, taxed.totalTouched], [359.9, true])
  // sin total en el documento: la suma de las líneas
  assert.deepEqual([buildReceiptDraft({ supplier, rows, productOf: (r) => r.product }).totalAmount], [305])
  // el mismo producto en dos líneas se junta, con el costo promedio
  const twice = [rows[0], { ...rows[0], key: 7, qty: '10', cost: '30.5' }]
  const merged = buildReceiptDraft({ supplier, rows: twice, productOf: (r) => r.product })
  assert.deepEqual(merged.items.map((i) => [i.quantity, i.unitCost]), [[20, 29.5]])
})

// ── Nota 306 B (23-dic-2026): recepción con foto de la factura ──
import { rowState, stateCounts, invoiceBalance, splitDocument, voucherFromReceipt, aliasItems } from './receiptPhoto.js'

test('estados a la vista: seguro, revisa, no lo tengo', () => {
  const rows = toReceiptRows(lines)
  assert.deepEqual(rows.map(rowState), ['sure', 'review', 'missing'])
  assert.equal(rows[0].matchedBy, 'NAME')
  assert.equal(toReceiptRows([{ ...lines[0], matchedBy: 'ALIAS' }])[0].matchedBy, 'ALIAS')
  rows[1] = { ...rows[1], mode: 'match', product: clavo2 }
  rows[2] = { ...rows[2], mode: 'skip' }
  assert.deepEqual(stateCounts(rows), { sure: 2, review: 0, missing: 0, skip: 1 })
})

test('cuadre: con el total, con la base sin impuestos, falta o sobra', () => {
  assert.equal(invoiceBalance({ sum: 100, total: null }), null)
  assert.equal(invoiceBalance({ sum: 0, total: 118 }), null)
  assert.equal(invoiceBalance({ sum: 118.02, total: 118 }).state, 'ok')
  // las líneas van sin IGV y la factura trae la base aparte
  assert.deepEqual(invoiceBalance({ sum: 100, total: 118, subtotal: 100 }), { state: 'noTax', against: 'subtotal', diff: 0, tax: 18 })
  // sin base escrita pero con el impuesto: se deduce
  assert.equal(invoiceBalance({ sum: 100, total: 118, tax: 18 }).state, 'noTax')
  // se leyó un renglón de menos
  assert.deepEqual(invoiceBalance({ sum: 105.6, total: 118 }), { state: 'short', against: 'total', diff: 12.4 })
  assert.deepEqual(invoiceBalance({ sum: 87.6, total: 118, subtotal: 100 }), { state: 'short', against: 'subtotal', diff: 12.4 })
  // un renglón repetido
  assert.deepEqual(invoiceBalance({ sum: 130, total: 118 }), { state: 'over', against: 'total', diff: 12 })
})

test('serie y número, y el comprobante para el contador', () => {
  assert.deepEqual(splitDocument('F001-000482'), { series: 'F001', number: '000482' })
  assert.deepEqual(splitDocument('Factura N° E001-219'), { series: 'E001', number: '219' })
  assert.deepEqual(splitDocument('4471'), { series: null, number: '4471' })
  assert.deepEqual(splitDocument('  '), { series: null, number: null })
  const invoice = { supplierName: 'ADELTA S.A.C.', supplierTaxId: '20512345678', issueDate: '2026-12-20', total: 118, subtotal: 100, tax: 18 }
  const v = voucherFromReceipt({ invoice, supplier: { id: 's1', name: 'Adelta' }, referenceDocument: 'F001-000482', total: 118, paymentMode: 'CREDIT' })
  assert.deepEqual(v, { docType: 'FACTURA', series: 'F001', number: '000482', issueDate: '2026-12-20', taxId: '20512345678',
    partyName: 'ADELTA S.A.C.', taxable: 100, tax: 18, total: 118, paymentMethod: 'Crédito', supplierId: 's1' })
  // el dueño cambió el total: la base y el impuesto leídos ya no valen
  const changed = voucherFromReceipt({ invoice, supplier: { id: 's1', name: 'Adelta' }, referenceDocument: 'B002-15', total: 120, paymentMode: 'CASH' })
  assert.deepEqual([changed.docType, changed.taxable, changed.tax, changed.total, changed.paymentMethod], ['BOLETA', null, null, 120, 'Contado'])
})

test('el borrador lleva cómo venía escrito cada producto, y de ahí salen las equivalencias', () => {
  const rows = toReceiptRows(lines)
  rows[1] = { ...rows[1], mode: 'match', product: cemento, qty: '2', cost: '28.5' }
  rows[2] = { ...rows[2], mode: 'skip' }
  const draft = buildReceiptDraft({ supplier: { id: 's1' }, rows, productOf: (r) => r.product, referenceDocument: 'F001-1', documentTotal: 342, invoice: { total: 342 } })
  assert.deepEqual(draft.invoice, { total: 342 })
  assert.equal(draft.withInvoice, undefined)
  const factura = buildReceiptDraft({ supplier: { id: 's1' }, rows, productOf: (r) => r.product, invoice: { supplierTaxId: '20601234567', referenceDocument: 'F001-00048231' } })
  assert.equal(factura.withInvoice, true)
  assert.equal(buildReceiptDraft({ supplier: { id: 's1' }, rows, productOf: (r) => r.product, invoice: { supplierTaxId: '20601234567', referenceDocument: 'B001-12' } }).withInvoice, undefined)
  assert.equal(draft.items.length, 1)
  assert.deepEqual(draft.items[0].reads, [{ name: 'CEM SOL 42.5KG', code: '' }, { name: 'CLAVO', code: '' }])
  assert.deepEqual(aliasItems(draft.items), [
    { name: 'CEM SOL 42.5KG', code: null, productId: 'p1' }, { name: 'CLAVO', code: null, productId: 'p1' }])
  // el dueño cambió el producto en la recepción: la equivalencia apunta al que dejó
  assert.equal(aliasItems([{ product: clavo2, reads: draft.items[0].reads }])[0].productId, 'p2')
  assert.deepEqual(aliasItems([{ product: cemento }]), [])
})

// ── 24-dic-2026: el impuesto en los costos y «Lo aprendido» ──
import { taxFactor, addTax, removeTax, hasTax, sumNoTax, groupLearned } from './receiptPhoto.js'

test('impuesto: el factor sale del total y la base, y no se inventa', () => {
  assert.ok(Math.abs(taxFactor({ total: 118, subtotal: 100 }) - 1.18) < 1e-9)
  assert.ok(Math.abs(taxFactor({ total: 118, tax: 18 }) - 1.18) < 1e-9)
  assert.equal(taxFactor({ total: 118 }), null)
  assert.equal(taxFactor({ total: 118, subtotal: 118 }), null)
  assert.equal(taxFactor({ total: 300, subtotal: 100 }), null) // eso no es un impuesto
})

test('impuesto: sumar lleva los costos al total, volver los deja como en la factura', () => {
  const rows = toReceiptRows([
    { ref: 1, name: 'Cemento', quantity: 10, unitCost: 25.4237, match: { id: 'a', name: 'Cemento' } },
    { ref: 2, name: 'Clavo', quantity: 3, unitCost: 5, match: { id: 'b', name: 'Clavo' } },
    { ref: 3, name: 'Sin precio', quantity: 1, match: { id: 'c', name: 'X' } },
  ])
  const head = { total: 317.7, subtotal: 269.24 }
  assert.equal(invoiceBalance({ sum: receiptSummary(rows).total, ...head }).state, 'noTax')
  const withTax = addTax(rows, taxFactor(head))
  assert.equal(hasTax(withTax), true)
  assert.equal(withTax[0].costNoTax, '25.4237')
  assert.equal(withTax[2].cost, '') // sin costo leído, no se toca
  assert.equal(invoiceBalance({ sum: receiptSummary(withTax).total, ...head }).state, 'ok')
  assert.equal(sumNoTax(withTax), receiptSummary(rows).total)
  assert.deepEqual(addTax(withTax, 1.18), withTax) // no se suma dos veces
  const back = removeTax(withTax)
  assert.equal(hasTax(back), false)
  assert.deepEqual(back.map((r) => r.cost), rows.map((r) => r.cost))
  // un costo corregido a mano después de sumar ya no vuelve atrás
  const edited = withTax.map((r) => (r.key === 2 ? { ...r, cost: '6', costNoTax: undefined } : r))
  assert.equal(removeTax(edited)[1].cost, '6')
})

test('lo aprendido: por proveedor y con búsqueda', () => {
  const items = [
    { id: 1, supplierId: 's1', supplierName: 'Adelta', readName: 'OATEY CPVC 118ML', supplierCode: 'ot-118', productName: 'Pegamento CPVC' },
    { id: 2, supplierId: 's1', supplierName: 'Adelta', readName: 'CEM SOL 42.5', supplierCode: null, productName: 'Cemento Sol' },
    { id: 3, supplierId: 's2', supplierName: 'Hetesur', readName: 'CLAVO 2"', supplierCode: null, productName: 'Clavo 2 pulgadas' },
  ]
  assert.deepEqual(groupLearned(items).map((g) => [g.supplierName, g.items.length]), [['Adelta', 2], ['Hetesur', 1]])
  assert.deepEqual(groupLearned(items, 'cemento').map((g) => g.items.map((i) => i.id)), [[2]])
  assert.deepEqual(groupLearned(items, 'OT-118').map((g) => g.items.map((i) => i.id)), [[1]])
  assert.deepEqual(groupLearned(items, 'nada'), [])
})
