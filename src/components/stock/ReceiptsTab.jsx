import { useState } from 'react'
import { ChevronLeft, ChevronRight, PackagePlus, Loader2, Search, AlertTriangle } from 'lucide-react'
import { useReceipts } from '../../hooks/useReceipts'
import { useSuppliers } from '../../hooks/useSuppliers'
import { useDebounce } from '../../hooks/useDebounce'
import { formatPrice } from '../../utils/formatMoney'
import ReceiptDetailModal from './ReceiptDetailModal'
import ProductFilterPicker from './ProductFilterPicker'
import { useT, dateLocale } from '../../i18n'
import { useAuth } from '../../context/AuthContext'

function formatDate(str) {
  if (!str) return '—'
  return new Intl.DateTimeFormat(dateLocale(), {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  }).format(new Date(str))
}

const PAGE_SIZE = 20

/** «Falta el costo»: entrada simple de un vendedor que el dueño todavía no completó. */
function CostPendingChip({ t }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 font-sans text-[10px] font-bold uppercase tracking-wide text-amber-800"
      title={t('Un vendedor anotó esta mercadería sin precios. El stock ya subió; falta que el dueño ponga el costo.')}>
      <AlertTriangle size={10} /> {t('falta el costo')}
    </span>
  )
}

export default function ReceiptsTab({ initialPending = false, initialReceiptId = null, initialProduct = null }) {
  const t = useT()
  const { user } = useAuth()
  // El vendedor ve qué llegó y cuánto, nunca lo que costó (el API ni lo manda).
  const hidesCost = user?.role === 'EMPLOYEE'
  const [page, setPage]                 = useState(0)
  const [supplierId, setSupplierId]     = useState('')
  const [from, setFrom]                 = useState('')
  const [to, setTo]                     = useState('')
  const [reference, setReference]       = useState('')
  const [paymentMode, setPaymentMode]   = useState('')
  const [product, setProduct]           = useState(initialProduct)
  const [onlyPending, setOnlyPending]   = useState(initialPending)
  const [selectedReceiptId, setSelectedReceiptId] = useState(initialReceiptId)
  const debouncedReference = useDebounce(reference, 350)

  const { data: suppliersData } = useSuppliers({ size: 200 })
  const suppliers = suppliersData?.content ?? []

  const hasFilters = !!(supplierId || from || to || reference || paymentMode || product || onlyPending)

  // Fechas planas yyyy-MM-dd: el BE las interpreta como día en la zona del
  // usuario (ClientDay). El `T00:00:00` viejo era hora del SERVER (Berlín) y
  // por eso filtrar por fechas vaciaba la lista (reporte de William).
  const params = {
    page, size: PAGE_SIZE,
    ...(supplierId && { supplierId }),
    ...(from && { from }),
    ...(to   && { to }),
    ...(debouncedReference.trim() && { reference: debouncedReference.trim() }),
    ...(paymentMode && { paymentMode }),
    ...(product && { productId: product.id }),
    ...(onlyPending && { costPending: true }),
  }

  const { data, isLoading, isFetching, isError } = useReceipts(params)
  const items         = data?.content       ?? []
  // Facturas repetidas dentro de la página (mismo proveedor, mismo número sin
  // espacios ni mayúsculas): así William encuentra las que cargó dos veces.
  const refCounts = items.reduce((acc, r) => {
    if (!r.referenceDocument) return acc
    const key = `${r.supplierId}|${r.referenceDocument.replace(/\s+/g, '').toUpperCase()}`
    acc[key] = (acc[key] ?? 0) + 1
    return acc
  }, {})
  const isRepeated = (r) => !!r.referenceDocument
    && refCounts[`${r.supplierId}|${r.referenceDocument.replace(/\s+/g, '').toUpperCase()}`] > 1
  const totalElements = data?.totalElements ?? 0
  const totalPages    = data?.totalPages    ?? 0
  const fromRow       = totalElements === 0 ? 0 : page * PAGE_SIZE + 1
  const toRow         = Math.min((page + 1) * PAGE_SIZE, totalElements)

  const selectCls = 'rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20'

  return (
    <div className="flex flex-col gap-4">

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-gray-100 bg-white px-4 py-3 shadow-sm">
        {/* «¿En qué recepciones me llegó este producto?» */}
        <ProductFilterPicker product={product} onChange={(p) => { setProduct(p); setPage(0) }}
          placeholder={t('Recepciones de un producto...')} className="w-full sm:w-72" />

        <select value={supplierId} onChange={(e) => { setSupplierId(e.target.value); setPage(0) }}
          className={`${selectCls} w-full sm:w-auto sm:min-w-48`}>
          <option value="">{t('Todos los proveedores')}</option>
          {suppliers.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>

        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:gap-3">
          <label className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-center sm:gap-2">
            <span className="text-xs font-medium text-gray-500 sm:text-sm">{t('Desde')}</span>
            <input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(0) }}
              className={`${selectCls} min-w-0`} />
          </label>
          <label className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-center sm:gap-2">
            <span className="text-xs font-medium text-gray-500 sm:text-sm">{t('Hasta')}</span>
            <input type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(0) }}
              className={`${selectCls} min-w-0`} />
          </label>
        </div>

        {/* Nº de factura/guía: para eso se pide al registrar (pedido de William) */}
        <div className="relative w-full sm:w-auto">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={reference}
            onChange={(e) => { setReference(e.target.value); setPage(0) }}
            placeholder={t('Nº de factura / guía...')}
            className={`${selectCls} w-full pl-8 sm:w-auto sm:min-w-44`}
          />
        </div>

        {!hidesCost && (
          <select value={paymentMode} onChange={(e) => { setPaymentMode(e.target.value); setPage(0) }}
            className={`${selectCls} w-full sm:w-auto`}>
            <option value="">{t('Contado y crédito')}</option>
            <option value="CASH">{t('Al contado')}</option>
            <option value="CREDIT">{t('A crédito')}</option>
          </select>
        )}

        <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-gray-600">
          <input type="checkbox" checked={onlyPending} onChange={(e) => { setOnlyPending(e.target.checked); setPage(0) }}
            className="h-4 w-4 rounded border-gray-300 text-amber-600 focus:ring-amber-500" />
          {t('Solo sin costo')}
        </label>

        {hasFilters && (
          <button onClick={() => { setSupplierId(''); setFrom(''); setTo(''); setReference(''); setPaymentMode(''); setProduct(null); setOnlyPending(false); setPage(0) }}
            className="text-sm font-medium text-blue-600 hover:text-blue-700">
            {t('Limpiar')}
          </button>
        )}
      </div>

      {/* Tabla (PC) / tarjetas (celular) */}
      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="md:hidden">
          {isLoading ? (
            <div className="py-10 text-center"><Loader2 size={20} className="mx-auto animate-spin text-gray-400" /></div>
          ) : isError ? (
            <p className="px-5 py-14 text-center text-sm font-semibold text-gray-600">{t('No pudimos cargar las recepciones')}</p>
          ) : items.length === 0 ? (
            <p className="px-5 py-14 text-center text-sm font-semibold text-gray-500">
              {hasFilters ? t('Sin recepciones con estos filtros') : t('Aún no registraste recepciones')}
            </p>
          ) : (
            <ul className={`divide-y divide-gray-100 ${isFetching ? 'opacity-60' : ''}`}>
              {items.map((r) => (
                <li key={r.id}>
                  <button type="button" onClick={() => setSelectedReceiptId(r.id)}
                    className="flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors hover:bg-blue-50/30">
                    <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                      <PackagePlus size={18} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-gray-900">{r.supplierName}</p>
                      <p className="mt-0.5 truncate text-xs text-gray-400">
                        {formatDate(r.createdAt)} · <span className="font-mono">{r.referenceDocument ?? '—'}</span>
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        {r.costPending ? <CostPendingChip t={t} /> : r.paymentMode && (
                          <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-bold ${
                            r.paymentMode === 'CREDIT' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
                            {r.paymentMode === 'CREDIT' ? t('Crédito') : t('Contado')}
                          </span>
                        )}
{r.withInvoice && (
                          <span className="inline-flex rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-bold text-sky-700">{t('Con factura')}</span>
                        )}
                        {r.labeledAt && (
                          <span className="inline-flex rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-700" title={t('Etiquetada por {who} el {date}', { who: r.labeledByName || '—', date: formatDate(r.labeledAt) })}>{t('Etiquetada')}</span>
                        )}
                        <span className="text-[11px] text-gray-500">{t('{n} productos', { n: r.movements?.length ?? 0 })}</span>
                        {isRepeated(r) && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold uppercase text-red-700">
                            <AlertTriangle size={10} /> {t('repetida')}
                          </span>
                        )}
                      </div>
                    </div>
                    {!hidesCost && !r.costPending && (
                      <div className="flex-shrink-0 text-right">
                        <p className="text-base font-bold text-gray-900">{formatPrice(r.returns?.length ? r.netAmount : r.totalAmount)}</p>
                        {r.returns?.length > 0 && (
                          <p className="text-[11px] font-semibold text-purple-600">{t('con devolución')}</p>
                        )}
                      </div>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/60">
                <th className="px-4 py-3.5 text-left text-xs font-semibold uppercase tracking-widest text-gray-400">{t('Fecha')}</th>
                <th className="px-4 py-3.5 text-left text-xs font-semibold uppercase tracking-widest text-gray-400">{t('Proveedor')}</th>
                <th className="px-4 py-3.5 text-left text-xs font-semibold uppercase tracking-widest text-gray-400">{t('Factura/Guía')}</th>
                <th className="px-4 py-3.5 text-center text-xs font-semibold uppercase tracking-widest text-gray-400">{t('# Productos')}</th>
                <th className="px-4 py-3.5 text-center text-xs font-semibold uppercase tracking-widest text-gray-400">{hidesCost ? t('Estado') : t('Modalidad')}</th>
                {!hidesCost && <th className="px-4 py-3.5 text-right text-xs font-semibold uppercase tracking-widest text-gray-400">{t('Total')}</th>}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={hidesCost ? 5 : 6} className="py-10 text-center"><Loader2 size={20} className="mx-auto animate-spin text-gray-400" /></td></tr>
              ) : isError ? (
                // Un error NO es "no tienes recepciones": decir la verdad.
                <tr>
                  <td colSpan={hidesCost ? 5 : 6}>
                    <div className="flex flex-col items-center gap-3 py-16">
                      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50">
                        <AlertTriangle size={28} className="text-amber-600" />
                      </div>
                      <p className="text-sm font-semibold text-gray-700">{t('No pudimos cargar las recepciones')}</p>
                      <p className="text-xs text-gray-400">{t('Revisá tu conexión y volvé a intentar.')}</p>
                    </div>
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={hidesCost ? 5 : 6}>
                    <div className="flex flex-col items-center gap-3 py-16">
                      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-100">
                        <PackagePlus size={28} className="text-gray-400" />
                      </div>
                      {hasFilters ? (
                        <>
                          <p className="text-sm font-semibold text-gray-700">{t('Sin recepciones con estos filtros')}</p>
                          <p className="text-xs text-gray-400">{t('Probá ampliar las fechas o tocá "Limpiar".')}</p>
                        </>
                      ) : (
                        <>
                          <p className="text-sm font-semibold text-gray-700">{t('Aún no registraste recepciones')}</p>
                          <p className="text-xs text-gray-400">{t('Hacé click en "Registrar recepción" arriba.')}</p>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                items.map((r) => (
                  <tr key={r.id}
                    onClick={() => setSelectedReceiptId(r.id)}
                    className={`cursor-pointer border-b border-gray-50 transition-colors hover:bg-blue-50/30 ${isFetching ? 'opacity-60' : ''}`}>
                    <td className="px-4 py-3.5 whitespace-nowrap text-xs text-gray-500">{formatDate(r.createdAt)}</td>
                    <td className="px-4 py-3.5 font-semibold text-gray-900">{r.supplierName}</td>
                    <td className="px-4 py-3.5 font-mono text-xs text-gray-500">
                      {r.referenceDocument ?? '—'}
                      {isRepeated(r) && (
                        <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 font-sans text-[10px] font-bold uppercase tracking-wide text-red-700"
                          title={t('Este número de factura está cargado más de una vez para este proveedor. Abrí la recepción para corregir el número o anularla.')}>
                          <AlertTriangle size={10} /> {t('repetida')}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-center font-mono text-gray-700">{r.movements?.length ?? 0}</td>
                    <td className="px-4 py-3.5 text-center">
                      {r.costPending ? <CostPendingChip t={t} /> : r.paymentMode ? (
                        <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          r.paymentMode === 'CREDIT'
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}>
                          {r.paymentMode === 'CREDIT' ? t('Crédito') : t('Contado')}
                        </span>
                      ) : <span className="text-xs text-gray-400">{t('Registrada')}</span>}
                      {r.withInvoice && (
                        <span className="ml-1 inline-flex rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-bold text-sky-700">{t('Con factura')}</span>
                      )}
                      {r.labeledAt && (
                        <span className="ml-1 inline-flex rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-700" data-testid="receipt-labeled-chip"
                          title={t('Etiquetada por {who} el {date}', { who: r.labeledByName || '—', date: formatDate(r.labeledAt) })}>{t('Etiquetada')}</span>
                      )}
                    </td>
                    {!hidesCost && <td className="px-4 py-3.5 text-right font-bold text-gray-900">
                      {r.costPending ? <span className="font-normal text-gray-400">—</span> : formatPrice(r.returns?.length ? r.netAmount : r.totalAmount)}
                      {r.returns?.length > 0 && (
                        <span className="block text-[11px] font-semibold text-purple-600" title={t('Se devolvieron productos de esta recepción al proveedor')}>
                          {t('con devolución')} −{formatPrice(r.returnedAmount)}
                        </span>
                      )}
                    </td>}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 px-4 py-3.5 sm:px-5">
            <p className="text-sm text-gray-400">
              <span className="font-semibold text-gray-700">{fromRow}–{toRow}</span> {t('de')}{' '}
              <span className="font-semibold text-gray-700">{totalElements}</span> {t('recepciones')}
            </p>
            <div className="flex items-center gap-1">
              <button onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0}
                className="flex items-center gap-1 rounded-xl border border-gray-200 px-3 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-40">
                <ChevronLeft size={14} />{t('Anterior')}
              </button>
              <span className="px-3 text-sm font-medium text-gray-500">{page + 1} / {totalPages}</span>
              <button onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1}
                className="flex items-center gap-1 rounded-xl border border-gray-200 px-3 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-40">
                {t('Siguiente')}<ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {selectedReceiptId && (
        <ReceiptDetailModal
          receiptId={selectedReceiptId}
          onClose={() => setSelectedReceiptId(null)}
        />
      )}
    </div>
  )
}
