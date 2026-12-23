// «Para mi contador» (notas 300 y 301, 23-dic-2026): la lógica de la revisión de comprobantes y de «Tu Excel».
// Sin React, para poder probarla. Regla de oro: lo que no se leyó queda VACÍO; aquí nunca se calcula ni se inventa.

export const DOC_TYPES = [
  { value: 'FACTURA', label: 'Factura' },
  { value: 'BOLETA', label: 'Boleta' },
  { value: 'NOTA_CREDITO', label: 'Nota de crédito' },
  { value: 'NOTA_DEBITO', label: 'Nota de débito' },
  { value: 'RECIBO', label: 'Recibo' },
  { value: 'OTRO', label: 'Otro' },
]
export const docTypeLabel = (value) => DOC_TYPES.find((d) => d.value === value)?.label ?? ''

/** Las piezas del Excel. `field` = el campo de la fila que la llena (DOC usa serie y número). */
export const PIECES = [
  { key: 'DATE', title: 'Fecha', field: 'issueDate', basic: true },
  { key: 'TYPE', title: 'Tipo', field: 'docType', basic: true },
  { key: 'DOC', title: 'Serie y número', field: 'number', basic: true },
  { key: 'TAX_ID', title: 'RUC', field: 'taxId', basic: true },
  { key: 'PARTY', title: 'Proveedor', saleTitle: 'Cliente', field: 'partyName', basic: true },
  { key: 'TAXABLE', title: 'Base', field: 'taxable', basic: true, money: true },
  { key: 'TAX', title: 'IGV', field: 'tax', basic: true, money: true },
  { key: 'TOTAL', title: 'Total', field: 'total', basic: true, money: true },
  { key: 'CURRENCY', title: 'Moneda', field: 'currency' },
  { key: 'EXCHANGE_RATE', title: 'Tipo de cambio', field: 'exchangeRate' },
  { key: 'OTHER_CHARGES', title: 'Otros cargos', field: 'otherCharges', money: true },
  { key: 'PAYMENT_METHOD', title: 'Forma de pago', field: 'paymentMethod' },
  { key: 'NOTES', title: 'Observaciones', field: 'notes' },
]
const PIECE = Object.fromEntries(PIECES.map((p) => [p.key, p]))
export const pieceOf = (key) => PIECE[key] ?? null
export const isExtra = (key) => typeof key === 'string' && key.startsWith('EXTRA:')
export const isCustom = (key) => typeof key === 'string' && key.startsWith('CUSTOM:')
export const extraLabel = (key) => (isExtra(key) ? key.slice(6) : '')
export const defaultTitle = (key, sales) => {
  if (isExtra(key)) return extraLabel(key)
  const p = PIECE[key]
  return p ? ((sales && p.saleTitle) || p.title) : 'Columna'
}

/** La plantilla genérica: funciona sin configurar nada. */
export const genericColumns = (sales = false) => PIECES.filter((p) => p.basic)
  .map((p) => ({ key: p.key, title: (sales && p.saleTitle) || p.title, on: true, fixed: null }))

// ── Tu Excel: mover, encender, renombrar, añadir ───────────────────────────

export function moveColumn(columns, from, to) {
  if (from === to || from < 0 || to < 0 || from >= columns.length || to >= columns.length) return columns
  const next = columns.slice()
  const [piece] = next.splice(from, 1)
  next.splice(to, 0, piece)
  return next
}
export const toggleColumn = (columns, key) => columns.map((c) => (c.key === key ? { ...c, on: !c.on } : c))
export const renameColumn = (columns, key, title) => columns.map((c) => (c.key === key ? { ...c, title } : c))
export const setFixed = (columns, key, fixed) => columns.map((c) => (c.key === key ? { ...c, fixed } : c))
export const removeColumn = (columns, key) => columns.filter((c) => c.key !== key)
export const hasColumn = (columns, key) => columns.some((c) => c.key.toLowerCase() === key.toLowerCase())

/** Las piezas de la caja que todavía no están en el Excel. */
export const sparePieces = (columns) => PIECES.filter((p) => !hasColumn(columns, p.key))

