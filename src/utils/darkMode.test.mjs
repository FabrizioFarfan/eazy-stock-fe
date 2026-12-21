// Modo oscuro: un fondo claro de Tailwind usado en la app tiene que tener su línea `html.dark .clase`
// en index.css. Si falta, en dark queda fondo blanco con letra blanca (Frank, 21-dic-2026).
// El dark de Eazy Stock va por CSS global, no con `dark:` en el JSX: una clase con opacidad
// (`bg-white/95`) es OTRA clase y necesita su propia línea.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const SRC = new URL('..', import.meta.url).pathname
const css = readFileSync(join(SRC, 'index.css'), 'utf8')

// La landing pública tiene su propio tema (siempre oscuro o siempre claro, con sus clases).
const SKIP = /(^|\/)(landing|Landing)|FeaturesPage|LandingPage/

function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) return files(p)
    return p.endsWith('.jsx') && !SKIP.test(p) ? [p] : []
  })
}

const HUES = 'gray|slate|zinc|neutral|stone|blue|sky|indigo|cyan|teal|emerald|green|lime|yellow|amber|orange|red|rose|pink|purple|violet|fuchsia'
// Fondos claros: blanco (opaco o desde /50) y los tonos 50, 100 y 200, también en hover.
const LIGHT = new RegExp(`(?<![\\w:/-])((?:hover:)?bg-(?:white(?:/(?:[5-9]\\d|100))?|(?:${HUES})-(?:50|100|200)(?:/\\d+)?))(?![\\w/-])`, 'g')

const escape = (cls) => cls.replace(/[:/]/g, '\\$&')
const isMapped = (cls) => {
  const sel = `html.dark .${escape(cls)}${cls.startsWith('hover:') ? ':hover' : ''}`
  return new RegExp(`${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*[,{]`).test(css)
}

test('cada fondo claro usado en la app tiene su color en modo oscuro (index.css)', () => {
  const missing = new Map()
  for (const f of files(SRC)) {
    for (const [, cls] of readFileSync(f, 'utf8').matchAll(LIGHT)) {
      if (!isMapped(cls)) missing.set(cls, [...(missing.get(cls) ?? []), f.replace(SRC, '')])
    }
  }
  const report = [...missing].map(([cls, where]) => `  ${cls} → ${[...new Set(where)].slice(0, 3).join(', ')}`).join('\n')
  assert.equal(missing.size, 0, `Fondos claros sin línea «html.dark» en index.css (en dark se ven blancos):\n${report}`)
})
