// Imprimir las etiquetas de una recepción (William, 23-dic-2026): nombre, código y precio de venta, tantas como
// unidades llegaron, todas de un tirón. Antes las hacía él a mano fuera del sistema. Se arma un HTML propio en una
// ventana aparte (como las cotizaciones) y se abre el diálogo de impresión: vale para hoja A4 de etiquetas adhesivas,
// papel normal para recortar, o «Guardar como PDF».

import { formatPrice } from './formatMoney'
import { expandLabels } from './receiptLabels'
import { t, getLang } from '../i18n'

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ))
}

/** Tamaños: cuántas por fila en A4 y el alto de cada una (mm). */
export const LABEL_SIZES = {
  small:  { perRow: 5, height: 21, name: 7.5, price: 12 },
  medium: { perRow: 3, height: 34, name: 9.5, price: 19 },
  large:  { perRow: 2, height: 48, name: 12, price: 28 },
}

/** El HTML completo de la hoja de etiquetas (se prueba sin abrir ventana). */
export function labelsHtml(rows, size = 'medium') {
  const s = LABEL_SIZES[size] ?? LABEL_SIZES.medium
  const labels = expandLabels(rows)
  const cells = labels.map((l) => `<div class="label">
      <p class="name">${escapeHtml(l.name)}</p>
      <div class="foot">
        <span class="sku">${escapeHtml(l.sku)}</span>
        ${l.price == null ? '' : `<span class="price">${escapeHtml(formatPrice(l.price))}${l.per ? `<small> / ${escapeHtml(l.per)}</small>` : ''}</span>`}
      </div>
    </div>`).join('')
  return `<!doctype html><html lang="${getLang()}"><head><meta charset="utf-8">
<title>${escapeHtml(t('Etiquetas'))}</title>
<style>
  @page { size: A4; margin: 8mm; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: Arial, Helvetica, sans-serif; color: #111; }
  .sheet { display: grid; grid-template-columns: repeat(${s.perRow}, 1fr); gap: 0; }
  .label { height: ${s.height}mm; padding: 2mm 2.5mm; border: 0.2mm dashed #9ca3af; display: flex; flex-direction: column;
    justify-content: space-between; overflow: hidden; break-inside: avoid; page-break-inside: avoid; }
  .name { margin: 0; font-size: ${s.name}pt; font-weight: 700; line-height: 1.15; overflow: hidden;
    display: -webkit-box; -webkit-line-clamp: ${size === 'small' ? 2 : 3}; -webkit-box-orient: vertical; }
  .foot { display: flex; align-items: flex-end; justify-content: space-between; gap: 2mm; }
  .sku { font-family: "Courier New", monospace; font-size: ${Math.max(s.name - 1.5, 6)}pt; color: #374151; white-space: nowrap; }
  .price { font-size: ${s.price}pt; font-weight: 800; line-height: 1; white-space: nowrap; }
  .price small { font-size: 45%; font-weight: 600; }
  @media screen { body { background: #f3f4f6; padding: 12px; } .sheet { background: #fff; max-width: 194mm; margin: 0 auto; } }
</style></head><body><div class="sheet">${cells}</div>
<script>window.onload = function () { setTimeout(function () { window.focus(); window.print(); }, 150); };</script>
</body></html>`
}

/** Abre la ventana con las etiquetas y lanza la impresión. false si el navegador bloqueó la ventana. */
export function printLabels(rows, size = 'medium') {
  const html = labelsHtml(rows, size)
  const win = window.open('', '_blank')
  if (!win) return false
  win.document.write(html)
  win.document.close()
  return true
}