export function addPiece(columns, key, sales = false) {
  if (hasColumn(columns, key)) return columns.map((c) => (c.key.toLowerCase() === key.toLowerCase() ? { ...c, on: true } : c))
  return [...columns, { key, title: defaultTitle(key, sales), on: true, fixed: null }]
}
export function addCustom(columns, title, id = Date.now().toString(36)) {
  const name = (title ?? '').replace(/\s+/g, ' ').trim()
  if (!name) return columns
  return [...columns, { key: `CUSTOM:${id}`, title: name.slice(0, 60), on: true, fixed: null }]
}
/** Lo que se manda a guardar: títulos recortados y, sin título, el de fábrica. */
export const cleanColumns = (columns, sales = false) => columns.map((c) => ({
  key: c.key,
  title: (c.title ?? '').replace(/\s+/g, ' ').trim() || defaultTitle(c.key, sales),
  on: !!c.on,
  fixed: isCustom(c.key) && (c.fixed ?? '').trim() ? c.fixed.trim() : null,
}))

/** Tres filas de ejemplo para la vista previa. */
export function sampleRows(sales = false) {
  const y = new Date().getFullYear()
  const m = String(new Date().getMonth() + 1).padStart(2, '0')
  return [
    { issueDate: `${y}-${m}-03`, docType: 'FACTURA', series: 'F001', number: '000482', taxId: '20512345678',
      partyName: sales ? 'Constructora Los Andes S.A.C.' : 'Aceros del Norte S.A.C.', currency: 'PEN', exchangeRate: '',
      taxable: '100.00', tax: '18.00', otherCharges: '', total: '118.00', paymentMethod: 'Contado', notes: '', extras: {} },
    { issueDate: `${y}-${m}-09`, docType: 'BOLETA', series: 'B003', number: '001207', taxId: '',
      partyName: sales ? 'María Quispe' : 'Distribuidora El Tornillo', currency: 'PEN', exchangeRate: '',
      taxable: '', tax: '', otherCharges: '', total: '45.50', paymentMethod: 'Efectivo', notes: '', extras: {} },
    { issueDate: `${y}-${m}-15`, docType: 'FACTURA', series: 'E001', number: '219', taxId: '20455566671',
      partyName: sales ? 'Taller San Martín E.I.R.L.' : 'Pinturas del Sur E.I.R.L.', currency: 'USD', exchangeRate: '3.75',
      taxable: '250.00', tax: '45.00', otherCharges: '', total: '295.00', paymentMethod: 'Crédito', notes: '', extras: {} },
  ]
}

const dmy = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso ?? '')
  return m ? `${m[3]}/${m[2]}/${m[1]}` : ''
}
export const docText = (row) => [row.series, row.number].map((x) => (x ?? '').toString().trim()).filter(Boolean).join('-')

/** Lo que saldría en la celda del Excel (texto). Vacío = celda vacía. */
export function cellText(column, row) {
  const { key } = column
  if (isCustom(key)) return column.fixed ?? ''
  if (isExtra(key)) {
    const wanted = extraLabel(key).toLowerCase()
    const hit = Object.entries(row.extras ?? {}).find(([k]) => k.toLowerCase() === wanted)
    return hit ? String(hit[1] ?? '') : ''
  }
  if (key === 'DATE') return dmy(row.issueDate)
  if (key === 'TYPE') return docTypeLabel(row.docType)
  if (key === 'DOC') return docText(row)
  const piece = PIECE[key]
  if (!piece) return ''
  const value = row[piece.field]
  if (value == null || value === '') return ''
  if (piece.money) {
    const n = parseAmount(value)
    return n == null ? '' : n.toFixed(2)
  }
  return String(value)
}

// ── La revisión ────────────────────────────────────────────────────────────

/** «1,250.00», «1.250,00», «45,5» → número; vacío o ilegible → null. Nunca negativo. */
export function parseAmount(raw) {
  if (raw == null) return null
  if (typeof raw === 'number') return Number.isFinite(raw) && raw >= 0 ? raw : null
  let text = String(raw).trim().replace(/[^\d.,]/g, '')
  if (!/\d/.test(text)) return null
  const dot = text.lastIndexOf('.')
  const comma = text.lastIndexOf(',')
  if (dot >= 0 && comma >= 0) {
    const decimal = dot > comma ? '.' : ','
    text = text.split(decimal === '.' ? ',' : '.').join('')
    if (decimal === ',') text = text.replace(',', '.')
  } else if (comma >= 0) {
    const after = text.length - comma - 1
    const many = text.split(',').length > 2
    text = many || (after === 3 && comma <= 3) ? text.split(',').join('') : text.replace(',', '.')
  } else if (dot >= 0 && text.split('.').length > 2) {
    const after = text.length - dot - 1
    const head = text.slice(0, dot).split('.').join('')
    text = after === 3 ? head + text.slice(dot + 1) : `${head}.${text.slice(dot + 1)}`
  }
  const n = Number(text)
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null
}

