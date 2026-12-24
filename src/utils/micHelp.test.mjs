import test from 'node:test'
import assert from 'node:assert/strict'
import { micDevice, micSteps, micErrorKind, isHold, micModalFor } from './micHelp.js'

test('micDevice reconoce iPhone, iPad moderno, Android y PC', () => {
  assert.equal(micDevice('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) Safari/604.1'), 'ios')
  assert.equal(micDevice('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15', 5), 'ios')
  assert.equal(micDevice('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15', 0), 'desktop')
  assert.equal(micDevice('Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/131.0 Mobile'), 'android')
  assert.equal(micDevice('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0'), 'desktop')
})

test('micSteps: en iPhone con el dictado apagado, ese paso va primero', () => {
  assert.match(micSteps('ios', 'service')[0], /dictado/)
  assert.match(micSteps('ios', 'blocked')[0], /Safari/)
  assert.ok(micSteps('android').some((s) => /Permisos/.test(s)))
  for (const d of ['ios', 'android', 'desktop']) assert.match(micSteps(d).at(-1), /Probar de nuevo/)
})

test('micErrorKind separa bloqueo, servicio apagado y silencio', () => {
  assert.equal(micErrorKind('not-allowed'), 'blocked')
  assert.equal(micErrorKind('service-not-allowed'), 'service')
  assert.equal(micErrorKind('no-speech'), 'silence')
  assert.equal(micErrorKind('aborted'), null)
  assert.equal(micErrorKind('network'), 'unsupported')
  assert.equal(isHold(1000, 1200), false)
  assert.equal(isHold(1000, 1900), true)
})

test('micModalFor: en Brave cualquier fallo es «este navegador no puede oírte»', () => {
  assert.equal(micModalFor('blocked', true), 'unsupported')
  assert.equal(micModalFor('service', true), 'unsupported')
  assert.equal(micModalFor('blocked', false), 'blocked')
  assert.equal(micModalFor('silence', true), null)
})
