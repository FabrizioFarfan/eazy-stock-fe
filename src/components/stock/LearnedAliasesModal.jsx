import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowRight, BookOpenCheck, Loader2, Search, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import { photoLoadsApi } from '../../services/endpoints/photoLoads'
import { getErrorMessage } from '../../utils/handleApiError'
import { groupLearned } from '../../utils/receiptPhoto'
import { useT } from '../../i18n'

/**
 * «Lo que Estoky ya aprendió» (24-dic-2026): cada vez que se registra una recepción leída de una factura, se guarda
 * cómo llamó ese proveedor a cada producto. Aquí se ve (proveedor por proveedor) y se borra lo que quedó mal: antes
 * una equivalencia mala sólo se corregía registrando otra recepción. `supplierId` = sólo las de ese proveedor.
 */
export default function LearnedAliasesModal({ onClose, supplierId = null, supplierName = null }) {
  const t = useT()
  const [items, setItems] = useState(null) // null = cargando
  const [failed, setFailed] = useState(null)
  const [query, setQuery] = useState('')
  const [removing, setRemoving] = useState(null)

  useEffect(() => {
    let alive = true
    photoLoadsApi.learnedAliases(supplierId)
      .then((r) => { if (alive) setItems(r.data.data ?? []) })
      .catch((e) => { if (alive) { setFailed(getErrorMessage(e)); setItems([]) } })
    return () => { alive = false }
  }, [supplierId])

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const groups = useMemo(() => groupLearned(items ?? [], query), [items, query])
  const total = items?.length ?? 0

  const forget = async (a) => {
    setRemoving(a.id)
    try {
      await photoLoadsApi.forgetAlias(a.id)
      setItems((prev) => prev.filter((x) => x.id !== a.id))
      toast.success(t('Olvidado. La próxima factura lo vuelve a buscar por su código o su nombre.'))
    } catch (e) {
      toast.error(getErrorMessage(e))
    } finally {
      setRemoving(null)
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-3 sm:p-6" data-testid="learned-aliases-modal"
      role="dialog" aria-modal="true" aria-labelledby="learned-aliases-title" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="flex max-h-[92dvh] w-full max-w-5xl flex-col rounded-2xl bg-white shadow-2xl">
        <div className="flex items-start gap-4 border-b border-gray-100 px-5 py-4 sm:px-6">
          <div className="min-w-0 flex-1">
            <h2 id="learned-aliases-title" className="flex items-center gap-2 text-lg font-bold text-gray-900">
              <BookOpenCheck size={18} className="flex-shrink-0 text-blue-600" />
              {supplierName ? t('Lo que Estoky aprendió de {supplier}', { supplier: supplierName }) : t('Lo que Estoky ya aprendió')}
            </h2>
            <p className="mt-0.5 text-sm text-gray-500">
              {t('Así escribe el proveedor cada producto en su factura, y a la derecha el producto tuyo que es. Se aprende solo cada vez que registras una recepción leída de una factura.')}
            </p>
          </div>
          {total > 6 && (
            <label className="hidden w-64 flex-shrink-0 items-center gap-2 rounded-xl border border-gray-200 px-3 py-2 text-sm lg:flex">
              <Search size={15} className="text-gray-400" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('Buscar…')} aria-label={t('Buscar…')}
                className="w-full min-w-0 bg-transparent outline-none" data-testid="learned-aliases-search" />
            </label>
          )}
          <button onClick={onClose} aria-label={t('Cerrar')} className="flex-shrink-0 rounded-full p-1.5 text-gray-500 hover:bg-gray-100"><X size={18} /></button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6">
          {total > 6 && (
            <label className="mb-3 flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-2 text-sm lg:hidden">
              <Search size={15} className="text-gray-400" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('Buscar…')} aria-label={t('Buscar…')}
                className="w-full min-w-0 bg-transparent outline-none" />
            </label>
          )}
          {items == null ? (
            <p className="flex items-center justify-center gap-2 py-16 text-sm text-gray-400"><Loader2 size={16} className="animate-spin" />{t('Cargando…')}</p>
          ) : failed ? (
            <p className="py-16 text-center text-sm text-red-600">{failed}</p>
          ) : total === 0 ? (
            <div className="mx-auto max-w-xl py-14 text-center" data-testid="learned-aliases-empty">
              <p className="text-base font-bold text-gray-900">{t('Todavía no hay nada aprendido')}</p>
              <p className="mt-1 text-sm text-gray-500">{t('Cuando registres una recepción leída de una factura, Estoky se acuerda de cómo llama ese proveedor a cada producto y la siguiente factura suya se reconoce sola.')}</p>
            </div>
          ) : groups.length === 0 ? (
            <p className="py-16 text-center text-sm text-gray-400">{t('Nada con esa búsqueda.')}</p>
          ) : (
            <div className="flex flex-col gap-5">
              {groups.map((g) => (
                <section key={g.supplierId} data-testid="learned-aliases-group">
                  {!supplierId && (
                    <p className="mb-1.5 flex items-baseline gap-2 text-sm font-bold text-gray-900">
                      {g.supplierName}<span className="text-xs font-medium text-gray-400">{g.items.length}</span>
                    </p>
                  )}
                  <ul className="divide-y divide-gray-100 rounded-xl border border-gray-100">
                    {g.items.map((a) => (
                      <li key={a.id} data-testid="learned-alias-row"
                        className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-3 py-2.5 lg:grid-cols-[minmax(0,1fr)_20px_minmax(0,1fr)_auto]">
                        <div className="min-w-0">
                          <p className="break-words font-mono text-[13px] text-gray-700">{a.readName}</p>
                          {a.supplierCode && <p className="text-[11px] text-gray-400">{t('Código del proveedor')}: <span className="font-mono">{a.supplierCode}</span></p>}
                        </div>
                        <ArrowRight size={15} className="hidden text-gray-300 lg:block" />
                        <p className="order-3 col-span-2 min-w-0 break-words text-sm font-semibold text-gray-900 lg:order-none lg:col-span-1">
                          <span className="mr-1 text-gray-300 lg:hidden">→</span>{a.productName}
                        </p>
                        <button type="button" onClick={() => forget(a)} disabled={removing === a.id} data-testid="learned-alias-forget"
                          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50 disabled:opacity-40">
                          {removing === a.id ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}{t('Olvidar')}
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}