const str = (v) => (v == null ? '' : String(v))
const money = (v) => (v == null || v === '' ? '' : Number(v).toFixed(2))

/** Los comprobantes leídos → filas editables (todo texto; vacío = no se leyó). */
export function toVoucherRows(vouchers) {
  return (vouchers ?? []).map((v, i) => ({
    key: `v${v.ref ?? i + 1}`,
    docType: v.docType ?? '',
    series: str(v.series),
    number: str(v.number),
    issueDate: str(v.issueDate),
    taxId: str(v.taxId),
    partyName: str(v.partyName),
    currency: str(v.currency),
    exchangeRate: str(v.exchangeRate),
    taxable: money(v.taxable),
    tax: money(v.tax),
    otherCharges: money(v.otherCharges),
    total: money(v.total),
    paymentMethod: str(v.paymentMethod),
    notes: str(v.notes),
    extras: { ...(v.extras ?? {}) },
    confidence: v.confidence ?? 'MEDIUM',
    photo: v.photo ?? 1,
    source: v.source ?? 'DOCUMENT',
    supplierId: v.supplier?.id ?? null,
    supplierName: v.supplier?.name ?? null,
    alreadySaved: !!v.alreadySaved,
    skip: !!v.alreadySaved, // lo que ya está guardado no se vuelve a guardar, salvo que el dueño lo pida
    touched: {},
  }))
}

/** Un comprobante guardado → la misma fila editable. */
export const savedToRow = (v) => ({ ...toVoucherRows([{ ...v, ref: v.id, confidence: 'HIGH' }])[0], key: v.id, id: v.id, alreadySaved: false, skip: false })

const stripZeros = (n) => str(n).trim().toUpperCase().replace(/^0+(?=.)/, '')
const compact = (s) => str(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '')
const identity = (row) => (row.number.trim()
  ? `${row.series.trim().toUpperCase()}|${stripZeros(row.number)}|${row.taxId.trim() || compact(row.partyName)}` : null)

/**
 * Avisos de una fila, en claro. SUM: base + IGV (+ otros) no da el total. RUC: no tiene 11 cifras (sólo donde el RUC
 * las tiene: `rucDigits`). DATE: fecha imposible (futura o de hace más de 5 años). DUPLICATE: repetido en esta lista.
 * SAVED: ya estaba guardado de antes. EMPTY: no tiene ni número ni total.
 */
export function rowWarnings(row, rows, { today = new Date().toISOString().slice(0, 10), rucDigits = 11 } = {}) {
  const out = []
  if (row.alreadySaved) out.push('SAVED')
  const base = parseAmount(row.taxable)
  const tax = parseAmount(row.tax)
  const other = parseAmount(row.otherCharges) ?? 0
  const total = parseAmount(row.total)
  if (base != null && tax != null && total != null && Math.abs(base + tax + other - total) > 0.05) out.push('SUM')
  const ruc = row.taxId.trim()
  if (rucDigits && ruc && !new RegExp(`^\\d{${rucDigits}}$`).test(ruc) && (row.docType === 'FACTURA' || /^\d+$/.test(ruc) === false || ruc.length > 8)) out.push('RUC')
  if (row.issueDate) {
    const year = Number(row.issueDate.slice(0, 4))
    if (!/^\d{4}-\d{2}-\d{2}$/.test(row.issueDate) || row.issueDate > today || year < Number(today.slice(0, 4)) - 5) out.push('DATE')
  }
  const id = identity(row)
  if (id && (rows ?? []).some((r) => r.key !== row.key && !r.skip && identity(r) === id)) out.push('DUPLICATE')
  if (!row.number.trim() && total == null) out.push('EMPTY')
  return out
}

export const WARNING_TEXT = {
  SUM: 'La base más el IGV no da el total',
  RUC: 'El RUC no tiene 11 dígitos',
  DATE: 'Revisa la fecha',
  DUPLICATE: 'Está repetido en esta lista',
  SAVED: 'Ya lo tenías guardado',
  EMPTY: 'Le falta el número o el total',
}

/** ¿Esta celda va en amarillo? Vacía en una columna que va al Excel, o de una fila que Estoky leyó con dudas y nadie tocó. */
export function cellDoubt(row, field, value) {
  if (row.touched?.[field]) return false
  if (str(value).trim() === '') return true
  return row.confidence === 'LOW'
}

