import test from 'node:test'
import assert from 'node:assert/strict'
import { daysLeft, TRASH_DAYS } from './customerTrash.js'

const day = 24 * 3600 * 1000
const now = Date.parse('2026-12-01T10:00:00Z')

test('recién eliminado: 30 días', () => assert.equal(daysLeft(new Date(now).toISOString(), now), TRASH_DAYS))
test('a mitad de un día cuenta el día entero', () => assert.equal(daysLeft(new Date(now - 29.5 * day).toISOString(), now), 1))
test('pasados los 30 días: 0, nunca negativo', () => assert.equal(daysLeft(new Date(now - 40 * day).toISOString(), now), 0))
test('sin fecha: 30', () => assert.equal(daysLeft(null, now), TRASH_DAYS))
