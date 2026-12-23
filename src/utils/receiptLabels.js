// «Para etiquetar» (William, 23-dic-2026): la recepción tal como la necesita quien pega las etiquetas.
// Aquí solo hay cuentas (qué precio se imprime, cuántas etiquetas salen); nada de costos: la API ni los manda.

/** Tope de etiquetas de una sola impresión: más que eso cuelga el navegador y nadie pega 2000 de una vez. */
export const MAX_LABELS = 1500

const num = (v) => {
  const n = typeof v === 'number' ? v : parseFloat(v)
  return Number.isFinite(n) ? n : 0
}

/**
 * Precios que se pueden imprimir de un producto: el de la unidad en que llegó (siempre primero) y el de cada forma
 * de venta (ciento, caja). `price` null = precio libre: la etiqueta sale sin precio.
 */
export function priceOptions(line) {
  const base = { key: 'base', label: line.unit || 'unidad', units: 1, price: line.priceIsVariable ? null : line.salePrice ?? null }
  const extra = (line.saleUnits ?? []).map((u, i) => ({ key: `u${i}`, label: u.name, units: num(u.units) || 1, price: u.salePrice ?? null }))
  return [base, ...extra]
}

export function optionOf(line, key) {
  const options = priceOptions(line)
  return options.find((o) => o.key === key) ?? options[0]
}

/**
 * Cuántas etiquetas salen de serie: una por unidad que llegó. De un ciento o una caja, las que caben enteras
 * (300 clavos = 3 cientos). Lo que se vende por peso o medida (2.5 kilos) lleva una sola: la del estante.
 */
export function defaultCount(line, key = 'base') {
  const qty = num(line.quantity)
  if (qty <= 0) return 0
  const { units } = optionOf(line, key)
  if (key !== 'base') return Math.max(1, Math.floor(qty / units))
  return Number.isInteger(qty) ? qty : 1
}

/** Filas de la hoja listas para editar: precio de la unidad en que llegó y una etiqueta por unidad. */
export function initialRows(sheet) {
  return (sheet?.lines ?? []).map((line) => ({ ...line, optionKey: 'base', count: defaultCount(line, 'base') }))
}

export function changeOption(row, key) {
  return { ...row, optionKey: key, count: defaultCount(row, key) }
}

/** La cantidad de etiquetas tecleada: entero de 0 al tope; vacío o basura = 0. */
export function cleanCount(value) {
  const n = Math.floor(num(String(value ?? '').replace(/[^\d]/g, '')))
  return Math.min(Math.max(n, 0), MAX_LABELS)
}

export const totalLabels = (rows) => rows.reduce((sum, r) => sum + cleanCount(r.count), 0)

/** Las etiquetas una a una, en el orden de la hoja. Lanza si pasan del tope (la pantalla avisa antes). */
export function expandLabels(rows) {
  if (totalLabels(rows) > MAX_LABELS) throw new Error('TOO_MANY_LABELS')
  const out = []
  for (const row of rows) {
    const option = optionOf(row, row.optionKey)
    for (let i = 0; i < cleanCount(row.count); i += 1) {
      out.push({ name: row.name, sku: row.sku || '', price: option.price, per: option.key === 'base' ? '' : option.label })
    }
  }
  return out
}

/** «2 unidades», «1 unidad», «2.5 kilo»: la unidad en plural solo cuando es la palabra «unidad». */
export function quantityText(quantity, unit, { one = 'unidad', many = 'unidades', format = String } = {}) {
  const q = num(quantity)
  const u = (unit || one).trim()
  const plain = u.toLowerCase() === 'unidad' || u.toLowerCase() === one.toLowerCase()
  return `${format(q)} ${plain ? (q === 1 ? one : many) : u}`
}

/** Nombre de archivo sin proveedor ni factura: etiquetar-4F2A-2026-12-23.pdf */
export function sheetFileName(sheet, word = 'etiquetar') {
  const day = String(sheet?.createdAt ?? '').slice(0, 10)
  return `${word}-${sheet?.code ?? ''}${day ? `-${day}` : ''}.pdf`
}
