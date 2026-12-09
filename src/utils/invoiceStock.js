// Stock con factura (William, 9-dic-2026): cuentas que comparten Nueva venta y el listado.

/**
 * Productos de una venta que se quiere FACTURAR y no alcanzan con factura.
 * Varias líneas del mismo producto (lotes, por ciento y suelto) gastan del mismo stock con factura: se suman.
 * `baseQty(line)` da la cantidad de la línea en la unidad del producto.
 * Un producto sin el dato (`invoiceStock` undefined: borrador viejo) no se juzga aquí: lo valida el servidor.
 * → [{ product, needed, available }]
 */
export function invoiceShortages(cart, baseQty) {
  const byProduct = new Map()
  for (const line of cart ?? []) {
    const p = line?.product
    if (!p?.id) continue
    const q = Number(baseQty(line))
    const entry = byProduct.get(p.id) ?? { product: p, needed: 0 }
    entry.needed += Number.isFinite(q) ? q : 0
    byProduct.set(p.id, entry)
  }
  const out = []
  for (const { product, needed } of byProduct.values()) {
    if (product.invoiceStock == null) continue
    const available = Number(product.invoiceStock) || 0
    if (needed > available + 1e-9) out.push({ product, needed: round3(needed), available })
  }
  return out
}

/** Lo que se puede facturar hoy de un producto: lo menor entre lo que hay con factura y lo que hay en stock. */
export function invoiceable(product) {
  const inv = Number(product?.invoiceStock) || 0
  const stock = Math.max(0, Number(product?.currentStock) || 0)
  return Math.min(inv, stock)
}

/** Etiqueta de cada tipo de movimiento del kardex (en español: es la llave de traducción). */
export const INVOICE_MOVE_LABEL = {
  RECEIPT: 'Recepción con factura',
  RECEIPT_MARK: 'Recepción marcada',
  RECEIPT_ANNULLED: 'Recepción anulada',
  SUPPLIER_RETURN: 'Devolución al proveedor',
  INVOICE: 'Venta facturada',
  INVOICE_REMOVED: 'Factura quitada',
  SALE_RETURN: 'Devolución de venta',
  SALE_CORRECTION: 'Corrección de venta',
  ADJUSTMENT: 'Ajuste a mano',
  MERGE: 'Fusión de producto',
}

function round3(n) {
  return Math.round(n * 1000) / 1000
}
