// «Recibir mercadería con fotos» (Frank, 22-nov-2026): la foto de la factura, la guía o el cuaderno → una recepción
// lista para revisar. Aquí vive la lógica de la revisión, sin React, para poder probarla.
import { parseNumber, PHOTO_UNITS } from './photoLoad.js'

/**
 * Qué se hace con cada línea leída:
 *   match → es este producto del catálogo
 *   pick  → hay parecidos pero ninguno claro: la persona tiene que decir cuál (o que es nuevo, o saltarla)
 *   new   → no está en el catálogo: se crea con este nombre
 *   skip  → no entra en la recepción
 */
export function toReceiptRows(lines = []) {
  return lines.map((l) => {
    const candidates = [...(l.match ? [l.match] : []), ...(l.candidates ?? [])]
    return {
      key: l.ref,
      readName: l.name ?? '',
      code: l.code ?? '',
      mode: l.match ? 'match' : candidates.length > 0 ? 'pick' : 'new',
      product: l.match ?? null,
      candidates,
      newName: l.name ?? '',
      unit: PHOTO_UNITS.includes(l.unit) ? l.unit : 'unidad',
      qty: l.quantity != null ? String(l.quantity) : '',
      cost: l.unitCost != null ? String(l.unitCost) : '',
      confidence: l.confidence ?? 'MEDIUM',
      photo: l.photo ?? 1,
      matchedBy: l.match ? (l.matchedBy ?? 'NAME') : null,
    }
  })
}

const round2 = (n) => Math.round(n * 100) / 100

/**
 * Nota 306 B: el estado de cada renglón, a la vista. 'sure' = sabemos cuál es (o el dueño ya lo dijo),
 * 'review' = hay 2–3 parecidos y falta elegir, 'missing' = no está en el catálogo (se crea ahí mismo), 'skip'.
 */
export function rowState(row) {
  if (row.mode === 'skip') return 'skip'
  if (row.mode === 'match') return 'sure'
  return row.mode === 'pick' ? 'review' : 'missing'
}

export function stateCounts(rows) {
  const out = { sure: 0, review: 0, missing: 0, skip: 0 }
  for (const r of rows) out[rowState(r)] += 1
  return out
}

/**
 * EL CUADRE (nota 306 B): la suma de los renglones contra lo que dice la factura.
 *   null                    → la factura no traía total (o no hay renglones): nada que comparar
 *   { state: 'ok' }         → cuadra con el total
 *   { state: 'noTax' }      → cuadra con la base sin impuestos: los costos leídos van SIN el impuesto
 *   { state: 'short', diff } → a la suma le falta `diff` para llegar a la factura (¿un renglón de menos?)
 *   { state: 'over', diff }  → la suma se pasa en `diff` (¿un renglón repetido o una cantidad mal leída?)
 * `against` dice con qué se comparó: 'total' o 'subtotal' (lo que quede más cerca).
 */
export function invoiceBalance({ sum, total, subtotal, tax }) {
  const t = Number(total)
  if (!(t > 0) || !(Number(sum) > 0)) return null
  let base = Number(subtotal)
  if (!(base > 0) && Number(tax) > 0 && Number(tax) < t) base = round2(t - Number(tax))
  const tolerance = Math.max(0.1, t * 0.0005)
  if (Math.abs(t - sum) <= tolerance) return { state: 'ok', against: 'total', diff: 0 }
  if (base > 0 && base < t && Math.abs(base - sum) <= tolerance) return { state: 'noTax', against: 'subtotal', diff: 0, tax: round2(t - base) }
  const useBase = base > 0 && base < t && Math.abs(base - sum) < Math.abs(t - sum)
  const target = useBase ? base : t
  const diff = round2(Math.abs(target - sum))
  return { state: sum < target ? 'short' : 'over', against: useBase ? 'subtotal' : 'total', diff }
}

/**
 * EL IMPUESTO EN LOS COSTOS (24-dic-2026). La factura electrónica trae el valor unitario SIN el impuesto, pero el
 * dueño paga el total: si el costo se queda sin impuesto, la ganancia de cada producto sale inflada (en Perú, 18 %).
 * Cuando el cuadre dice 'noTax', los costos se pueden llevar al precio que de verdad se pagó.
 *   taxFactor()   → por cuánto multiplicar (total ÷ base), o null si no aplica
 *   addTax()      → cada costo × factor (4 decimales); recuerda el leído en `costNoTax` para poder volver
 *   removeTax()   → vuelve a los costos como venían en la factura
 *   hasTax()      → si a estas filas ya se les sumó
 * Un costo que el dueño escribe a mano después de sumar se respeta: pierde su `costNoTax`.
 */
