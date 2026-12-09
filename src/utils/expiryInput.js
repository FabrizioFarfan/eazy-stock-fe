// Fecha de vencimiento escrita a mano en la recepción (William, 9-dic-2026): se teclea como viene impresa en el
// envase, sin abrir el calendario. Todo en fechas locales 'YYYY-MM-DD' (nunca Date UTC: ver localISODate).

const pad = (n) => String(n).padStart(2, '0')
const iso = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`
const lastDayOf = (y, m) => new Date(y, m, 0).getDate()

function fullYear(y) {
  if (y.length === 4) return Number(y)
  if (y.length === 2) return 2000 + Number(y)
  return NaN
}

function build(d, m, y) {
  const year = fullYear(y)
  const month = Number(m)
  if (!Number.isInteger(year) || year < 2000 || year > 2099) return null
  if (!Number.isInteger(month) || month < 1 || month > 12) return null
  // Solo mes y año (como en los envases: «03/27»): vence el último día de ese mes.
  const day = d == null ? lastDayOf(year, month) : Number(d)
  if (!Number.isInteger(day) || day < 1 || day > lastDayOf(year, month)) return null
  return iso(year, month, day)
}

/**
 * «31/03/27», «31-03-2027», «31.3.27», «03/27», «3/2027», «0327», «310327», «31032027» o un ISO → 'YYYY-MM-DD'.
 * Vacío → '' (sin fecha). Lo que no se entiende → null.
 */
export function parseExpiry(raw) {
  const text = String(raw ?? '').trim()
  if (!text) return ''
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    const [y, m, d] = text.split('-')
    return build(d, m, y)
  }
  const parts = text.split(/[\s/.-]+/).filter(Boolean)
  if (parts.some((p) => !/^\d+$/.test(p))) return null
  if (parts.length === 3) return build(parts[0], parts[1], parts[2])
  if (parts.length === 2) return build(null, parts[0], parts[1])
  if (parts.length === 1) {
    const s = parts[0]
    if (s.length === 4) return build(null, s.slice(0, 2), s.slice(2))            // mmaa
    if (s.length === 6) {
      // ddmmaa; si no cuadra como día/mes, mmaaaa («032027»).
      return build(s.slice(0, 2), s.slice(2, 4), s.slice(4)) ?? build(null, s.slice(0, 2), s.slice(2))
    }
    if (s.length === 8) return build(s.slice(0, 2), s.slice(2, 4), s.slice(4))   // ddmmaaaa
  }
  return null
}

/** Hoy + n meses (atajos «+6 meses», «+1 año»): mismo día, o el último del mes si no existe (31-ago + 6 → 28-feb). */
export function addMonths(fromIso, months) {
  const [y, m, d] = fromIso.split('-').map(Number)
  const total = (m - 1) + months
  const year = y + Math.floor(total / 12)
  const month = (total % 12 + 12) % 12 + 1
  return iso(year, month, Math.min(d, lastDayOf(year, month)))
}

function daysBetween(fromIso, toIso) {
  const [y1, m1, d1] = fromIso.split('-').map(Number)
  const [y2, m2, d2] = toIso.split('-').map(Number)
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000)
}

/** 'past' si ya venció, 'soon' si vence en menos de 30 días, null si está bien (o no hay fecha). Solo avisa. */
export function expiryWarning(dateIso, todayIso) {
  if (!dateIso) return null
  const days = daysBetween(todayIso, dateIso)
  if (days < 0) return 'past'
  if (days < 30) return 'soon'
  return null
}

/**
 * ¿Hay que preguntar qué fecha se queda el producto? Solo si ya tenía OTRA y aún queda stock de antes.
 * Devuelve null o { old, incoming, earliest }.
 */
export function expiryConflict(product, incomingIso) {
  const old = product?.expirationDate || null
  if (!incomingIso || !old || old === incomingIso) return null
  if (!(Number(product?.currentStock) > 0)) return null
  return { old, incoming: incomingIso, earliest: old < incomingIso ? old : incomingIso }
}

/**
 * Campos de vencimiento que viajan en la línea. `choice`: 'old' | 'new' | undefined (sin elegir = la que vence antes).
 */
export function expiryFields(product, incomingIso, choice) {
  if (!incomingIso) return {}
  const conflict = expiryConflict(product, incomingIso)
  if (!conflict || !choice) return { expirationDate: incomingIso }
  return { expirationDate: incomingIso, keepProductExpiration: choice === 'old' }
}