const fieldValue = (row, column) => {
  if (isExtra(column.key)) return cellText(column, row)
  if (column.key === 'DOC') return docText(row)
  const piece = PIECE[column.key]
  return piece ? str(row[piece.field]) : ''
}

/**
 * Columnas encendidas que quedaron vacías en TODOS los comprobantes de esta carga: hay que preguntar qué hacer
 * («Quitarla de mi Excel», «Dejarla vacía», «La lleno yo»). Las columnas propias no cuentan.
 */
export function missingColumns(columns, rows) {
  const live = (rows ?? []).filter((r) => !r.skip)
  if (live.length === 0) return []
  return (columns ?? []).filter((c) => c.on && !isCustom(c.key) && live.every((r) => fieldValue(r, c).trim() === ''))
}

/** Datos que Estoky vio y que no son columna del Excel ni se rechazaron antes: se ofrecen una vez. */
export function newExtras(extraLabels, columns, dismissed) {
  const no = (dismissed ?? []).map((d) => d.toLowerCase())
  return (extraLabels ?? []).filter((l) => !hasColumn(columns ?? [], `EXTRA:${l}`) && !no.includes(l.toLowerCase()))
}

/** Las filas revisadas → lo que se guarda. Lo vacío viaja null. */
export function toItem(row) {
  const text = (v) => (str(v).trim() === '' ? null : str(v).trim())
  const rate = Number(str(row.exchangeRate).replace(',', '.'))
  const extras = {}
  Object.entries(row.extras ?? {}).forEach(([k, v]) => { if (str(v).trim()) extras[k] = str(v).trim() })
  return {
    docType: text(row.docType), series: text(row.series), number: text(row.number),
    issueDate: /^\d{4}-\d{2}-\d{2}$/.test(row.issueDate) ? row.issueDate : null,
    taxId: text(row.taxId), partyName: text(row.partyName), currency: text(row.currency),
    exchangeRate: str(row.exchangeRate).trim() !== '' && Number.isFinite(rate) && rate > 0 ? rate : null,
    taxable: parseAmount(row.taxable), tax: parseAmount(row.tax), otherCharges: parseAmount(row.otherCharges),
    total: parseAmount(row.total), paymentMethod: text(row.paymentMethod), notes: text(row.notes),
    extras, supplierId: row.supplierId ?? null,
  }
}
export const buildConfirmBody = (rows, period) => ({ period, items: rows.filter((r) => !r.skip).map(toItem) })

/** Una nota de crédito resta: es plata que el proveedor devuelve. */
export const signedTotal = (v) => (parseAmount(v.total) ?? 0) * (v.docType === 'NOTA_CREDITO' ? -1 : 1)

export function reviewSummary(rows, options) {
  const live = rows.filter((r) => !r.skip)
  const withWarnings = live.filter((r) => rowWarnings(r, rows, options).some((w) => w !== 'SAVED')).length
  const total = live.reduce((sum, r) => sum + signedTotal(r), 0)
  return { count: live.length, skipped: rows.length - live.length, withWarnings, total: Math.round(total * 100) / 100 }
}

// ── Meses ──────────────────────────────────────────────────────────────────

export const currentPeriod = (now = new Date()) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
export function shiftPeriod(period, delta) {
  const [y, m] = period.split('-').map(Number)
  const d = new Date(y, m - 1 + delta, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}
export const isPeriod = (p) => /^\d{4}-(0[1-9]|1[0-2])$/.test(p ?? '')
export function periodLabel(period, locale = 'es') {
  const [y, m] = period.split('-').map(Number)
  const text = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(new Date(y, m - 1, 1))
  return text.charAt(0).toUpperCase() + text.slice(1)
}

// ── Enviar a mi contador ───────────────────────────────────────────────────

export const excelFileName = (period, scope = 'ALL') => `${scope === 'SALES' ? 'ventas' : scope === 'PURCHASES' ? 'compras' : 'compras-y-ventas'}-${period}.xlsx`
export const phoneDigits = (phone) => str(phone).replace(/\D/g, '')
export const whatsappLink = (phone, text) => `https://wa.me/${phoneDigits(phone)}?text=${encodeURIComponent(text)}`
export const mailLink = (email, subject, body) => `mailto:${encodeURIComponent(str(email).trim())}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
export const hasAccountant = (settings) => !!(phoneDigits(settings?.accountantPhone).length >= 8 || /.+@.+\..+/.test(settings?.accountantEmail ?? ''))
