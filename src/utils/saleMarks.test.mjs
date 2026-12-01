import test from 'node:test'
import assert from 'node:assert/strict'
import { perSaleParams, defaultMarks, lineMarks, toggleMark, marksField } from './saleMarks.js'

const socio = { id: 'p1', name: 'Comisión socio', type: 'YES_NO', perSale: true }
const artesanal = { id: 'p2', name: 'Artesanal', type: 'YES_NO', perSale: false }
const color = { id: 'p3', name: 'Color', type: 'OPTIONS', perSale: true }
const params = perSaleParams([socio, artesanal, color])
const conSocio = { id: 'a', attributes: { 'comisión SOCIO': 'si' } }
const sinSocio = { id: 'b', attributes: { Artesanal: 'Sí' } }

test('solo los Sí/No de cada venta', () => {
  assert.deepEqual(params.map((p) => p.id), ['p1'])
})

test('de serie sale lo que tiene el producto (sin mirar mayúsculas ni tildes del valor)', () => {
  assert.deepEqual(defaultMarks(conSocio, params), ['p1'])
  assert.deepEqual(defaultMarks(sinSocio, params), [])
  assert.deepEqual(lineMarks({ product: conSocio }, params), ['p1'])
})

test('tocar el interruptor manda sobre lo de serie, en los dos sentidos', () => {
  const off = toggleMark({ product: conSocio }, params, 'p1', false)
  assert.deepEqual(off.marks, [])
  assert.deepEqual(lineMarks(off, params), [])
  const on = toggleMark({ product: sinSocio }, params, 'p1', true)
  assert.deepEqual(lineMarks(on, params), ['p1'])
})

test('una marca de un parámetro que ya no es de cada venta no viaja', () => {
  assert.deepEqual(lineMarks({ product: sinSocio, marks: ['p1', 'p2'] }, params), ['p1'])
})

test('sin parámetros de cada venta no se manda marks (el API pone lo de serie)', () => {
  assert.deepEqual(marksField({ product: conSocio }, []), {})
  assert.deepEqual(marksField({ product: conSocio }, params), { marks: ['p1'] })
  assert.deepEqual(marksField({ product: conSocio, marks: [] }, params), { marks: [] })
})
