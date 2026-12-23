import { useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Eye, EyeOff, GripVertical, Loader2, Plus, RotateCcw, Trash2, X } from 'lucide-react'
import { useT } from '../../i18n'
import {
  addCustom, addPiece, cellText, cleanColumns, genericColumns, isCustom, isExtra, moveColumn, pieceOf, removeColumn,
  renameColumn, sampleRows, setFixed, sparePieces, toggleColumn,
} from '../../utils/vouchers'

/**
 * «Tu Excel» (nota 301): el Excel se arma como un rompecabezas. Cada columna es una pieza que se arrastra para
 * ordenarla (o se mueve con las flechas), se enciende o se apaga y se le cambia el título. A la derecha, cómo va a
 * quedar, con tres filas de ejemplo. Una configuración para compras y otra para ventas.
 */
export default function ExcelBuilder({ settings, initialSide = 'purchases', onSave, onClose }) {
  const t = useT()
  const [side, setSide] = useState(initialSide)
  const [purchase, setPurchase] = useState(settings?.purchaseColumns ?? genericColumns(false))
  const [sale, setSale] = useState(settings?.saleColumns ?? genericColumns(true))
  const [taxOn, setTaxOn] = useState(settings?.salesTaxPercent != null)
  const [taxPercent, setTaxPercent] = useState(String(settings?.salesTaxPercent ?? 18))
  const [customName, setCustomName] = useState('')
  const [saving, setSaving] = useState(false)
  const [drag, setDrag] = useState(null) // { from, over }
  const listRef = useRef(null)
  const scrollRef = useRef(null)

  const sales = side === 'sales'
  const columns = sales ? sale : purchase
  const setColumns = (next) => (sales ? setSale(typeof next === 'function' ? next(sale) : next) : setPurchase(typeof next === 'function' ? next(purchase) : next))
  const spare = sparePieces(columns)
  const shown = columns.filter((c) => c.on)
  const rows = useMemo(() => sampleRows(sales), [sales])

  // Arrastrar con el ratón o con el dedo: mientras se arrastra se mira sobre qué pieza está el puntero.
  const startDrag = (e, index) => {
    e.preventDefault()
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setDrag({ from: index, over: index })
  }
  const moveDrag = (e) => {
    if (!drag) return
    // cerca del borde, la lista se desliza sola: así se puede llevar una pieza de abajo hasta arriba con el dedo
    const pane = scrollRef.current?.getBoundingClientRect()
    if (pane && e.clientY < pane.top + 56) scrollRef.current.scrollTop -= 16
    else if (pane && e.clientY > pane.bottom - 56) scrollRef.current.scrollTop += 16
    const items = Array.from(listRef.current?.querySelectorAll('[data-piece]') ?? [])
    let over = drag.over
    items.forEach((el, i) => {
      const box = el.getBoundingClientRect()
      if (e.clientY >= box.top && e.clientY <= box.bottom) over = i
    })
    if (items.length && e.clientY < items[0].getBoundingClientRect().top) over = 0
    if (items.length && e.clientY > items[items.length - 1].getBoundingClientRect().bottom) over = items.length - 1
    if (over !== drag.over) setDrag({ ...drag, over })
  }
  const endDrag = () => {
    if (drag && drag.from !== drag.over) setColumns((c) => moveColumn(c, drag.from, drag.over))
    setDrag(null)
  }

  const save = async () => {
    setSaving(true)
    const percent = Number(String(taxPercent).replace(',', '.'))
    try {
      await onSave({
        purchaseColumns: cleanColumns(purchase, false),
        saleColumns: cleanColumns(sale, true),
        salesTaxPercent: taxOn && Number.isFinite(percent) && percent > 0 ? percent : null,
      })
      onClose()
    } catch {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[70] flex h-[100dvh] items-stretch justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-5" data-testid="excel-builder">
      <div className="flex w-full max-w-6xl flex-col bg-white shadow-2xl sm:max-h-[92vh] sm:rounded-3xl">
        <div className="flex flex-wrap items-center gap-3 border-b border-gray-100 px-5 py-4">
          <div className="order-1 min-w-0 flex-1">
            <h3 className="text-lg font-bold text-gray-900">{t('Tu Excel')}</h3>
            <p className="hidden text-xs text-gray-500 md:block">{t('Arma tu Excel como un rompecabezas: ordena las columnas, apaga las que no usas y ponles el nombre que usa tu contador.')}</p>
          </div>
          <div className="order-3 flex w-full rounded-xl bg-gray-100 p-1 text-sm font-bold md:order-2 md:w-auto">
            {[['purchases', 'Compras'], ['sales', 'Ventas']].map(([key, label]) => (
              <button key={key} onClick={() => setSide(key)} data-testid={`builder-tab-${key}`}
                className={`flex-1 rounded-lg px-4 py-1.5 ${side === key ? 'bg-white text-blue-700 shadow-sm' : 'text-gray-500'}`}>{t(label)}</button>
            ))}
          </div>
          <button onClick={onClose} aria-label={t('Cerrar')} className="order-2 rounded-full p-2 text-gray-400 hover:bg-gray-100 md:order-3"><X size={18} /></button>
        </div>

        <div ref={scrollRef} className="grid min-h-0 flex-1 grid-cols-1 gap-5 overflow-y-auto px-5 py-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          {/* Las piezas */}
          <div className="order-2 flex flex-col gap-3 lg:order-1">
            <p className="text-xs font-bold uppercase tracking-wide text-gray-400">{t('Tus columnas, en orden')}</p>
            <ul ref={listRef} className="flex flex-col gap-1.5" onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag}>
              {columns.map((c, i) => {
                const dragging = drag?.from === i
                const target = drag && drag.over === i && drag.from !== i
                return (
                  <li key={c.key} data-piece={c.key}
                    className={`flex items-center gap-1.5 rounded-xl border px-1.5 py-1.5 ${dragging ? 'border-blue-400 bg-blue-50 shadow-md' : target
                      ? 'border-blue-400 border-dashed bg-blue-50/50' : c.on ? 'border-gray-200 bg-white' : 'border-gray-100 bg-gray-50'}`}>
                    <button onPointerDown={(e) => startDrag(e, i)} aria-label={t('Arrastrar para mover')} title={t('Arrastrar para mover')}
                      className="flex h-9 w-7 flex-shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 active:cursor-grabbing">
                      <GripVertical size={16} />
                    </button>
                    <div className="min-w-0 flex-1">
                      <input value={c.title} onChange={(e) => setColumns((cols) => renameColumn(cols, c.key, e.target.value))} maxLength={60}
                        aria-label={t('Título de la columna')}
                        className={`w-full rounded-lg border border-transparent bg-transparent px-2 py-1 text-sm font-semibold outline-none hover:border-gray-200 focus:border-blue-500 ${c.on ? 'text-gray-900' : 'text-gray-400 line-through'}`} />
                      {isCustom(c.key) && (
                        <input value={c.fixed ?? ''} onChange={(e) => setColumns((cols) => setFixed(cols, c.key, e.target.value))} maxLength={120}
                          placeholder={t('Texto fijo en todas las filas (o déjala vacía)')}
                          className="mt-0.5 w-full rounded-lg border border-gray-200 bg-white px-2 py-1 text-xs text-gray-700 outline-none focus:border-blue-500" />
                      )}
                      {isExtra(c.key) && <p className="px-2 text-[11px] text-gray-400">{t('Dato que Estoky ve en tus comprobantes')}</p>}
                    </div>
                    <button onClick={() => setColumns((cols) => moveColumn(cols, i, i - 1))} disabled={i === 0} aria-label={t('Subir')}
                      className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 disabled:opacity-25"><ArrowUp size={15} /></button>
                    <button onClick={() => setColumns((cols) => moveColumn(cols, i, i + 1))} disabled={i === columns.length - 1} aria-label={t('Bajar')}
                      className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 disabled:opacity-25"><ArrowDown size={15} /></button>
                    {pieceOf(c.key) ? (
                      <button onClick={() => setColumns((cols) => toggleColumn(cols, c.key))} aria-label={c.on ? t('Apagar') : t('Encender')} title={c.on ? t('Apagar') : t('Encender')}
                        className={`rounded-lg p-1.5 ${c.on ? 'text-blue-600 hover:bg-blue-50' : 'text-gray-400 hover:bg-gray-100'}`}>{c.on ? <Eye size={15} /> : <EyeOff size={15} />}</button>
                    ) : (
                      <button onClick={() => setColumns((cols) => removeColumn(cols, c.key))} aria-label={t('Quitar')} title={t('Quitar')}
                        className="rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600"><Trash2 size={15} /></button>
                    )}
                  </li>
                )
              })}
            </ul>

            <div className="rounded-xl border border-dashed border-gray-200 p-3">
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-400">{t('Más piezas')}</p>
              <div className="flex flex-wrap gap-1.5">
                {spare.map((p) => (
                  <button key={p.key} onClick={() => setColumns((cols) => addPiece(cols, p.key, sales))}
                    className="flex items-center gap-1 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-bold text-gray-700 hover:border-blue-300 hover:bg-blue-50">
                    <Plus size={12} />{t(p.title)}
                  </button>
                ))}
                {spare.length === 0 && <span className="text-xs text-gray-400">{t('Ya están todas en tu Excel.')}</span>}
              </div>
              <form className="mt-2.5 flex gap-2" onSubmit={(e) => { e.preventDefault(); setColumns((cols) => addCustom(cols, customName)); setCustomName('') }}>
                <input value={customName} onChange={(e) => setCustomName(e.target.value)} maxLength={60}
                  placeholder={t('Una columna tuya (p. ej. Centro de costo)')}
                  className="min-w-0 flex-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500" />
                <button type="submit" disabled={!customName.trim()} className="rounded-lg border border-gray-200 px-3 py-2 text-sm font-bold text-gray-700 hover:bg-gray-50 disabled:opacity-40">{t('Añadir')}</button>
              </form>
            </div>

            {sales && (
              <div className="rounded-xl border border-gray-200 p-3 text-sm">
                <label className="flex items-start gap-2.5">
                  <input type="checkbox" checked={taxOn} onChange={(e) => setTaxOn(e.target.checked)} className="mt-0.5 h-4 w-4 rounded border-gray-300 text-blue-600" />
                  <span className="min-w-0 flex-1">
                    <span className="font-bold text-gray-900">{t('Mis precios de venta ya incluyen el IGV')}</span>
                    <span className="block text-xs text-gray-500">{t('Eazy Stock guarda el total de cada venta. Si marcas esto, en el Excel se separa la base y el IGV de ese total; si no, esas dos columnas salen vacías en tus ventas.')}</span>
                  </span>
                </label>
                {taxOn && (
                  <label className="mt-2 flex items-center gap-2 pl-6 text-xs font-semibold text-gray-600">
                    {t('IGV')}
                    <input value={taxPercent} onChange={(e) => setTaxPercent(e.target.value)} inputMode="decimal"
                      className="w-16 rounded-lg border border-gray-200 bg-white px-2 py-1 text-right text-sm outline-none focus:border-blue-500" /> %
                  </label>
                )}
              </div>
            )}

            <button onClick={() => setColumns(genericColumns(sales))} className="flex items-center gap-1.5 self-start text-xs font-bold text-gray-500 hover:text-blue-700">
              <RotateCcw size={13} />{t('Volver a la plantilla de Eazy Stock')}
            </button>
          </div>

          {/* La vista previa */}
          <div className="order-1 flex min-w-0 flex-col gap-2 lg:order-2">
            <p className="text-xs font-bold uppercase tracking-wide text-gray-400">{t('Así va a quedar')}</p>
            <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white" data-testid="builder-preview">
              <table className="w-full min-w-max border-collapse text-xs">
                <thead>
                  <tr>
                    {shown.map((c) => <th key={c.key} className="whitespace-nowrap border-b border-r border-gray-200 bg-gray-100 px-2.5 py-2 text-left font-bold text-gray-700 last:border-r-0">{c.title || '—'}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.number}>
                      {shown.map((c) => (
                        <td key={c.key} className={`whitespace-nowrap border-b border-r border-gray-100 px-2.5 py-1.5 text-gray-700 last:border-r-0 ${pieceOf(c.key)?.money ? 'text-right tabular-nums' : ''}`}>{cellText(c, row)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-gray-400">{t('Son filas de ejemplo. En tu Excel salen tus comprobantes y, al final, la fila de totales.')}</p>
            <p className="text-xs text-gray-400">{sales
              ? t('Las ventas salen tal como están registradas en Eazy Stock, más las que hayas pasado con fotos.')
              : t('Las compras salen de los comprobantes que guardaste con fotos.')}</p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-gray-100 px-5 py-3.5">
          <button onClick={onClose} className="text-sm font-semibold text-gray-500 hover:text-gray-800">{t('Cancelar')}</button>
          <button onClick={save} disabled={saving} data-testid="builder-save"
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-600/30 hover:bg-blue-700 disabled:opacity-40">
            {saving && <Loader2 size={15} className="animate-spin" />}{t('Guardar mi Excel')}
          </button>
        </div>
      </div>
    </div>
  )
}
