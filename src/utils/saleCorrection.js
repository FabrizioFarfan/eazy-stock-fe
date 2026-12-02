// CORREGIR UNA VENTA YA HECHA (William, 2-dic-2026: puso el descuento en «porcentaje» queriendo «monto fijo»).
// Lógica pura, con tests: el descuento como lo calcula el servidor, la venta vuelta carrito para editarla con las
// mismas pantallas de Nueva venta, lo que viaja al API y el resumen de cambios que se confirma antes de guardar.
import { soldAs, soldInSaleUnit } from './saleUnits.js'

const num = (v) => {
  const n = Number(String(v ?? '').replace(',', '.'))
  return Number.isFinite(n) ? n : 0
}
const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100
const same = (a, b) => Math.abs(num(a) - num(b)) < 0.0000005

/** Lo que se descuenta, igual que el servidor: porcentaje (tope 100) o monto fijo (tope el subtotal), a centavos. */
export function discountAmountOf(type, value, subtotal) {
  const v = num(value)
  const sub = num(subtotal)
  if (!type || v <= 0 || sub <= 0) return 0
  return type === 'PERCENTAGE' ? round2(sub * Math.min(v, 100) / 100) : round2(Math.min(v, sub))
}

/** El total con ese descuento. */
export const totalWithDiscount = (subtotal, type, value) => round2(Math.max(0, num(subtotal) - discountAmountOf(type, value, subtotal)))

/** ¿Es otro descuento? (sin descuento = sin tipo o valor 0). */
export function discountChanged(sale, type, value) {
  const had = num(sale?.discountValue) > 0 && !!sale?.discountType
  const has = num(value) > 0 && !!type
  if (!had || !has) return had !== has
  return sale.discountType !== type || !same(sale.discountValue, value)
}

/** Cómo se arregla la diferencia: nada, al fiado (deuda), cobrar más o devolver. */
export function settlementOf(sale, difference) {
  const d = round2(num(difference))
  if (d === 0) return 'NONE'
  if (sale?.onCredit) return 'DEBT'
  return d > 0 ? 'COLLECT' : 'REFUND'
}

/** Id de la forma de venta «de entonces» cuando el producto ya no la tiene (se enseña, no se manda). */
export const keptUnitId = (saleItemId) => `kept:${saleItemId}`
export const isKeptUnit = (saleUnitId) => typeof saleUnitId === 'string' && saleUnitId.startsWith('kept:')

/**
 * La venta vuelta carrito. Cada producto llega con el stock de HOY más lo que esta venta ya se llevó (también por
 * lote): así los topes de cantidad de Nueva venta valen tal cual («puedes llevar hasta lo que hay + lo tuyo»).
 * `productsById[id]` = el producto como lo da el API hoy; si falta (borrado), la línea queda fija (`locked`).
 */
export function cartFromSale(sale, productsById = {}) {
  const items = sale?.items ?? []
  const taken = {}       // productId → unidades que se llevó la venta
  const takenByLot = {}  // productId → { lotId|'' → unidades }
  for (const it of items) {
    taken[it.productId] = (taken[it.productId] ?? 0) + num(it.quantity)
    const lots = (takenByLot[it.productId] ??= {})
    lots[it.lotId ?? ''] = (lots[it.lotId ?? ''] ?? 0) + num(it.quantity)
  }
  const products = {}
  const productOf = (it) => {
    if (products[it.productId]) return products[it.productId]
    const live = productsById[it.productId]
    const byLot = takenByLot[it.productId] ?? {}
    let product
    if (!live) {
      product = { id: it.productId, name: it.productName, sku: it.productSku, unit: it.productUnit || 'unidad',
        salePrice: num(it.unitPrice), currentStock: taken[it.productId], saleUnits: [], lots: [], locked: true }
    } else {
      const lots = (live.lots ?? []).map((l) => ({ ...l, quantity: num(l.quantity) + (byLot[l.id] ?? 0) }))
      // Un lote que ya no existe pero del que salió la venta: se conserva para poder dejar la línea como está.
      for (const other of items) {
        if (other.productId === it.productId && other.lotId && !lots.some((l) => l.id === other.lotId)) {
          lots.push({ id: other.lotId, label: other.lotLabel, quantity: byLot[other.lotId] ?? 0, parameters: {} })
        }
      }
      product = {
        ...live,
        currentStock: num(live.currentStock) + taken[it.productId],
        ...(live.looseStock != null && { looseStock: num(live.looseStock) + (byLot[''] ?? 0) }),
        lots,
        saleUnits: [...(live.saleUnits ?? [])],
      }
    }
    products[it.productId] = product
    return product
  }
  return items.map((it) => {
    const product = productOf(it)
    const as = soldAs(it)
    let saleUnitId = null
    if (soldInSaleUnit(it)) {
      const match = product.saleUnits.find((u) => u.name === it.saleUnitName && same(u.units, it.saleUnitFactor))
      if (match) saleUnitId = match.id
      else {
        saleUnitId = keptUnitId(it.id)
        product.saleUnits.push({ id: saleUnitId, name: it.saleUnitName, units: num(it.saleUnitFactor), salePrice: num(it.saleUnitPrice) })
      }
    }
    return {
      product,
      quantity: as.quantity,
      lotId: it.lotId ?? null,
      saleUnitId,
      unitPrice: as.price,
      ...(Array.isArray(it.marks) && { marks: it.marks }),
      saleItemId: it.id,
      soldUnitId: saleUnitId,
      sold: { quantity: as.quantity, unitPrice: as.price, lotId: it.lotId ?? null, unitName: as.unitName, lotLabel: it.lotLabel ?? null },
    }
  })
}

