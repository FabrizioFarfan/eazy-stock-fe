// «Lista para el trabajador» (William, 23-dic-2026): PDF de una hoja con lo que llegó en la recepción y una casilla
// por producto para ir marcando lo etiquetado. Lleva nombre, código, cantidad y precio de venta: ni costos, ni
// márgenes, ni proveedor, ni total de la factura. En el celular viaja adjunto por la hoja de compartir; en la
// computadora se descarga y se abre WhatsApp con la lista ya escrita.

import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import { formatQty } from './quantity'
import { formatPrice } from './formatMoney'
import { formatNumericDate } from './formatDate'
import { optionOf, quantityText, sheetFileName } from './receiptLabels'
import { t } from '../i18n'

const GRAY = [107, 114, 128]
const DARK = [17, 24, 39]

const qty = (row) => quantityText(row.quantity, row.unit, { one: t('unidad'), many: t('unidades'), format: formatQty })

/** El precio de la fila como va en la hoja: «S/ 4.00», «S/ 12.00 el ciento» o «precio libre». */
export function rowPriceText(row) {
  const option = optionOf(row, row.optionKey)
  if (option.price == null) return t('precio libre')
  return option.key === 'base' ? formatPrice(option.price) : t('{price} por {unit}', { price: formatPrice(option.price), unit: option.label })
}

export const sheetTitle = (sheet) => t('Recepción #{code}', { code: sheet.code })

/** @returns {jsPDF} */
export function buildLabelSheetPdf({ sheet, rows, businessName }) {
  const doc = new jsPDF()
  const pageW = doc.internal.pageSize.getWidth()
  const pageH = doc.internal.pageSize.getHeight()
  const mx = 14
  let y = 18

  doc.setFont(undefined, 'bold'); doc.setFontSize(16); doc.setTextColor(...DARK)
  doc.text(t('Para etiquetar'), mx, y)
  doc.setFont(undefined, 'normal'); doc.setFontSize(10); doc.setTextColor(...GRAY)
  doc.text(`${sheetTitle(sheet)} · ${formatNumericDate(sheet.createdAt)}`, mx, y + 6)
  if (businessName) doc.text(businessName, pageW - mx, y, { align: 'right' })
  y += 11
  doc.setDrawColor(229, 231, 235); doc.setLineWidth(0.4)
  doc.line(mx, y, pageW - mx, y)
  y += 4

  // Hasta ~28 productos caben en una hoja; con más, la letra baja para que siga siendo una sola mientras se pueda.
  const dense = rows.length > 26
  autoTable(doc, {
    startY: y,
    head: [['', t('Producto'), t('Código'), t('Llegaron'), t('Precio de venta')]],
    body: rows.map((r) => ['', r.name, r.sku || '—', qty(r), rowPriceText(r)]),
    styles: { fontSize: dense ? 8.5 : 10, cellPadding: dense ? 1.8 : 2.8, textColor: DARK, valign: 'middle', lineColor: [229, 231, 235], lineWidth: 0.2 },
    headStyles: { fillColor: [243, 244, 246], textColor: GRAY, fontStyle: 'bold', fontSize: 8 },
    columnStyles: {
      0: { cellWidth: 10 },
      2: { cellWidth: 26, font: 'courier' },
      3: { cellWidth: 28, halign: 'center', fontStyle: 'bold' },
      4: { cellWidth: 48, halign: 'right', fontStyle: 'bold' },
    },
    margin: { left: mx, right: mx, bottom: 16 },
    // La casilla para marcar lo ya etiquetado.
    didDrawCell: (data) => {
      if (data.section !== 'body' || data.column.index !== 0) return
      const size = dense ? 3.6 : 4.4
      doc.setDrawColor(...GRAY); doc.setLineWidth(0.35)
      doc.rect(data.cell.x + (data.cell.width - size) / 2, data.cell.y + (data.cell.height - size) / 2, size, size)
    },
  })

  doc.setFontSize(8.5); doc.setTextColor(...GRAY)
  doc.text(t('{n} producto(s)', { n: rows.length }), mx, Math.min(doc.lastAutoTable.finalY + 6, pageH - 8))
  return doc
}

const fileName = (sheet) => sheetFileName(sheet, t('etiquetar'))
export const labelSheetBlob = (p) => buildLabelSheetPdf(p).output('blob')
export const downloadLabelSheet = (p) => buildLabelSheetPdf(p).save(fileName(p.sheet))

/** La lista como texto: el trabajador la lee en el chat aunque el archivo no llegue. */
export function labelSheetMessage({ sheet, rows }) {
  return [
    `*${t('Para etiquetar')}* · ${sheetTitle(sheet)} · ${formatNumericDate(sheet.createdAt)}`,
    '',
    ...rows.map((r) => `☐ ${r.sku ? `[${r.sku}] ` : ''}${r.name} — ${qty(r)} — ${rowPriceText(r)}`),
  ].join('\n')
}

function canShareFiles(file) {
  try { return typeof navigator !== 'undefined' && !!navigator.canShare && navigator.canShare({ files: [file] }) }
  catch { return false }
}

/**
 * @returns {Promise<'shared'|'cancelled'|'desktop'>}
 *  shared → hoja de compartir del teléfono con el PDF adjunto; desktop → PDF descargado y WhatsApp abierto con la lista.
 */
export async function shareLabelSheet(p) {
  const message = labelSheetMessage(p)
  const file = new File([labelSheetBlob(p)], fileName(p.sheet), { type: 'application/pdf' })
  if (canShareFiles(file)) {
    try {
      await navigator.share({ files: [file], title: `${t('Para etiquetar')} · ${sheetTitle(p.sheet)}`, text: message })
      return 'shared'
    } catch (e) {
      if (e?.name === 'AbortError') return 'cancelled'
    }
  }
  downloadLabelSheet(p)
  window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank', 'noopener')
  return 'desktop'
}
