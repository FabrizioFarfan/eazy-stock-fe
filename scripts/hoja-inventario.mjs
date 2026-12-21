// La «Hoja de inventario» para imprimir (Fabrizio, 21-dic-2026): el dueño escribe a mano lo que tiene, por bloques de
// proveedor, y le toma una foto en «Productos › Cargar con fotos». La IA lee mejor si sigue este formato.
//
//   node scripts/hoja-inventario.mjs   → public/hoja-inventario.pdf (se sirve en eazy-stock.com/hoja-inventario.pdf;
//                                        la web y las apps enlazan a ese archivo)
//
// Si cambias el formato, cambia también lo que el prompt de la IA describe (AnthropicPhotoCatalogAi en el BE).
import { jsPDF } from 'jspdf'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const out = fileURLToPath(new URL('../public/hoja-inventario.pdf', import.meta.url))

const doc = new jsPDF({ unit: 'mm', format: 'a4' })
const W = 210
const M = 12
const INK = [17, 24, 39]
const MUTED = [107, 114, 128]
const LINE = [156, 163, 175]
const BLUE = [37, 99, 235]

// columnas: producto ancho, el resto estrecho
const COLS = [
  { title: 'PRODUCTO', w: 92 },
  { title: 'CANTIDAD', w: 28 },
  { title: 'COSTO', w: 28 },
  { title: 'PRECIO DE VENTA', w: W - 2 * M - 92 - 28 - 28 },
]

function header() {
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(15)
  doc.setTextColor(...INK)
  doc.text('HOJA DE INVENTARIO', M, 16)
  doc.setFontSize(9)
  doc.setTextColor(...BLUE)
  doc.text('Eazy Stock', W - M, 16, { align: 'right' })
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  doc.setTextColor(...MUTED)
  doc.text([
    'Escribe el nombre del proveedor arriba y debajo los productos que le compras. Un bloque por proveedor.',
    'Cuando termines, tómale una foto en Eazy Stock › Productos › Cargar con fotos. Letra clara, una línea por producto.',
  ], M, 22)
}

/** Un bloque: «PROVEEDOR: ____» y la tabla con `rows` renglones vacíos. Devuelve dónde termina. */
function block(y, rows) {
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.setTextColor(...INK)
  doc.text('PROVEEDOR:', M, y + 5)
  doc.setDrawColor(...INK)
  doc.setLineWidth(0.4)
  doc.line(M + 27, y + 5.5, W - M, y + 5.5)

  const top = y + 9
  const head = 7
  const rowH = 8.2
  doc.setFillColor(243, 244, 246)
  doc.rect(M, top, W - 2 * M, head, 'F')
  doc.setFontSize(8)
  doc.setTextColor(...INK)
  let x = M
  for (const c of COLS) {
    doc.text(c.title, x + 2, top + 4.7)
    x += c.w
  }
  doc.setDrawColor(...LINE)
  doc.setLineWidth(0.2)
  const bottom = top + head + rows * rowH
  doc.rect(M, top, W - 2 * M, bottom - top)
  for (let i = 0; i <= rows; i += 1) doc.line(M, top + head + i * rowH, W - M, top + head + i * rowH)
  x = M
  for (const c of COLS.slice(0, -1)) {
    x += c.w
    doc.line(x, top, x, bottom)
  }
  return bottom
}

function page() {
  header()
  let y = 30
  y = block(y, 13) + 6
  block(y, 13)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7.5)
  doc.setTextColor(...MUTED)
  doc.text('Si no sabes el costo o el precio, déjalo vacío. La cantidad es lo que tienes hoy.', W / 2, 290, { align: 'center' })
}

page()
doc.addPage()
page()

writeFileSync(out, Buffer.from(doc.output('arraybuffer')))
console.log('→', out)
