// «Para etiquetar» (William, 23-dic-2026): qué precio se imprime y cuántas etiquetas salen.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  MAX_LABELS, changeOption, cleanCount, defaultCount, expandLabels, initialRows, optionOf, priceOptions, quantityText,
  sheetFileName, totalLabels,
} from './receiptLabels.js'

const toma = { productId: 'a', name: 'Toma 4 S/P Gris Ultra', sku: 'F2635', quantity: 2, unit: 'unidad', salePrice: 4, priceIsVariable: false, saleUnits: [] }
const clavo = { productId: 'b', name: 'Clavo 2"', sku: 'F0100', quantity: 300, unit: 'unidad', salePrice: 0.15, priceIsVariable: false,
  saleUnits: [{ name: 'ciento', units: 100, salePrice: 12 }, { name: 'caja', units: 1000, salePrice: 100 }] }
const cable = { productId: 'c', name: 'Cable', sku: 'F0200', quantity: 2.5, unit: 'metro', salePrice: 3, priceIsVariable: false, saleUnits: [] }
const libre = { productId: 'd', name: 'Servicio de corte', sku: 'F0300', quantity: 1, unit: 'unidad', salePrice: 0, priceIsVariable: true, saleUnits: [] }

test('el precio de serie es el de la unidad en que llegó; las formas de venta se pueden elegir', () => {
  assert.deepEqual(priceOptions(toma).map((o) => o.key), ['base'])
  assert.deepEqual(priceOptions(clavo).map((o) => [o.label, o.price]), [['unidad', 0.15], ['ciento', 12], ['caja', 100]])
  assert.equal(optionOf(clavo, 'u0').label, 'ciento')
  assert.equal(optionOf(clavo, 'no-existe').key, 'base')
  assert.equal(priceOptions(libre)[0].price, null)
})

test('una etiqueta por unidad que llegó; de un ciento, las que caben; por medida, una sola', () => {
  assert.equal(defaultCount(toma), 2)
  assert.equal(defaultCount(clavo), 300)
  assert.equal(defaultCount(clavo, 'u0'), 3)
  assert.equal(defaultCount(clavo, 'u1'), 1)
  assert.equal(defaultCount(cable), 1)
  assert.equal(defaultCount({ ...toma, quantity: 0 }), 0)
})

test('la hoja arranca con todo y la cantidad se corrige antes de imprimir', () => {
  const rows = initialRows({ lines: [toma, clavo] })
  assert.deepEqual(rows.map((r) => [r.optionKey, r.count]), [['base', 2], ['base', 300]])
  assert.equal(totalLabels(rows), 302)
  const ciento = changeOption(rows[1], 'u0')
  assert.equal(ciento.count, 3)
  assert.equal(cleanCount('12'), 12)
  assert.equal(cleanCount(''), 0)
  assert.equal(cleanCount('-4'), 4)
  assert.equal(cleanCount('abc'), 0)
  assert.equal(cleanCount(999999), MAX_LABELS)
})

test('las etiquetas salen una a una, con el precio elegido', () => {
  const rows = [{ ...toma, optionKey: 'base', count: 2 }, { ...clavo, optionKey: 'u0', count: 1 }, { ...libre, optionKey: 'base', count: 1 }]
  const labels = expandLabels(rows)
  assert.equal(labels.length, 4)
  assert.deepEqual(labels[0], { name: 'Toma 4 S/P Gris Ultra', sku: 'F2635', price: 4, per: '' })
  assert.deepEqual(labels[2], { name: 'Clavo 2"', sku: 'F0100', price: 12, per: 'ciento' })
  assert.equal(labels[3].price, null)
  assert.throws(() => expandLabels([{ ...toma, optionKey: 'base', count: MAX_LABELS }, { ...clavo, optionKey: 'base', count: 1 }]), /TOO_MANY_LABELS/)
})

test('la cantidad se lee como la dice William: «2 unidades»', () => {
  assert.equal(quantityText(2, 'unidad'), '2 unidades')
  assert.equal(quantityText(1, 'unidad'), '1 unidad')
  assert.equal(quantityText(2.5, 'metro'), '2.5 metro')
  assert.equal(quantityText(3, null, { one: 'unit', many: 'units' }), '3 units')
})

test('el archivo no lleva proveedor ni factura', () => {
  assert.equal(sheetFileName({ code: '4F2A', createdAt: '2026-12-23T10:15:00' }), 'etiquetar-4F2A-2026-12-23.pdf')
})
