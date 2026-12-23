import { useEffect, useMemo, useState } from 'react'
import { X, Loader2, Tags, Printer, FileDown, Share2, CheckCircle2, Undo2 } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '../../context/AuthContext'
import { useReceiptLabels, useSetReceiptLabeled } from '../../hooks/useReceiptLabels'
import { MAX_LABELS, changeOption, cleanCount, initialRows, priceOptions, quantityText, totalLabels } from '../../utils/receiptLabels'
import { downloadLabelSheet, shareLabelSheet, rowPriceText } from '../../utils/receiptLabelsPdf'
import { LABEL_SIZES, printLabels } from '../../utils/printLabels'
import { formatPrice } from '../../utils/formatMoney'
import { formatQty } from '../../utils/quantity'
import { formatNumericDate } from '../../utils/formatDate'
import { getErrorMessage } from '../../utils/handleApiError'
import { useT } from '../../i18n'

/**
 * «Para etiquetar» (William, 23-dic-2026). Él registra la factura; las etiquetas las pega otro. Esta pantalla es lo
 * único que esa persona necesita: qué llegó, su código, cuántas y a cuánto se vende. Ni costos, ni márgenes, ni
 * proveedor, ni total. Dos salidas: la lista para el trabajador (PDF / WhatsApp) e imprimir las etiquetas.
 */
