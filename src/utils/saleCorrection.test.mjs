import test from 'node:test'
import assert from 'node:assert/strict'
import {
  discountAmountOf, totalWithDiscount, discountChanged, settlementOf, cartFromSale, keepsSaleItem, correctionLines,
  correctionChanges, lineWithGoneUnit, isKeptUnit,
} from './saleCorrection.js'
import { availableFor } from './lots.js'
import { withSaleUnit, baseQuantity } from './saleUnits.js'

test('el descuento de William: 0.6 % no es S/ 0.60', () => {
  assert.equal(discountAmountOf('PERCENTAGE', 0.6, 147.6), 0.89)
  assert.equal(totalWithDiscount(147.6, 'PERCENTAGE', 0.6), 146.71)
  assert.equal(discountAmountOf('FIXED_AMOUNT', 0.6, 147.6), 0.6)
  assert.equal(totalWithDiscount(147.6, 'FIXED_AMOUNT', '0,60'), 147)
})

test('el descuento nunca pasa del subtotal ni del 100 %', () => {
  assert.equal(discountAmountOf('FIXED_AMOUNT', 500, 80), 80)
  assert.equal(discountAmountOf('PERCENTAGE', 150, 80), 80)
  assert.equal(discountAmountOf('PERCENTAGE', 0, 80), 0)
  assert.equal(discountAmountOf(null, 5, 80), 0)
})

test('otro descuento es otro tipo u otro valor; quitarlo también cuenta', () => {
  const sale = { discountType: 'PERCENTAGE', discountValue: 0.6 }
  assert.equal(discountChanged(sale, 'PERCENTAGE', '0.60'), false)
  assert.equal(discountChanged(sale, 'FIXED_AMOUNT', 0.6), true)
  assert.equal(discountChanged(sale, 'PERCENTAGE', ''), true)
  assert.equal(discountChanged({}, 'PERCENTAGE', 0), false)
})

test('la diferencia se cobra, se devuelve o va a la deuda', () => {
  assert.equal(settlementOf({ onCredit: false }, 0.29), 'COLLECT')
  assert.equal(settlementOf({ onCredit: false }, -6.71), 'REFUND')
  assert.equal(settlementOf({ onCredit: true }, -6.71), 'DEBT')
  assert.equal(settlementOf({ onCredit: true }, 0), 'NONE')
})

const sale = {
  items: [
    { id: 'i1', productId: 'a', productName: 'Martillo', productUnit: 'unidad', quantity: 5, unitPrice: 10, unitPriceOverride: 9, lotId: 'l1', lotLabel: 'Agarre: Sí', marks: ['p1'] },
    { id: 'i2', productId: 'b', productName: 'Clavo', productUnit: 'unidad', quantity: 200, unitPrice: 0.12, saleUnitName: 'ciento', saleUnitFactor: 100, saleUnitQuantity: 2, saleUnitPrice: 12 },
    { id: 'i3', productId: 'c', productName: 'Tornillo', productUnit: 'unidad', quantity: 50, unitPrice: 0.2, saleUnitName: 'caja', saleUnitFactor: 50, saleUnitQuantity: 1, saleUnitPrice: 10 },
    { id: 'i4', productId: 'z', productName: 'Borrado', productSku: 'Z-1', productUnit: 'unidad', quantity: 1, unitPrice: 3 },
  ],
}
const products = {
  a: { id: 'a', name: 'Martillo', unit: 'unidad', salePrice: 10, currentStock: 7, looseStock: 4, lots: [{ id: 'l1', label: 'Agarre: Sí', quantity: 3 }] },
  b: { id: 'b', name: 'Clavo', unit: 'unidad', salePrice: 0.15, currentStock: 800, saleUnits: [{ id: 'u1', name: 'ciento', units: 100, salePrice: 13 }] },
  c: { id: 'c', name: 'Tornillo', unit: 'unidad', salePrice: 0.2, currentStock: 10, saleUnits: [] },
}

test('la venta vuelve al carrito como se cobró, y el stock cuenta lo que ella misma se llevó', () => {
  const cart = cartFromSale(sale, products)
  const [martillo, clavo, tornillo, borrado] = cart
  assert.equal(martillo.quantity, 5)
  assert.equal(martillo.unitPrice, 9)
  assert.equal(martillo.lotId, 'l1')
  assert.deepEqual(martillo.marks, ['p1'])
  assert.equal(martillo.product.currentStock, 12)
  assert.equal(availableFor(martillo), 8)            // 3 que quedan en el lote + 5 de esta venta
  assert.equal(martillo.product.looseStock, 4)
  assert.equal(clavo.saleUnitId, 'u1')
  assert.equal(clavo.quantity, 2)
  assert.equal(clavo.unitPrice, 12)                  // lo que se cobró, no el precio de hoy
  assert.equal(baseQuantity(clavo), 200)
  assert.equal(clavo.product.currentStock, 1000)
  assert.ok(isKeptUnit(tornillo.saleUnitId))         // el producto ya no tiene «caja»: se conserva la de entonces
  assert.equal(baseQuantity(tornillo), 50)
  assert.equal(borrado.product.locked, true)
  assert.equal(borrado.product.name, 'Borrado')
  assert.equal(products.a.currentStock, 7)           // no toca lo que vino del API
})

test('lo que viaja: la línea conservada con su id; al cambiar de forma es una línea nueva', () => {
  const cart = cartFromSale(sale, products)
  cart[0] = { ...cart[0], quantity: 3 }
  cart[1] = withSaleUnit(cart[1], null)              // de «ciento» a suelto
  const lines = correctionLines(cart.slice(0, 3), (l) => l.marks)
  assert.deepEqual(lines[0], { saleItemId: 'i1', productId: 'a', quantity: 3, unitPrice: 9, lotId: 'l1', marks: ['p1'] })
  assert.equal(keepsSaleItem(cart[1]), false)
  assert.deepEqual(lines[1], { productId: 'b', quantity: 1, unitPrice: 0.15 })
  assert.deepEqual(lines[2], { saleItemId: 'i3', productId: 'c', quantity: 1, unitPrice: 10 })   // la forma de entonces no se manda
  assert.equal(lineWithGoneUnit(cart), null)
  // y si vuelve a su forma, vuelve a ser la misma línea
  assert.equal(keepsSaleItem(withSaleUnit(cart[1], 'u1')), true)
  // una línea NUEVA no puede usar una forma que ya no existe
  const extra = { product: cart[2].product, quantity: 1, saleUnitId: cart[2].saleUnitId, unitPrice: 10 }
  assert.equal(lineWithGoneUnit([...cart, extra]), extra)
})

test('el resumen dice qué se quitó, qué se añadió y qué cambió', () => {
  const cart = cartFromSale(sale, products)
  const next = [
    { ...cart[0], quantity: 3 },                                       // cambia la cantidad
    cart[2],                                                           // igual: no sale
    { product: { id: 'n', name: 'Sierra' }, quantity: 1, unitPrice: 30, lotId: null },   // nueva
  ]
  const changes = correctionChanges(sale, next, { unitNameOf: () => 'unidad' })
  assert.deepEqual(changes.map((c) => [c.kind, c.name]), [['removed', 'Clavo'], ['removed', 'Borrado'], ['changed', 'Martillo'], ['added', 'Sierra']])
  assert.equal(changes[0].before.quantity, 2)
  assert.equal(changes[0].before.unitName, 'ciento')
  assert.equal(changes[2].before.quantity, 5)
  assert.equal(changes[2].after.quantity, 3)
  assert.equal(correctionChanges(sale, cart).length, 0)
})
