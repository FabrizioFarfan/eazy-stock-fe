// Los campos editables de un comprobante (revisión y corrección). Sin React.
import { extraLabel, isCustom, isExtra } from './vouchers.js'

/** Los campos que se revisan: los de siempre (para reconocer el comprobante) más los que el dueño tiene en su Excel. */
export function reviewFields(columns, sales) {
  const on = (key) => (columns ?? []).some((c) => c.key === key && c.on)
  const fields = [
    { field: 'issueDate', label: 'Fecha', kind: 'date', w: 'w-36' },
    { field: 'docType', label: 'Tipo', kind: 'type', w: 'w-36' },
    { field: 'series', label: 'Serie', w: 'w-20', upper: true },
    { field: 'number', label: 'Número', w: 'w-28' },
    { field: 'taxId', label: 'RUC', w: 'w-32', numeric: true },
    { field: 'partyName', label: sales ? 'Cliente' : 'Proveedor', w: 'w-56', wide: true },
  ]
  if (on('TAXABLE')) fields.push({ field: 'taxable', label: 'Base', w: 'w-24', money: true })
  if (on('TAX')) fields.push({ field: 'tax', label: 'IGV', w: 'w-24', money: true })
  if (on('OTHER_CHARGES')) fields.push({ field: 'otherCharges', label: 'Otros cargos', w: 'w-24', money: true })
  fields.push({ field: 'total', label: 'Total', w: 'w-24', money: true })
  if (on('CURRENCY')) fields.push({ field: 'currency', label: 'Moneda', w: 'w-20', upper: true })
  if (on('EXCHANGE_RATE')) fields.push({ field: 'exchangeRate', label: 'Tipo de cambio', w: 'w-24', money: true })
  if (on('PAYMENT_METHOD')) fields.push({ field: 'paymentMethod', label: 'Forma de pago', w: 'w-32' })
  if (on('NOTES')) fields.push({ field: 'notes', label: 'Observaciones', w: 'w-48', wide: true })
  ;(columns ?? []).filter((c) => c.on && isExtra(c.key) && !isCustom(c.key)).forEach((c) => {
    fields.push({ field: `extra:${extraLabel(c.key)}`, label: c.title || extraLabel(c.key), w: 'w-36', extra: extraLabel(c.key), raw: true })
  })
  return fields
}

export const fieldValue = (row, f) => {
  if (!f.extra) return row[f.field] ?? ''
  const hit = Object.entries(row.extras ?? {}).find(([k]) => k.toLowerCase() === f.extra.toLowerCase())
  return hit ? hit[1] ?? '' : ''
}

/** El cambio de una celda sobre la fila (marca la celda como tocada: deja de estar en amarillo). */
export function applyField(row, f, value) {
  const touched = { ...(row.touched ?? {}), [f.field]: true }
  if (f.extra) {
    const extras = { ...(row.extras ?? {}) }
    const key = Object.keys(extras).find((k) => k.toLowerCase() === f.extra.toLowerCase()) ?? f.extra
    extras[key] = value
    return { ...row, extras, touched }
  }
  const next = { ...row, [f.field]: f.upper ? value.toUpperCase() : value, touched }
  if (f.field === 'partyName' || f.field === 'taxId') { next.supplierId = null; next.supplierName = null }
  return next
}