export default function ReceiptLabelsModal({ receiptId, onClose }) {
  const t = useT()
  const { user } = useAuth()
  const { data: sheet, isLoading, isError, error } = useReceiptLabels(receiptId)
  const setLabeled = useSetReceiptLabeled()
  const [rows, setRows] = useState(null)
  const [size, setSize] = useState('medium')
  const [busy, setBusy] = useState(false)

  // Las filas editables nacen de la hoja la primera vez (marcar «Etiquetada» no borra lo que se tecleó).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (sheet && rows === null) setRows(initialRows(sheet))
  }, [sheet, rows])

  const total = useMemo(() => totalLabels(rows ?? []), [rows])
  const tooMany = total > MAX_LABELS
  const patch = (productId, fn) => setRows((prev) => prev.map((r) => (r.productId === productId ? fn(r) : r)))
  const qty = (r) => quantityText(r.quantity, r.unit, { one: t('unidad'), many: t('unidades'), format: formatQty })
  const payload = { sheet, rows: rows ?? [], businessName: user?.businessName }

  const onPdf = () => { downloadLabelSheet(payload); toast.success(t('Lista descargada')) }
  const onShare = async () => {
    setBusy(true)
    try {
      const how = await shareLabelSheet(payload)
      if (how === 'desktop') toast.info(t('Descargamos la lista y abrimos WhatsApp con el texto ya escrito: elige a quién mandarla y adjunta el archivo si quieres.'))
    } finally { setBusy(false) }
  }
  const onPrint = () => {
    if (total === 0) { toast.warning(t('Pon cuántas etiquetas quieres de al menos un producto')); return }
    if (!printLabels(rows, size)) toast.error(t('El navegador bloqueó la ventana de impresión. Permite las ventanas emergentes de Eazy Stock y vuelve a intentarlo.'))
  }
  const onMark = async (labeled) => {
    try {
      await setLabeled.mutateAsync({ id: receiptId, labeled })
      toast.success(labeled ? t('Marcada como etiquetada') : t('Vuelve a estar por etiquetar'))
    } catch (err) { toast.error(getErrorMessage(err)) }
  }

  const btn = 'flex items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-60'
  const countInput = 'w-20 rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-center text-sm font-semibold text-gray-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20'

  const priceCell = (r) => {
    const options = priceOptions(r)
    if (options.length === 1) return <span className="font-semibold text-gray-900">{rowPriceText(r)}</span>
    return (
      <select value={r.optionKey} onChange={(e) => patch(r.productId, (row) => changeOption(row, e.target.value))}
        data-testid="labels-price-option" aria-label={t('Qué precio imprimir')}
        className="max-w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-sm font-semibold text-gray-900 outline-none focus:border-blue-600">
        {options.map((o) => (
          <option key={o.key} value={o.key}>
            {o.price == null ? t('precio libre') : formatPrice(o.price)} · {o.label}
          </option>
        ))}
      </select>
    )
  }
  const countCell = (r) => (
    <input type="text" inputMode="numeric" value={r.count} data-testid="labels-count" aria-label={t('Etiquetas')}
      onFocus={(e) => e.target.select()}
      onChange={(e) => patch(r.productId, (row) => ({ ...row, count: e.target.value === '' ? '' : cleanCount(e.target.value) }))}
      className={countInput} />
  )

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-3 sm:p-4" data-testid="labels-modal"
      onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-y-auto rounded-2xl bg-white shadow-2xl lg:overflow-hidden">
        <div className="sticky top-0 z-10 flex flex-shrink-0 items-start justify-between gap-3 rounded-t-2xl border-b border-gray-100 bg-white px-5 py-4 sm:px-6">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600"><Tags size={19} /></div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-gray-900">{t('Para etiquetar')}</h3>
              {sheet && (
                <p className="mt-0.5 text-xs text-gray-500">
                  {t('Recepción #{code}', { code: sheet.code })} · {formatNumericDate(sheet.createdAt)} · {t('{n} producto(s)', { n: sheet.lines.length })}
                </p>
              )}
            </div>
          </div>
          <button onClick={onClose} aria-label={t('Cerrar')} className="rounded-xl p-2 text-gray-400 hover:bg-gray-100"><X size={18} /></button>
        </div>

        {/* En el móvil se desliza la tarjeta entera (la lista no queda aplastada por los botones); en PC, solo la tabla. */}
        <div className="px-5 py-4 sm:px-6 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
          {isLoading || (sheet && rows === null) ? (
            <div className="flex justify-center py-12"><Loader2 size={24} className="animate-spin text-gray-400" /></div>
          ) : isError || !sheet ? (
            <p className="py-8 text-center text-sm text-red-500">{getErrorMessage(error) || t('No pudimos cargar la recepción.')}</p>
          ) : rows.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-500">{t('En esta recepción no queda nada por etiquetar.')}</p>
          ) : (
            <>
              <p className="mb-3 rounded-xl bg-gray-50 px-4 py-2.5 text-xs leading-relaxed text-gray-600 ring-1 ring-gray-100">
                {t('Solo lo que hace falta para etiquetar: producto, código, cuántas llegaron y precio de venta. Aquí no aparecen costos, márgenes, proveedor ni el total de la factura.')}
              </p>

              {sheet.labeledAt && (
                <p className="mb-3 flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800 ring-1 ring-emerald-100" data-testid="labels-done-note">
                  <CheckCircle2 size={16} className="flex-shrink-0" />
                  {t('Etiquetada por {who} el {date}', { who: sheet.labeledByName || '—', date: formatNumericDate(sheet.labeledAt) })}
                </p>
              )}

              {/* PC: tabla */}
              <table className="hidden w-full text-sm md:table">
                <thead>
                  <tr className="border-b border-gray-100 text-left text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                    <th className="pb-2 pr-3">{t('Producto')}</th>
                    <th className="pb-2 pr-3">{t('Código')}</th>
                    <th className="pb-2 pr-3 text-center">{t('Llegaron')}</th>
                    <th className="pb-2 pr-3">{t('Precio de venta')}</th>
                    <th className="pb-2 text-center">{t('Etiquetas')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {rows.map((r) => (
                    <tr key={r.productId} data-testid="labels-row">
                      <td className="py-2.5 pr-3 font-semibold text-gray-900">{r.name}</td>
                      <td className="py-2.5 pr-3 font-mono text-xs text-gray-500">{r.sku || '—'}</td>
                      <td className="py-2.5 pr-3 text-center font-semibold text-gray-800 whitespace-nowrap">{qty(r)}</td>
                      <td className="py-2.5 pr-3">{priceCell(r)}</td>
                      <td className="py-2.5 text-center">{countCell(r)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Móvil: una tarjeta por producto */}
              <div className="space-y-2 md:hidden">
                {rows.map((r) => (
                  <div key={r.productId} className="rounded-xl border border-gray-100 bg-gray-50/60 p-3" data-testid="labels-card">
                    <p className="break-words text-sm font-semibold text-gray-900">{r.name}</p>
                    <p className="mt-0.5 text-xs text-gray-500"><span className="font-mono">{r.sku || '—'}</span> · {t('Llegaron')} <span className="font-semibold text-gray-800">{qty(r)}</span></p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div className="min-w-0">{priceCell(r)}</div>
                      <label className="flex flex-shrink-0 items-center gap-2 text-xs font-medium text-gray-500">{t('Etiquetas')} {countCell(r)}</label>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {sheet && rows?.length > 0 && (
          <div className="flex-shrink-0 border-t border-gray-100 px-5 py-4 sm:px-6">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* Salida 1: la lista */}
              <div className="rounded-xl border border-gray-100 p-3">
                <p className="text-sm font-bold text-gray-900">{t('Lista para el trabajador')}</p>
                <p className="mt-0.5 text-xs text-gray-500">{t('Una hoja con esta tabla y una casilla para ir marcando lo etiquetado.')}</p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <button type="button" onClick={onShare} disabled={busy} data-testid="labels-share"
                    className={`${btn} flex-1 bg-emerald-600 text-white hover:bg-emerald-700`}>
                    {busy ? <Loader2 size={15} className="animate-spin" /> : <Share2 size={15} />} {t('Enviar por WhatsApp')}
                  </button>
                  <button type="button" onClick={onPdf} data-testid="labels-pdf"
                    className={`${btn} border border-gray-200 bg-white text-gray-700 hover:bg-gray-50`}>
                    <FileDown size={15} /> {t('Descargar PDF')}
                  </button>
                </div>
              </div>
              {/* Salida 2: las etiquetas */}
              <div className="rounded-xl border border-gray-100 p-3">
                <p className="text-sm font-bold text-gray-900">{t('Imprimir las etiquetas de esta recepción')}</p>
                <p className={`mt-0.5 text-xs ${tooMany ? 'font-semibold text-red-600' : 'text-gray-500'}`} data-testid="labels-total">
                  {tooMany
                    ? t('Son {n} etiquetas: imprime como máximo {max} de una vez (baja la cantidad de algún producto).', { n: total, max: MAX_LABELS })
                    : t('{n} etiqueta(s) con nombre, código y precio. Cambia la cantidad de cada producto arriba.', { n: total })}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <select value={size} onChange={(e) => setSize(e.target.value)} data-testid="labels-size" aria-label={t('Tamaño de la etiqueta')}
                    className="rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm font-medium text-gray-700 outline-none focus:border-blue-600">
                    <option value="small">{t('Pequeñas ({n} por fila)', { n: LABEL_SIZES.small.perRow })}</option>
                    <option value="medium">{t('Medianas ({n} por fila)', { n: LABEL_SIZES.medium.perRow })}</option>
                    <option value="large">{t('Grandes ({n} por fila)', { n: LABEL_SIZES.large.perRow })}</option>
                  </select>
                  <button type="button" onClick={onPrint} disabled={tooMany} data-testid="labels-print"
                    className={`${btn} flex-1 bg-blue-600 text-white hover:bg-blue-700`}>
                    <Printer size={15} /> {t('Imprimir etiquetas')}
                  </button>
                </div>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-gray-400">{t('Cuando la mercadería ya tenga sus etiquetas, márcala: el dueño lo ve en la recepción.')}</p>
              {sheet.labeledAt ? (
                <button type="button" onClick={() => onMark(false)} disabled={setLabeled.isPending} data-testid="labels-unmark"
                  className={`${btn} border border-gray-200 bg-white text-gray-600 hover:bg-gray-50`}>
                  <Undo2 size={15} /> {t('Quitar la marca')}
                </button>
              ) : (
                <button type="button" onClick={() => onMark(true)} disabled={setLabeled.isPending} data-testid="labels-mark"
                  className={`${btn} bg-gray-900 text-white hover:bg-gray-800`}>
                  {setLabeled.isPending ? <Loader2 size={15} className="animate-spin" /> : <CheckCircle2 size={15} />} {t('Marcar como etiquetada')}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