export function taxFactor({ total, subtotal, tax }) {
  const t = Number(total)
  let base = Number(subtotal)
  if (!(base > 0) && Number(tax) > 0 && Number(tax) < t) base = round2(t - Number(tax))
  if (!(t > 0) || !(base > 0) || base >= t) return null
  const factor = t / base
  // Más de 1.5 no es un impuesto: algo se leyó mal.
  return factor > 1.0005 && factor <= 1.5 ? factor : null
}

const round4 = (n) => Math.round(n * 10000) / 10000

export function addTax(rows, factor) {
  if (!(factor > 1)) return rows
  return rows.map((r) => {
    if (r.costNoTax != null) return r
    const cost = parseNumber(r.cost)
    if (cost == null || cost <= 0) return r
    return { ...r, costNoTax: r.cost, cost: String(round4(cost * factor)) }
  })
}

export function removeTax(rows) {
  return rows.map((r) => {
    if (r.costNoTax == null) return r
    const { costNoTax, ...rest } = r
    return { ...rest, cost: costNoTax }
  })
}

export const hasTax = (rows) => rows.some((r) => r.costNoTax != null)

/** La suma de las filas como venían en la factura (antes de sumar el impuesto): para saber si cuadraba con la base. */
export function sumNoTax(rows) {
  let total = 0
  for (const r of rows) {
    if (r.mode === 'skip') continue
    const qty = parseNumber(r.qty)
    const cost = (r.costNoTax ?? r.cost).trim() === '' ? 0 : parseNumber(r.costNoTax ?? r.cost)
    if (qty != null && cost != null) total += qty * cost
  }
  return round2(total)
}

/** «Lo aprendido», agrupado por proveedor y filtrado por lo que se busca (en lo escrito, el código o el producto). */
export function groupLearned(items = [], query = '') {
  const q = query.trim().toLowerCase()
  const groups = new Map()
  for (const a of items) {
    if (q && ![a.readName, a.supplierCode, a.productName, a.supplierName].some((v) => (v ?? '').toLowerCase().includes(q))) continue
    if (!groups.has(a.supplierId)) groups.set(a.supplierId, { supplierId: a.supplierId, supplierName: a.supplierName, items: [] })
    groups.get(a.supplierId).items.push(a)
  }
  return [...groups.values()]
}

/** «F001-000482» → { series: 'F001', number: '000482' }; sin guion, todo es el número. */
export function splitDocument(reference) {
  const ref = (reference ?? '').trim().replace(/^(factura|boleta|fact\.?|bol\.?)\s*(n[°ºo.]*)?\s*/i, '')
  if (!ref) return { series: null, number: null }
  const cut = ref.lastIndexOf('-')
  if (cut > 0 && cut < ref.length - 1) return { series: ref.slice(0, cut).trim().slice(0, 20), number: ref.slice(cut + 1).trim().slice(0, 30) }
  return { series: null, number: ref.slice(0, 30) }
}

/**
 * El comprobante para «Para mi contador» con los datos de la recepción que se acaba de registrar. `invoice` = lo que
 * decía el documento; la referencia y el total son los que dejó el dueño en la recepción.
 */
export function voucherFromReceipt({ invoice, supplier, referenceDocument, total, paymentMode }) {
  const { series, number } = splitDocument(referenceDocument)
  const first = (series ?? '').charAt(0).toUpperCase()
  const subtotal = Number(invoice?.subtotal) > 0 ? Number(invoice.subtotal) : null
  const tax = Number(invoice?.tax) >= 0 && invoice?.tax != null ? Number(invoice.tax) : null
  const sameTotal = invoice?.total != null && Math.abs(Number(invoice.total) - Number(total)) < 0.01
  return {
    docType: first === 'F' || first === 'E' ? 'FACTURA' : first === 'B' ? 'BOLETA' : null,
    series,
    number,
    issueDate: invoice?.issueDate ?? null,
    taxId: invoice?.supplierTaxId ?? supplier?.ruc ?? null,
    partyName: invoice?.supplierName ?? supplier?.name ?? null,
    // La base y el impuesto sólo valen si el total que quedó es el de la factura.
    taxable: sameTotal ? subtotal : null,
    tax: sameTotal ? tax : null,
    total: Number(total) > 0 ? round2(Number(total)) : null,
    paymentMethod: paymentMode === 'CREDIT' ? 'Crédito' : 'Contado',
    supplierId: supplier?.id ?? null,
  }
}

/** Las equivalencias que se guardan al registrar: cómo llamó el proveedor a cada producto que quedó en la recepción. */
export function aliasItems(items = []) {
  const out = []
  for (const i of items) {
    for (const r of i.reads ?? []) {
      if ((r.name ?? '').trim() && i.product?.id) out.push({ name: r.name, code: r.code || null, productId: i.product.id })
    }
  }
  return out
}

