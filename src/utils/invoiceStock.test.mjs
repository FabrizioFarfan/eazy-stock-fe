import test from 'node:test'
import assert from 'node:assert/strict'
import { invoiceShortages, invoiceable } from './invoiceStock.js'

const base = (l) => l.quantity * (l.factor ?? 1)
const p = (id, invoiceStock, currentStock = 100) => ({ id, name: id, invoiceStock, currentStock })

test('sin faltantes cuando lo pedido cabe en el stock con factura', () => {
  assert.deepEqual(invoiceShortages([{ product: p('a', 10), quantity: 10 }], base), [])
})

test('falta cuando se pide más de lo que hay con factura', () => {
  const out = invoiceShortages([{ product: p('a', 4), quantity: 5 }], base)
  assert.equal(out.length, 1)
  assert.equal(out[0].needed, 5)
  assert.equal(out[0].available, 4)
})

test('las líneas del mismo producto se suman (suelto + por ciento)', () => {
  const prod = p('a', 150)
  const cart = [{ product: prod, quantity: 1, factor: 100 }, { product: prod, quantity: 60 }]
  const out = invoiceShortages(cart, base)
  assert.equal(out.length, 1)
  assert.equal(out[0].needed, 160)
})

test('producto con 0 con factura falta siempre; sin el dato no se juzga', () => {
  assert.equal(invoiceShortages([{ product: p('a', 0), quantity: 1 }], base).length, 1)
  assert.equal(invoiceShortages([{ product: { id: 'b', name: 'b' }, quantity: 1 }], base).length, 0)
})

test('decimales sin ruido de coma flotante', () => {
  const prod = p('a', 0.3)
  assert.equal(invoiceShortages([{ product: prod, quantity: 0.1 }, { product: prod, quantity: 0.2 }], base).length, 0)
})

test('lo facturable es lo menor entre factura y stock', () => {
  assert.equal(invoiceable(p('a', 40, 30)), 30)
  assert.equal(invoiceable(p('a', 5, 30)), 5)
  assert.equal(invoiceable(p('a', 5, -2)), 0)
})
