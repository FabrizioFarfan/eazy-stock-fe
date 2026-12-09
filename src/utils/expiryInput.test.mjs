import test from 'node:test'
import assert from 'node:assert/strict'
import { parseExpiry, addMonths, expiryWarning, expiryConflict, expiryFields } from './expiryInput.js'

test('se teclea como viene en el envase', () => {
  assert.equal(parseExpiry('31/03/27'), '2027-03-31')
  assert.equal(parseExpiry('31-03-2027'), '2027-03-31')
  assert.equal(parseExpiry('1.3.27'), '2027-03-01')
  assert.equal(parseExpiry('31 03 27'), '2027-03-31')
  assert.equal(parseExpiry('310327'), '2027-03-31')
  assert.equal(parseExpiry('31032027'), '2027-03-31')
  assert.equal(parseExpiry('2027-03-31'), '2027-03-31')
})

test('solo mes y año = último día de ese mes', () => {
  assert.equal(parseExpiry('03/27'), '2027-03-31')
  assert.equal(parseExpiry('3/2027'), '2027-03-31')
  assert.equal(parseExpiry('0327'), '2027-03-31')
  assert.equal(parseExpiry('02/28'), '2028-02-29')   // bisiesto
  assert.equal(parseExpiry('02/27'), '2027-02-28')
  assert.equal(parseExpiry('032027'), '2027-03-31')  // mmaaaa: «03/20/27» no existe como fecha
})

test('vacío es «sin fecha»; lo que no se entiende es null', () => {
  assert.equal(parseExpiry(''), '')
  assert.equal(parseExpiry('   '), '')
  assert.equal(parseExpiry(null), '')
  for (const bad of ['31/02/27', '13/27', '00/27', 'marzo', '32/01/27', '1', '12345', '31/03/1999', '3/7']) {
    assert.equal(parseExpiry(bad), null, bad)
  }
})

test('atajos: +6 meses, +1 año, +2 años', () => {
  assert.equal(addMonths('2026-12-09', 6), '2027-06-09')
  assert.equal(addMonths('2026-12-09', 12), '2027-12-09')
  assert.equal(addMonths('2026-12-09', 24), '2028-12-09')
  assert.equal(addMonths('2026-08-31', 6), '2027-02-28')
})

test('aviso suave: ya pasó o vence en menos de 30 días', () => {
  assert.equal(expiryWarning('2026-12-08', '2026-12-09'), 'past')
  assert.equal(expiryWarning('2026-12-09', '2026-12-09'), 'soon')
  assert.equal(expiryWarning('2027-01-07', '2026-12-09'), 'soon')
  assert.equal(expiryWarning('2027-01-08', '2026-12-09'), null)
  assert.equal(expiryWarning('', '2026-12-09'), null)
})

test('solo se pregunta si el producto tenía OTRA fecha y queda stock de antes', () => {
  const leche = { expirationDate: '2027-03-31', currentStock: 12 }
  assert.deepEqual(expiryConflict(leche, '2027-06-30'), { old: '2027-03-31', incoming: '2027-06-30', earliest: '2027-03-31' })
  assert.equal(expiryConflict(leche, '2027-03-31'), null)
  assert.equal(expiryConflict({ ...leche, currentStock: 0 }, '2027-06-30'), null)
  assert.equal(expiryConflict({ currentStock: 12 }, '2027-06-30'), null)
  assert.equal(expiryConflict(leche, ''), null)
})

test('lo que viaja en la línea', () => {
  const leche = { expirationDate: '2027-03-31', currentStock: 12 }
  assert.deepEqual(expiryFields(leche, '', 'new'), {})
  assert.deepEqual(expiryFields(leche, '2027-06-30'), { expirationDate: '2027-06-30' })
  assert.deepEqual(expiryFields(leche, '2027-06-30', 'new'), { expirationDate: '2027-06-30', keepProductExpiration: false })
  assert.deepEqual(expiryFields(leche, '2027-06-30', 'old'), { expirationDate: '2027-06-30', keepProductExpiration: true })
  assert.deepEqual(expiryFields({ currentStock: 0 }, '2027-06-30', 'old'), { expirationDate: '2027-06-30' })
})