/**
 * Qué va a pasar y qué falta. `problems` = { [key]: 'PICK' | 'NAME' | 'QTY' | 'COST' | 'DUPLICATE' }:
 * falta decir cuál es, falta el nombre del nuevo, la cantidad no es un número mayor que cero, el costo no es un
 * número, o dos productos nuevos se llaman igual. El costo puede ir vacío: se pone después, en la recepción.
 */
export function receiptSummary(rows) {
  const problems = {}
  let lines = 0
  let toCreate = 0
  let total = 0
  const newNames = new Set()
  for (const r of rows) {
    if (r.mode === 'skip') continue
    lines += 1
    const qty = parseNumber(r.qty)
    const cost = r.cost.trim() === '' ? 0 : parseNumber(r.cost)
    if (r.mode === 'pick') problems[r.key] = 'PICK'
    else if (r.mode === 'new' && r.newName.replace(/\s+/g, '') === '') problems[r.key] = 'NAME'
    else if (r.mode === 'new' && newNames.has(r.newName.replace(/\s+/g, '').toLowerCase())) problems[r.key] = 'DUPLICATE'
    else if (qty == null || qty <= 0) problems[r.key] = 'QTY'
    else if (cost == null) problems[r.key] = 'COST'
    if (r.mode === 'new') {
      toCreate += 1
      newNames.add(r.newName.replace(/\s+/g, '').toLowerCase())
    }
    if (qty != null && cost != null) total += qty * cost
  }
  return { lines, toCreate, total: round2(total), problems, ok: lines > 0 && Object.keys(problems).length === 0 }
}

/** El cuerpo de POST /products para una línea nueva. El precio de venta se pone después: nace con «Precio variable». */
export function newProductBody(row, supplierId) {
  const cost = parseNumber(row.cost)
  return {
    name: row.newName.replace(/\s+/g, ' ').trim(),
    unit: row.unit,
    providerCode: row.code.trim() || undefined,
    supplierId,
    purchasePrice: cost != null && cost > 0 ? cost : 0,
    salePrice: 0,
    priceIsVariable: true,
  }
}

/**
 * El borrador que abre «Nueva recepción» ya llena. `productOf(row)` da el producto de cada línea (el del catálogo o
 * el recién creado). El mismo producto en dos líneas se junta: suma la cantidad y el costo queda como promedio.
 * Si el documento traía un total distinto de la suma de las líneas (impuestos, flete), se respeta el del documento
 * y la pantalla de la recepción enseña la diferencia.
 */
export function buildReceiptDraft({ supplier, rows, productOf, referenceDocument, documentTotal, invoice = null }) {
  const items = []
  const byId = new Map()
  for (const r of rows) {
    if (r.mode === 'skip') continue
    const product = productOf(r)
    if (!product) continue
    const quantity = parseNumber(r.qty) ?? 0
    const unitCost = r.cost.trim() === '' ? Number(product.purchasePrice ?? 0) : (parseNumber(r.cost) ?? 0)
    const seen = byId.get(product.id)
    if (seen) {
      const totalQty = seen.quantity + quantity
      seen.unitCost = totalQty > 0 ? (seen.unitCost * seen.quantity + unitCost * quantity) / totalQty : seen.unitCost
      seen.quantity = totalQty
      if (r.readName) seen.reads.push({ name: r.readName, code: r.code || '' })
    } else {
      // `reads`: cómo venía escrito en la factura; al registrar se guarda como equivalencia de ese proveedor.
      const item = { product, quantity, unitCost, reads: r.readName ? [{ name: r.readName, code: r.code || '' }] : [] }
      byId.set(product.id, item)
      items.push(item)
    }
  }
  const sum = round2(items.reduce((acc, i) => acc + i.quantity * i.unitCost, 0))
  const docTotal = documentTotal != null && Number(documentTotal) > 0 ? round2(Number(documentTotal)) : null
  const differs = docTotal != null && Math.abs(docTotal - sum) >= 0.01
  return {
    supplier,
    items,
    paymentMode: 'CASH',
    totalAmount: differs ? docTotal : (sum > 0 ? sum : null),
    totalTouched: differs,
    referenceDocument: (referenceDocument ?? '').trim(),
    notes: '',
    ...(invoice ? { invoice } : {}),
    // Una factura (serie F o E) con su RUC: la compra «vino con factura». El dueño lo puede desmarcar.
    ...(invoice?.supplierTaxId && /^\s*[FE][A-Z0-9]{2,3}\s*-/i.test(invoice.referenceDocument ?? '') ? { withInvoice: true } : {}),
  }
}
