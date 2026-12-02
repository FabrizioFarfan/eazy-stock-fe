import test from 'node:test'
import assert from 'node:assert/strict'
import { isMaintenance, maintenanceHome, maintenanceNav, navAllowed, partAvailability, qty } from './maintenance.js'

const NAV = [
  { label: 'Dashboard', path: '/dashboard' },
  { label: 'Productos', path: '/products' },
  { label: 'Stock', path: '/stock' },
  { label: 'Ventas', group: 'sales', children: [{ label: 'Historial de ventas', path: '/sales' }, { label: 'Nueva Venta', path: '/sales/new' }] },
  { label: 'Reportes', group: 'reports', children: [{ label: 'Balance', path: '/reports/balance' }, { label: 'Compras y gastos', path: '/reports/purchases' }] },
  { label: 'Clientes y proveedores', group: 'accounts', children: [{ label: 'Clientes', path: '/customers' }, { label: 'Proveedores', path: '/suppliers' }] },
  { label: 'Ajustes', path: '/settings' },
]

test('solo dueños y empleados de un negocio con el módulo', () => {
  assert.equal(isMaintenance({ role: 'OWNER', maintenanceEnabled: true }), true)
  assert.equal(isMaintenance({ role: 'EMPLOYEE', maintenanceEnabled: true }), true)
  assert.equal(isMaintenance({ role: 'OWNER', maintenanceEnabled: false }), false)
  assert.equal(isMaintenance({ role: 'SUPER_ADMIN', maintenanceEnabled: true }), false)
  assert.equal(isMaintenance(null), false)
})

test('entra al tablero; el resto, a lo de siempre', () => {
  assert.equal(maintenanceHome({ role: 'EMPLOYEE', maintenanceEnabled: true }), '/mantenimiento')
  assert.equal(maintenanceHome({ role: 'OWNER' }), null)
})

test('el menú pierde lo de vender, gana Mantenimiento y dice «Refacciones»', () => {
  const nav = maintenanceNav(NAV)
  const flat = nav.flatMap((i) => i.children ? i.children.map((c) => c.path) : [i.path])
  assert.deepEqual(nav.slice(0, 2).map((i) => i.path), ['/mantenimiento', '/mantenimiento/unidades'])
  for (const gone of ['/dashboard', '/sales', '/sales/new', '/customers', '/reports/balance']) assert.ok(!flat.includes(gone), gone)
  for (const kept of ['/products', '/stock', '/reports/purchases', '/suppliers', '/settings']) assert.ok(flat.includes(kept), kept)
  assert.equal(nav.find((i) => i.path === '/products').label, 'Refacciones')
  assert.ok(!nav.some((i) => i.group === 'sales'))
  assert.equal(NAV[1].label, 'Productos') // no toca el menú original
})

test('Mantenimiento se ve con cualquiera de los dos permisos', () => {
  const item = maintenanceNav(NAV)[0]
  assert.equal(navAllowed(item, (p) => p === 'canReportMaintenance'), true)
  assert.equal(navAllowed(item, (p) => p === 'canApproveMaintenance'), true)
  assert.equal(navAllowed(item, () => false), false)
  assert.equal(navAllowed({ permission: 'x', hideIfPermission: 'y' }, (p) => p === 'x'), true)
  assert.equal(navAllowed({ permission: 'x', hideIfPermission: 'y' }, () => true), false)
})

test('¿hay la refacción?', () => {
  assert.equal(partAvailability(3, 2), 'enough')
  assert.equal(partAvailability('1.000', null), 'enough')
  assert.equal(partAvailability(1, 2), 'short')
  assert.equal(partAvailability(0, 1), 'none')
  assert.equal(partAvailability(null, 1), 'none')
})

test('cantidades sin ceros de adorno', () => {
  assert.equal(qty('2.000'), '2')
  assert.equal(qty(1.5), '1.5')
  assert.equal(qty(null), '')
})
