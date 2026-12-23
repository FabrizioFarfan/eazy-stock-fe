import { useMemo, useState } from 'react'
import { Tags, Loader2, CheckCircle2, ChevronRight, PackageOpen } from 'lucide-react'
import { ReportHeader } from '../components/reports/ReportKit'
import { useRecentLabelSheets, openReceiptLabels } from '../hooks/useReceiptLabels'
import { quantityText } from '../utils/receiptLabels'
import { formatQty } from '../utils/quantity'
import { formatNumericDate } from '../utils/formatDate'
import { getErrorMessage } from '../utils/handleApiError'
import { useT, dateLocale } from '../i18n'

/**
 * «Por etiquetar» (William, 23-dic-2026): la chamba del trabajador con el permiso «Etiquetar recepciones». Ve lo que
 * llegó en las últimas semanas, sin proveedor ni un solo importe; abre una, imprime sus etiquetas y la marca.
 */
export default function LabelQueuePage() {
  const t = useT()
  const { data, isLoading, isError, error } = useRecentLabelSheets()
  const [showDone, setShowDone] = useState(false)
  const all = useMemo(() => data ?? [], [data])
  const pending = all.filter((r) => !r.labeledAt)
  const done = all.filter((r) => r.labeledAt)
  const list = showDone ? done : pending
  const time = (iso) => new Date(iso).toLocaleTimeString(dateLocale(), { hour: '2-digit', minute: '2-digit' })

  const tab = (on) => `rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${on ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 ring-1 ring-gray-200 hover:bg-gray-50'}`

  return (
    <div className="flex flex-col gap-5" data-testid="label-queue">
      <ReportHeader icon={Tags} title={t('Por etiquetar')}
        subtitle={t('La mercadería que llegó y todavía no tiene sus etiquetas')} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => setShowDone(false)} className={tab(!showDone)} data-testid="label-queue-pending">
              {t('Por etiquetar')} · {pending.length}
            </button>
            <button type="button" onClick={() => setShowDone(true)} className={tab(showDone)} data-testid="label-queue-done">
              {t('Ya etiquetadas')} · {done.length}
            </button>
          </div>

          {isLoading ? (
            <div className="flex justify-center rounded-2xl bg-white py-14 ring-1 ring-gray-100"><Loader2 size={24} className="animate-spin text-gray-400" /></div>
          ) : isError ? (
            <p className="rounded-2xl bg-white px-5 py-10 text-center text-sm text-red-500 ring-1 ring-gray-100">{getErrorMessage(error)}</p>
          ) : list.length === 0 ? (
            <div className="flex flex-col items-center rounded-2xl bg-white px-5 py-12 text-center ring-1 ring-gray-100">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                {showDone ? <PackageOpen size={22} /> : <CheckCircle2 size={22} />}
              </div>
              <p className="mt-3 text-sm font-semibold text-gray-900">
                {showDone ? t('Todavía no hay recepciones etiquetadas') : t('Todo lo que llegó ya está etiquetado')}
              </p>
              <p className="mt-1 text-xs text-gray-500">{t('Aquí salen las recepciones de los últimos 45 días.')}</p>
            </div>
          ) : (
            <ul className="divide-y divide-gray-100 overflow-hidden rounded-2xl bg-white ring-1 ring-gray-100">
              {list.map((r) => (
                <li key={r.receiptId}>
                  <button type="button" onClick={() => openReceiptLabels(r.receiptId)} data-testid="label-queue-row"
                    className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-blue-50 sm:px-5">
                    <div className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl ${r.labeledAt ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
                      {r.labeledAt ? <CheckCircle2 size={18} /> : <Tags size={18} />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-gray-900">
                        {t('Recepción #{code}', { code: r.code })}
                        <span className="ml-2 font-normal text-gray-500">{formatNumericDate(r.createdAt)} · {time(r.createdAt)}</span>
                      </p>
                      <p className="mt-0.5 text-xs text-gray-500">
                        {t('{n} producto(s)', { n: r.products })} · {quantityText(r.units, 'unidad', { one: t('unidad'), many: t('unidades'), format: formatQty })}
                        {r.labeledAt && <> · {t('Etiquetada por {who} el {date}', { who: r.labeledByName || '—', date: formatNumericDate(r.labeledAt) })}</>}
                      </p>
                    </div>
                    <span className="hidden flex-shrink-0 text-xs font-semibold text-blue-600 sm:inline">{r.labeledAt ? t('Ver') : t('Etiquetar')}</span>
                    <ChevronRight size={16} className="flex-shrink-0 text-gray-300" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <aside className="rounded-2xl bg-white p-4 text-sm ring-1 ring-gray-100">
          <p className="font-bold text-gray-900">{t('Cómo se hace')}</p>
          <ol className="mt-2 space-y-2 text-xs leading-relaxed text-gray-600">
            <li><span className="font-semibold text-gray-900">1.</span> {t('Abre la recepción: ves cada producto, su código, cuántas llegaron y su precio de venta.')}</li>
            <li><span className="font-semibold text-gray-900">2.</span> {t('Toca «Imprimir etiquetas»: sale una por cada unidad que llegó. Puedes cambiar la cantidad antes.')}</li>
            <li><span className="font-semibold text-gray-900">3.</span> {t('Cuando termines de pegarlas, toca «Marcar como etiquetada».')}</li>
          </ol>
        </aside>
      </div>
    </div>
  )
}
