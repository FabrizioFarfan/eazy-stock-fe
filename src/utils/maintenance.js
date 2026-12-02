// Módulo «Mantenimiento» (API 1.37.0, nota 260): lo enciende un Boss por negocio y llega en
// user.maintenanceEnabled. Aquí vive lo que no pinta: qué menú ve ese negocio, a dónde entra
// y cómo se llama cada estado. Sin React, para poder probarlo.

/** Rutas que un negocio de mantenimiento no usa (no vende en mostrador): ventas, caja, fiado, clientes. */
const SELLING_PATHS = new Set([
  '/dashboard', '/sales', '/sales/new', '/cotizaciones',
  '/reports', '/reports/balance', '/reports/sellers', '/reports/customers',
  '/customers', '/reports/receivables',
])

export const MAINT_HOME = '/mantenimiento'

export function isMaintenance(user) {
  return !!user?.maintenanceEnabled && (user?.role === 'OWNER' || user?.role === 'EMPLOYEE')
}

/** A dónde entra la cuenta al iniciar sesión; null = lo de siempre según su rol. */
export function maintenanceHome(user) {
  return isMaintenance(user) ? MAINT_HOME : null
}

/**
 * El menú de un negocio con el módulo: arriba Mantenimiento y Unidades, «Productos» pasa a
 * llamarse «Refacciones» y desaparece todo lo de vender. `icons` = { board, units } (los pone el Sidebar).
 */
export function maintenanceNav(items, icons = {}) {
  const any = ['canReportMaintenance', 'canApproveMaintenance']
  const top = [
    { icon: icons.board, label: 'Mantenimiento', path: MAINT_HOME, anyPermission: any, end: true },
    { icon: icons.units, label: 'Unidades', path: '/mantenimiento/unidades', anyPermission: any },
  ]
  const rest = items.flatMap((item) => {
    if (item.children) {
      const children = item.children.filter((c) => !SELLING_PATHS.has(c.path))
      return children.length ? [{ ...item, children }] : []
    }
    if (SELLING_PATHS.has(item.path)) return []
    return [item.path === '/products' ? { ...item, label: 'Refacciones' } : item]
  })
  return [...top, ...rest]
}

/** ¿Se ve este elemento del menú? `can` = el de useAuth. */
export function navAllowed(item, can) {
  return (!item.permission || can(item.permission))
    && (!item.hideIfPermission || !can(item.hideIfPermission))
    && (!item.anyPermission || item.anyPermission.some((p) => can(p)))
}

// Estados de una unidad (y el paso en que está un reporte abierto).
export const UNIT_STATES = {
  OPERATING:        { label: 'Operando',             chip: 'bg-emerald-50 text-emerald-700 ring-emerald-200', dot: 'bg-emerald-500' },
  WAITING_APPROVAL: { label: 'Esperando aprobación', chip: 'bg-amber-50 text-amber-800 ring-amber-200',       dot: 'bg-amber-500' },
  IN_REVIEW:        { label: 'En revisión',          chip: 'bg-sky-50 text-sky-800 ring-sky-200',             dot: 'bg-sky-500' },
  WAITING_PART:     { label: 'Esperando refacción',  chip: 'bg-rose-50 text-rose-700 ring-rose-200',          dot: 'bg-rose-500' },
  READY_TO_INSTALL: { label: 'Lista para instalar',  chip: 'bg-violet-50 text-violet-700 ring-violet-200',    dot: 'bg-violet-500' },
}

export const REPORT_STATUS = {
  PENDING:    'Por aprobar',
  NEEDS_INFO: 'Faltan datos',
  APPROVED:   'Aprobado',
  CLOSED:     'Cerrado',
}

export const EVENT_LABEL = {
  CREATED:     'Reportó',
  NEEDS_INFO:  'Pidió más datos',
  RESUBMITTED: 'Completó y reenvió',
  APPROVED:    'Aprobó',
  CLOSED:      'Cerró el reporte',
}

/** Lo que se le dice al mecánico al elegir la refacción: hay / no alcanza / no hay. */
export function partAvailability(stock, wanted) {
  const s = Number(stock) || 0
  const w = Number(wanted) > 0 ? Number(wanted) : 1
  if (s >= w) return 'enough'
  return s > 0 ? 'short' : 'none'
}

/** Cantidades sin ceros de adorno: 2.000 → «2», 1.500 → «1.5». */
export function qty(n) {
  if (n == null || n === '') return ''
  const v = Number(n)
  return Number.isFinite(v) ? String(Math.round(v * 1000) / 1000) : String(n)
}