/** La línea sigue siendo la misma línea de la venta (misma forma): viaja con su saleItemId. */
export const keepsSaleItem = (line) => !!line.saleItemId && (line.saleUnitId ?? null) === (line.soldUnitId ?? null)

/** items[] de PUT /sales/{id}/correction. `marksOf(line)` = ids de parámetro marcados, o undefined para no tocar. */
export function correctionLines(cart, marksOf = () => undefined) {
  return cart.map((line) => {
    const kept = keepsSaleItem(line)
    const marks = marksOf(line)
    return {
      ...(kept && { saleItemId: line.saleItemId }),
      productId: line.product.id,
      quantity: num(line.quantity),
      unitPrice: num(line.unitPrice),
      ...(line.lotId && { lotId: line.lotId }),
      ...(!kept && line.saleUnitId && { saleUnitId: line.saleUnitId }),
      ...(marks !== undefined && { marks }),
    }
  })
}

/** Una línea nueva que quedó con una forma de venta que el producto ya no tiene: no se puede mandar. */
export const lineWithGoneUnit = (cart) => cart.find((line) => !keepsSaleItem(line) && isKeptUnit(line.saleUnitId)) ?? null

/**
 * Qué cambió, para el resumen que se confirma: [{ kind: 'removed' | 'added' | 'changed', name, before?, after? }]
 * con before/after = { quantity, unitName, unitPrice, lotLabel }.
 */
export function correctionChanges(sale, cart, { unitNameOf = () => '', lotLabelOf = () => null } = {}) {
  const changes = []
  const keptIds = new Set(cart.filter(keepsSaleItem).map((l) => l.saleItemId))
  for (const it of sale?.items ?? []) {
    if (keptIds.has(it.id)) continue
    const as = soldAs(it)
    changes.push({ kind: 'removed', name: it.productName, before: { quantity: as.quantity, unitName: as.unitName, unitPrice: as.price, lotLabel: it.lotLabel ?? null } })
  }
  for (const line of cart) {
    const after = { quantity: num(line.quantity), unitName: unitNameOf(line), unitPrice: num(line.unitPrice), lotLabel: lotLabelOf(line) }
    if (!keepsSaleItem(line)) { changes.push({ kind: 'added', name: line.product.name, after }); continue }
    const s = line.sold
    if (same(s.quantity, after.quantity) && same(s.unitPrice, after.unitPrice) && (s.lotId ?? null) === (line.lotId ?? null)) continue
    changes.push({ kind: 'changed', name: line.product.name,
      before: { quantity: s.quantity, unitName: s.unitName, unitPrice: s.unitPrice, lotLabel: s.lotLabel }, after })
  }
  return changes
}

/** Lo de dinero que viaja con la corrección: el medio con el que se cobra o se devuelve la diferencia (al contado). */
export const settlementPayload = (sale, difference, method) =>
  (['COLLECT', 'REFUND'].includes(settlementOf(sale, difference)) && method?.chosen?.id ? { paymentMethodId: method.chosen.id } : {})
