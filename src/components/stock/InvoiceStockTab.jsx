import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Search, ChevronLeft, ChevronRight, FileCheck, X, AlertTriangle, History, SlidersHorizontal, Loader2, ShoppingCart, ListChecks, FileSpreadsheet, Download, Upload } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useInvoiceStock, useInvoiceStockSummary, useInvoiceStockMovements, useAdjustInvoiceStock, useInvoiceFromParameterPreview, useInvoiceFromParameter, useInvoiceExcelUpload } from '../../hooks/useInvoiceStock'
import { useParameters } from '../../hooks/useParameters'
import { useSuppliers } from '../../hooks/useSuppliers'
import { useCategories } from '../../hooks/useCategories'
import { useDebounce } from '../../hooks/useDebounce'
import QuantityInput from '../inputs/QuantityInput'
import { formatQty } from '../../utils/quantity'
import { formatNumericDate } from '../../utils/formatDate'
import { getErrorMessage } from '../../utils/handleApiError'
import { INVOICE_MOVE_LABEL } from '../../utils/invoiceStock'
import { useT } from '../../i18n'
import { invoiceStockApi } from '../../services/endpoints/invoiceStock'

const PAGE_SIZE = 50
const MAX_SELECTED = 40
const SORTS = [
  { value: 'name,asc', label: 'Nombre A–Z' },
  { value: 'invoiceStock,desc', label: 'Más con factura primero' },
  { value: 'invoiceStock,asc', label: 'Menos con factura primero' },
]

/**
 * STOCK CON FACTURA (William, 9-dic-2026): la planilla de lo que se puede facturar. Por defecto, SOLO los productos
 * con stock respaldado con factura y cuánto de cada uno; «Todos los productos» sirve para la carga inicial.
 * De aquí se arma la venta a facturar («Facturar seleccionados»), se ve el kardex y el dueño ajusta a mano.
 */
export default function InvoiceStockTab() {
  const t = useT()
  const navigate = useNavigate()
  const { user, can } = useAuth()
  const isOwner = user?.role === 'OWNER'
  const canSell = can('canRegisterSale')

  const [search, setSearch] = useState('')
  const [supplierId, setSupplierId] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [all, setAll] = useState(false)
  const [overOnly, setOverOnly] = useState(false)
  const [sort, setSort] = useState('name,asc')
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState(() => new Map())   // productId → nombre
  const [historyOf, setHistoryOf] = useState(null)
  const [adjusting, setAdjusting] = useState(null)
  const [loadingFrom, setLoadingFrom] = useState(false)
  const [excelOpen, setExcelOpen] = useState(false)
  // «Poner factura a varios» (Frank, 11-dic-2026): el dueño escribe en la misma lista cuánto tiene con factura de cada
  // producto (o «Todo» = su stock) y guarda todos los cambios de una vez. edits: productId → { value, row }.
  const [bulk, setBulk] = useState(false)
  const [edits, setEdits] = useState(() => new Map())
  const [savingBulk, setSavingBulk] = useState(false)
  const bulkAdjust = useAdjustInvoiceStock()
  const editValue = (row) => (edits.has(row.productId) ? edits.get(row.productId).value : String(Number(row.invoiceStock)))
  const setEdit = (row, value) => setEdits((prev) => {
    const next = new Map(prev)
    const clean = String(value).replace(',', '.')
    if (clean !== '' && Number(clean) === Number(row.invoiceStock)) next.delete(row.productId)
    else next.set(row.productId, { value: clean, row })
    return next
  })
  const validEdits = [...edits.values()].filter((e) => e.value !== '' && Number.isFinite(Number(e.value)) && Number(e.value) >= 0)
  const startBulk = () => { setSelected(new Map()); setEdits(new Map()); setAll(true); setBulk(true) }
  const stopBulk = () => { setBulk(false); setEdits(new Map()) }
  const fillPage = () => rows.forEach((row) => { if (Number(row.currentStock) > 0) setEdit(row, String(Number(row.currentStock))) })
  const saveBulk = async () => {
    setSavingBulk(true)
    let ok = 0
    const failed = new Map()
    for (const e of validEdits) {
      try {
        await bulkAdjust.mutateAsync({ productId: e.row.productId, quantity: Number(e.value), notes: t('Carga de varios productos') })
        ok++
      } catch (err) {
        failed.set(e.row.productId, e)
        toast.error(`${e.row.name}: ${getErrorMessage(err)}`)
      }
    }
    setSavingBulk(false)
    if (ok > 0) toast.success(t('{n} producto(s) actualizados', { n: ok }))
    if (failed.size === 0) stopBulk()
    else setEdits(failed)
  }
  const bulkCell = (row) => (
    <span className="inline-flex items-center justify-end gap-1.5">
      <input type="text" inputMode="decimal" value={editValue(row)} onChange={(e) => setEdit(row, e.target.value)} onFocus={(e) => e.target.select()}
        aria-label={t('Con factura de {name}', { name: row.name })} data-testid="invoice-bulk-input"
        className={`w-20 rounded-lg border px-2 py-1.5 text-right text-sm font-bold outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 ${edits.has(row.productId) ? 'border-sky-500 bg-sky-50 text-sky-800' : 'border-gray-200 bg-white text-gray-800'}`} />
      <button type="button" onClick={() => setEdit(row, String(Number(row.currentStock)))} disabled={Number(row.currentStock) <= 0}
        title={t('Todo su stock tiene factura')} className="rounded-lg border border-gray-200 px-2 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-30">{t('Todo')}</button>
    </span>
  )
  // Parámetros Sí/No del negocio: si ya llevaba «qué tiene factura» en uno (William: «FAC»), se carga desde ahí.
  const { data: parameters } = useParameters({}, { enabled: isOwner })
  const yesNoParameters = (Array.isArray(parameters) ? parameters : []).filter((p) => p.type === 'YES_NO' && Number(p.productsCount) > 0)

  const debouncedSearch = useDebounce(search, 300)
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setPage(0) }, [debouncedSearch, supplierId, categoryId, all, overOnly, sort])

  const { data: suppliersData } = useSuppliers({ size: 200 })
  const { data: categoriesData } = useCategories({ size: 200 })
  const suppliers = suppliersData?.content ?? []
  const categories = categoriesData?.content ?? []

  const params = {
    page, size: PAGE_SIZE, sort,
    ...(debouncedSearch.trim() && { search: debouncedSearch.trim() }),
    ...(supplierId && { supplierId }),
    ...(categoryId && { categoryId }),
    ...(all && { all: true }),
    ...(overOnly && { overStock: true }),
  }
  const { data, isLoading, isFetching } = useInvoiceStock(params)
  const { data: summary } = useInvoiceStockSummary()

  const rows = data?.content ?? []
  const totalElements = data?.totalElements ?? 0
  const totalPages = data?.totalPages ?? 0
  const fromRow = totalElements === 0 ? 0 : page * PAGE_SIZE + 1
  const toRow = Math.min((page + 1) * PAGE_SIZE, totalElements)
  const filtered = !!(debouncedSearch.trim() || supplierId || categoryId || overOnly)

  const toggle = (row) => setSelected((prev) => {
    const next = new Map(prev)
    if (next.has(row.productId)) next.delete(row.productId)
    else if (next.size >= MAX_SELECTED) { toast.warning(t('Máximo {n} productos por venta desde aquí', { n: MAX_SELECTED })); return prev }
    else next.set(row.productId, row.name)
    return next
  })
  const canPick = (row) => canSell && Number(row.available) > 0
  const invoiceSelected = () => navigate('/sales/new', { state: { invoiceProducts: [...selected.keys()] } })

  const selectCls = 'w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-700 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20'
  const unitOf = (row) => row.unit || t('unidad')

  return (
    <div className="flex flex-col gap-4" data-testid="invoice-stock-tab">
      {/* Cabecera: qué es y cuántos hay */}
      <div className="flex flex-col gap-3 rounded-2xl border border-sky-100 bg-sky-50/60 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700"><FileCheck size={19} /></div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-gray-900">
              {summary ? t('{n} producto(s) con stock con factura', { n: summary.products }) : t('Stock con factura')}
            </p>
            <p className="text-xs text-gray-600">
              {t('Lo que compraste con factura y todavía puedes facturar. Sube al registrar una recepción «con factura» y baja al facturar una venta.')}
            </p>
          </div>
        </div>
        <button type="button" onClick={() => setExcelOpen(true)} data-testid="invoice-excel-open"
          className="flex flex-shrink-0 items-center gap-2 rounded-xl border border-sky-200 bg-white px-3 py-2 text-left text-xs font-semibold text-sky-800 transition-colors hover:bg-sky-50">
          <FileSpreadsheet size={14} className="flex-shrink-0" />
          {t('Excel')}
        </button>
        {isOwner && yesNoParameters.length > 0 && (
          <button type="button" onClick={() => setLoadingFrom(true)} data-testid="invoice-from-parameter"
            className="flex flex-shrink-0 items-center gap-2 rounded-xl border border-sky-200 bg-white px-3 py-2 text-left text-xs font-semibold text-sky-800 transition-colors hover:bg-sky-50">
            <ListChecks size={14} className="flex-shrink-0" />
            {t('Cargar desde un parámetro Sí/No')}
          </button>
        )}
        {summary?.overStock > 0 && (
          <button type="button" onClick={() => setOverOnly((v) => !v)} aria-pressed={overOnly} data-testid="invoice-over-toggle"
            className={`flex flex-shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors ${overOnly ? 'border-amber-500 bg-amber-500 text-white' : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'}`}>
            <AlertTriangle size={14} className="flex-shrink-0" />
            {t('{n} con más factura que stock', { n: summary.overStock })}
          </button>
        )}
      </div>

      {/* Filtros */}
      <div className="grid grid-cols-1 gap-2 rounded-2xl border border-gray-100 bg-white p-3 shadow-sm sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] sm:p-4">
        <div className="relative">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} data-testid="invoice-search"
            placeholder={t('Buscar por nombre, código o código de barras')}
            className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-9 pr-9 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20" />
          {search && (
            <button type="button" onClick={() => setSearch('')} title={t('Borrar')} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-gray-400 hover:bg-gray-100"><X size={14} /></button>
          )}
        </div>
        <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} className={selectCls} aria-label={t('Proveedor')}>
          <option value="">{t('Todos los proveedores')}</option>
          {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={selectCls} aria-label={t('Categoría')}>
          <option value="">{t('Todas las categorías')}</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} className={selectCls} aria-label={t('Ordenar')}>
          {SORTS.map((s) => <option key={s.value} value={s.value}>{t(s.label)}</option>)}
        </select>
        <div className="flex flex-wrap items-center gap-2 sm:col-span-2 lg:col-span-4">
          <div className="flex rounded-xl border border-gray-200 bg-gray-100 p-0.5 text-xs font-semibold" role="tablist">
            <button type="button" role="tab" aria-selected={!all} onClick={() => setAll(false)} data-testid="invoice-scope-with"
              className={`rounded-lg px-3 py-1.5 transition-colors ${!all ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>{t('Solo con factura')}</button>
            <button type="button" role="tab" aria-selected={all} onClick={() => setAll(true)} data-testid="invoice-scope-all"
              className={`rounded-lg px-3 py-1.5 transition-colors ${all ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>{t('Todos los productos')}</button>
          </div>
          {isOwner && !bulk && (
            <button type="button" onClick={startBulk} data-testid="invoice-bulk-start"
              className="flex items-center gap-1.5 rounded-xl border border-sky-200 bg-white px-3 py-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-50">
              <SlidersHorizontal size={13} /> {t('Poner factura a varios')}
            </button>
          )}
          {all && isOwner && !bulk && <span className="text-xs text-gray-500">{t('O toca «Ajustar» en cada producto.')}</span>}
        </div>
      </div>

      {/* Poner factura a varios: se escribe en la lista y se guarda todo junto */}
      {bulk && (
        <div className="sticky top-2 z-10 flex flex-col gap-2 rounded-2xl border border-sky-200 bg-white p-3 shadow-md lg:flex-row lg:items-center lg:justify-between" data-testid="invoice-bulk-bar">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-gray-800">
              {validEdits.length === 0 ? t('Escribe cuánto tienes con factura de cada producto') : t('{n} producto(s) por guardar', { n: validEdits.length })}
            </p>
            <p className="text-xs text-gray-500">{t('Busca o filtra, escribe la cantidad o toca «Todo». Lo que escribes no se pierde al cambiar de página.')}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={fillPage} disabled={rows.length === 0} data-testid="invoice-bulk-fill"
              className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-40">{t('Todo el stock a los {n} de esta página', { n: rows.length })}</button>
            <button type="button" onClick={stopBulk} disabled={savingBulk}
              className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50">{t('Cancelar')}</button>
            <button type="button" onClick={saveBulk} disabled={validEdits.length === 0 || savingBulk} data-testid="invoice-bulk-save"
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-50 sm:flex-none">
              {savingBulk && <Loader2 size={15} className="animate-spin" />} {t('Guardar {n} cambios', { n: validEdits.length })}
            </button>
          </div>
        </div>
      )}

      {/* Selección → venta a facturar */}
      {selected.size > 0 && (
        <div className="sticky top-2 z-10 flex flex-col gap-2 rounded-2xl border border-sky-200 bg-white p-3 shadow-md sm:flex-row sm:items-center sm:justify-between" data-testid="invoice-selection-bar">
          <p className="text-sm font-semibold text-gray-800">{t('{n} producto(s) elegidos para facturar', { n: selected.size })}</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => setSelected(new Map())}
              className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50">{t('Quitar selección')}</button>
            <button type="button" onClick={invoiceSelected} data-testid="invoice-selected-go"
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 sm:flex-none">
              <ShoppingCart size={15} /> {t('Facturar seleccionados')}
            </button>
          </div>
        </div>
      )}

      {/* Planilla */}
      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        {isLoading ? (
          <div className="space-y-3 p-4">{[1, 2, 3, 4, 5].map((i) => <div key={i} className="h-12 animate-pulse rounded-xl bg-gray-100" />)}</div>
        ) : rows.length === 0 ? (
          <div className="px-5 py-14 text-center" data-testid="invoice-empty">
            <p className="text-sm font-semibold text-gray-700">
              {filtered ? t('Ningún producto con estos filtros') : all ? t('No hay productos') : t('Todavía no tienes stock con factura')}
            </p>
            {!filtered && !all && (
              <p className="mx-auto mt-1 max-w-md text-xs text-gray-500">
                {t('Al registrar una recepción marca «Esta compra vino con factura» y aparecerá aquí.')}{' '}
                {isOwner && t('Para lo que ya tienes en la tienda, abre «Todos los productos» y usa «Ajustar».')}
              </p>
            )}
          </div>
        ) : (
          <>
            {/* Celular: tarjetas */}
            <ul className={`divide-y divide-gray-100 md:hidden ${isFetching ? 'opacity-60' : ''}`}>
              {rows.map((row) => (
                <li key={row.productId} className="px-4 py-3" data-testid="invoice-row">
                  <div className="flex items-start gap-3">
                    {canSell && !bulk && (
                      <input type="checkbox" checked={selected.has(row.productId)} disabled={!canPick(row) && !selected.has(row.productId)}
                        onChange={() => toggle(row)} aria-label={t('Elegir {name}', { name: row.name })}
                        className="mt-1 h-5 w-5 flex-shrink-0 rounded border-gray-300 text-sky-600 focus:ring-sky-500 disabled:opacity-30" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 break-words text-sm font-semibold leading-snug text-gray-900">{row.name}</p>
                      <p className="mt-0.5 truncate text-xs text-gray-400"><span className="font-mono">{row.sku}</span>{row.supplierName && <> · {row.supplierName}</>}</p>
                    </div>
                    <div className="flex-shrink-0 text-right">
                      {bulk ? bulkCell(row) : <p className="text-base font-bold text-sky-700">{formatQty(row.invoiceStock)}</p>}
                      <p className="text-[11px] text-gray-400">{t('con factura')}</p>
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
                    <span>{t('Stock')}: <b className="text-gray-700">{formatQty(row.currentStock)}</b></span>
                    <span>{t('Se puede facturar')}: <b className="text-gray-700">{formatQty(row.available)} {unitOf(row)}</b></span>
                    {row.overStock && <OverChip t={t} />}
                  </div>
                  <div className="mt-2 flex gap-2">
                    <button type="button" onClick={() => setHistoryOf(row)} className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-50">
                      <History size={13} /> {t('Movimientos')}
                    </button>
                    {isOwner && (
                      <button type="button" onClick={() => setAdjusting(row)} className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-50">
                        <SlidersHorizontal size={13} /> {t('Ajustar')}
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>

            {/* PC: tabla */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead className="sticky top-0 z-[1]">
                  <tr className="border-b border-gray-100 bg-gray-50 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                    {canSell && !bulk && <th className="w-10 px-4 py-3" />}
                    <th className="px-4 py-3">{t('Código')}</th>
                    <th className="px-4 py-3">{t('Producto')}</th>
                    <th className="px-4 py-3">{t('Proveedor')}</th>
                    <th className="px-4 py-3 text-right">{t('Con factura')}</th>
                    <th className="px-4 py-3 text-right">{t('Stock')}</th>
                    <th className="px-4 py-3 text-right">{t('Se puede facturar')}</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className={`divide-y divide-gray-100 ${isFetching ? 'opacity-60' : ''}`}>
                  {rows.map((row) => (
                    <tr key={row.productId} className={`transition-colors hover:bg-blue-50/30 ${selected.has(row.productId) ? 'bg-sky-50/60' : ''}`} data-testid="invoice-row">
                      {canSell && !bulk && (
                        <td className="px-4 py-2.5">
                          <input type="checkbox" checked={selected.has(row.productId)} disabled={!canPick(row) && !selected.has(row.productId)}
                            onChange={() => toggle(row)} aria-label={t('Elegir {name}', { name: row.name })}
                            title={!canPick(row) ? t('No hay nada que facturar de este producto') : undefined}
                            className="h-4 w-4 rounded border-gray-300 text-sky-600 focus:ring-sky-500 disabled:opacity-30" />
                        </td>
                      )}
                      <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs text-gray-500">{row.sku}</td>
                      <td className="px-4 py-2.5">
                        <p className="font-semibold text-gray-900">{row.name}</p>
                        {row.categoryName && <p className="text-xs text-gray-400">{row.categoryName}</p>}
                      </td>
                      <td className="px-4 py-2.5 text-gray-600">{row.supplierName ?? '—'}</td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-right">
                        {bulk ? bulkCell(row) : <><span className="text-base font-bold text-sky-700">{formatQty(row.invoiceStock)}</span>{' '}
                        <span className="text-xs text-gray-400">{unitOf(row)}</span></>}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-right text-gray-700">
                        {formatQty(row.currentStock)}
                        {row.overStock && <span className="ml-2 align-middle"><OverChip t={t} /></span>}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-right font-semibold text-gray-900">{formatQty(row.available)}</td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-right">
                        <button type="button" onClick={() => setHistoryOf(row)} title={t('Movimientos')}
                          className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-800"><History size={15} /></button>
                        {isOwner && (
                          <button type="button" onClick={() => setAdjusting(row)} data-testid="invoice-adjust-open"
                            className="ml-1 rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-semibold text-gray-600 hover:bg-gray-50">{t('Ajustar')}</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 px-4 py-3.5 sm:px-5">
            <p className="text-sm text-gray-400">
              <span className="font-semibold text-gray-700">{fromRow}–{toRow}</span> {t('de')}{' '}
              <span className="font-semibold text-gray-700">{totalElements}</span> {t('productos')}
            </p>
            <div className="flex items-center gap-1">
              <button onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0}
                className="flex items-center gap-1 rounded-xl border border-gray-200 px-3 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-40 transition-colors">
                <ChevronLeft size={14} />{t('Anterior')}
              </button>
              <span className="px-3 text-sm font-medium text-gray-500">{page + 1} / {totalPages}</span>
              <button onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1}
                className="flex items-center gap-1 rounded-xl border border-gray-200 px-3 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-40 transition-colors">
                {t('Siguiente')}<ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {historyOf && <HistoryModal row={historyOf} onClose={() => setHistoryOf(null)} />}
      {adjusting && <AdjustModal row={adjusting} onClose={() => setAdjusting(null)} />}
      {excelOpen && <ExcelModal isOwner={isOwner} onClose={() => setExcelOpen(false)} />}
      {loadingFrom && <FromParameterModal parameters={yesNoParameters} onClose={() => setLoadingFrom(false)} />}
    </div>
  )
}

function OverChip({ t }) {
  return (
    <span title={t('Tienes más con factura que en stock: se vendió sin facturar. Solo se puede facturar lo que hay.')}
      className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-700">
      <AlertTriangle size={10} /> {t('más que el stock')}
    </span>
  )
}

/**
 * Cargar desde un parámetro Sí/No (11-dic-2026): el negocio ya marcaba «qué tiene factura» en un parámetro suyo.
 * Cada producto con «Sí», con stock y sin nada con factura todavía, queda con todo su stock de hoy con factura.
 * Primero se ve cuántos son; nada cambia hasta confirmar.
 */
function FromParameterModal({ parameters, onClose }) {
  const t = useT()
  const guess = parameters.find((p) => /fac/i.test(p.name)) ?? parameters[0]
  const [parameterId, setParameterId] = useState(guess?.id ?? '')
  const { data: preview, isFetching, error: previewError } = useInvoiceFromParameterPreview(parameterId)
  const load = useInvoiceFromParameter()
  const [error, setError] = useState(null)
  const n = Number(preview?.products ?? 0)
  const confirm = async () => {
    setError(null)
    try {
      const done = await load.mutateAsync(parameterId)
      toast.success(t('{n} producto(s) ahora tienen su stock con factura', { n: done.products }))
      onClose()
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }
  return (
    <Shell title={t('Cargar desde un parámetro Sí/No')} subtitle={t('Si ya marcabas en un parámetro qué productos tienen factura, tráelos de ahí.')} onClose={onClose}>
      <div className="flex flex-col gap-4" data-testid="invoice-from-parameter-modal">
        <label className="block text-sm font-semibold text-gray-700">{t('¿En qué parámetro lo marcabas?')}
          <select value={parameterId} onChange={(e) => setParameterId(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm font-normal text-gray-700 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20">
            {parameters.map((p) => <option key={p.id} value={p.id}>{p.name} ({t('{n} productos', { n: p.productsCount })})</option>)}
          </select>
        </label>
        {isFetching && !preview ? (
          <div className="h-24 animate-pulse rounded-xl bg-gray-100" />
        ) : preview ? (
          <div className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-3">
            <div className="rounded-xl bg-sky-50 px-3 py-2"><p className="text-gray-500">{t('Se cargan')}</p><p className="text-lg font-bold text-sky-700">{t('{n} productos', { n })}</p><p className="text-xs text-gray-500">{t('{u} unidades en total', { u: formatQty(preview.units) })}</p></div>
            <div className="rounded-xl bg-gray-50 px-3 py-2"><p className="text-gray-500">{t('Ya tenían stock con factura')}</p><p className="text-lg font-bold text-gray-800">{preview.alreadyLoaded}</p><p className="text-xs text-gray-500">{t('No se tocan')}</p></div>
            <div className="rounded-xl bg-gray-50 px-3 py-2"><p className="text-gray-500">{t('Con «Sí» pero sin stock')}</p><p className="text-lg font-bold text-gray-800">{preview.withoutStock}</p><p className="text-xs text-gray-500">{t('Nada que cargar')}</p></div>
          </div>
        ) : null}
        <p className="text-xs text-gray-600">
          {t('Cada producto con «Sí» queda con TODO su stock de hoy como stock con factura. Si de alguno solo una parte tiene factura, corrígelo después con «Ajustar». Tu parámetro no cambia, y el stock de siempre tampoco.')}
        </p>
        {(error || previewError) && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error ?? getErrorMessage(previewError)}</p>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50">{t('Cancelar')}</button>
          <button type="button" onClick={confirm} disabled={!preview || n === 0 || load.isPending} data-testid="invoice-from-parameter-confirm"
            className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
            {load.isPending && <Loader2 size={15} className="animate-spin" />}
            {n === 0 ? t('No hay nada que cargar') : t('Cargar {n} productos', { n })}
          </button>
        </div>
      </div>
    </Shell>
  )
}

/**
 * «Con factura» en Excel (William; Frank, 11-dic-2026). Bajar: lo que hay con factura, o todos los productos para
 * rellenar. Subir (solo el dueño): primero se enseña qué cambiaría; nada se guarda hasta confirmar.
 */
function ExcelModal({ isOwner, onClose }) {
  const t = useT()
  const upload = useInvoiceExcelUpload()
  const [downloading, setDownloading] = useState(null)
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [error, setError] = useState(null)
  const download = async (all) => {
    setDownloading(all ? 'all' : 'with')
    setError(null)
    try {
      const res = await invoiceStockApi.excel(all)
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url
      a.download = all ? 'con-factura-todos.xlsx' : 'con-factura.xlsx'
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      setError(t('No se pudo descargar el Excel. Inténtalo otra vez.'))
    } finally {
      setDownloading(null)
    }
  }
  const pick = async (f) => {
    setFile(f ?? null)
    setPreview(null)
    setError(null)
    if (!f) return
    try {
      setPreview(await upload.mutateAsync({ file: f, apply: false }))
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }
  const confirm = async () => {
    setError(null)
    try {
      const done = await upload.mutateAsync({ file, apply: true })
      toast.success(t('{n} producto(s) actualizados', { n: done.toChange }))
      onClose()
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }
  const dlBtn = 'flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50'
  return (
    <Shell title={t('Con factura en Excel')} subtitle={t('Baja el listado, o rellénalo en Excel y súbelo.')} onClose={onClose}>
      <div className="flex flex-col gap-5" data-testid="invoice-excel-modal">
        <div>
          <p className="text-sm font-semibold text-gray-800">{t('1. Descargar')}</p>
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button type="button" onClick={() => download(false)} disabled={!!downloading} data-testid="invoice-excel-download-with" className={dlBtn}>
              {downloading === 'with' ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />} {t('Solo los que tienen factura')}
            </button>
            <button type="button" onClick={() => download(true)} disabled={!!downloading} data-testid="invoice-excel-download-all" className={dlBtn}>
              {downloading === 'all' ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />} {t('Todos mis productos (para rellenar)')}
            </button>
          </div>
        </div>
        {isOwner && (
          <div>
            <p className="text-sm font-semibold text-gray-800">{t('2. Subir el Excel rellenado')}</p>
            <p className="mt-1 text-xs text-gray-600">{t('En la columna «Con factura» escribe cuántos tienes con factura de cada producto. No cambies el SKU. La celda vacía no toca ese producto. Tu stock de siempre no cambia.')}</p>
            <label className="mt-2 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-sky-300 bg-sky-50 px-3 py-4 text-sm font-semibold text-sky-800 hover:bg-sky-100">
              <Upload size={15} /> <span className="truncate">{file ? file.name : t('Elegir archivo (.xlsx)')}</span>
              <input type="file" accept=".xlsx,.xls" className="hidden" data-testid="invoice-excel-file"
                onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }} />
            </label>
            {upload.isPending && !preview && <div className="mt-3 h-20 animate-pulse rounded-xl bg-gray-100" />}
            {preview && (
              <div className="mt-3 flex flex-col gap-3" data-testid="invoice-excel-preview">
                <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
                  <div className="rounded-xl bg-sky-50 px-3 py-2"><p className="text-gray-500">{t('Cambian')}</p><p className="text-lg font-bold text-sky-700">{preview.toChange}</p></div>
                  <div className="rounded-xl bg-gray-50 px-3 py-2"><p className="text-gray-500">{t('Ya estaban igual')}</p><p className="text-lg font-bold text-gray-800">{preview.unchanged}</p></div>
                  <div className="rounded-xl bg-gray-50 px-3 py-2"><p className="text-gray-500">{t('Celda vacía')}</p><p className="text-lg font-bold text-gray-800">{preview.blank}</p></div>
                  <div className="rounded-xl bg-gray-50 px-3 py-2"><p className="text-gray-500">{t('Con problema')}</p><p className={`text-lg font-bold ${preview.problemCount > 0 ? 'text-red-600' : 'text-gray-800'}`}>{preview.problemCount}</p></div>
                </div>
                {preview.changes.length > 0 && (
                  <ul className="max-h-40 divide-y divide-gray-100 overflow-y-auto rounded-xl border border-gray-200 text-sm">
                    {preview.changes.map((c) => (
                      <li key={c.sku} className="flex items-center justify-between gap-3 px-3 py-1.5">
                        <span className="min-w-0 truncate text-gray-800"><span className="font-mono text-xs text-gray-400">{c.sku}</span> {c.name}</span>
                        <span className="flex-shrink-0 whitespace-nowrap text-gray-500">{formatQty(c.before)} → <b className="text-sky-700">{formatQty(c.after)}</b>{c.overStock && <span className="ml-1 text-amber-600" title={t('Más con factura que en stock')}>⚠</span>}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {preview.problemCount > 0 && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    <p className="font-semibold">{t('Estas filas no se cargan (el resto sí):')}</p>
                    <ul className="mt-1 max-h-28 overflow-y-auto">
                      {preview.problems.map((x) => <li key={x.row}>{t('Fila {n}', { n: x.row })} · <span className="font-mono">{x.sku}</span> · {x.reason}</li>)}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50">{t('Cerrar')}</button>
          {isOwner && preview && (
            <button type="button" onClick={confirm} disabled={preview.toChange === 0 || upload.isPending} data-testid="invoice-excel-confirm"
              className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
              {upload.isPending && <Loader2 size={15} className="animate-spin" />}
              {preview.toChange === 0 ? t('No hay nada que cambiar') : t('Guardar {n} cambios', { n: preview.toChange })}
            </button>
          )}
        </div>
      </div>
    </Shell>
  )
}

function Shell({ title, subtitle, onClose, children }) {
  const t = useT()
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div className="flex max-h-[90vh] w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-xl sm:max-w-2xl sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3 border-b border-gray-200 px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <h3 className="font-bold leading-tight text-gray-900">{title}</h3>
            {subtitle && <p className="mt-0.5 truncate text-xs text-gray-500">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} title={t('Cerrar')} className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100"><X size={18} /></button>
        </div>
        <div className="overflow-y-auto px-4 py-4 sm:px-6">{children}</div>
      </div>
    </div>
  )
}

/** Kardex del stock con factura de un producto: lo más nuevo primero. */
function HistoryModal({ row, onClose }) {
  const t = useT()
  const [page, setPage] = useState(0)
  const { data, isLoading } = useInvoiceStockMovements({ productId: row.productId, page, size: 30 })
  const moves = data?.content ?? []
  const totalPages = data?.totalPages ?? 0
  return (
    <Shell title={t('Movimientos del stock con factura')} subtitle={row.name} onClose={onClose}>
      {isLoading ? (
        <div className="flex justify-center py-10"><Loader2 size={20} className="animate-spin text-gray-400" /></div>
      ) : moves.length === 0 ? (
        <p className="py-10 text-center text-sm text-gray-500">{t('Este producto todavía no tiene movimientos con factura.')}</p>
      ) : (
        <ul className="divide-y divide-gray-100" data-testid="invoice-history">
          {moves.map((m) => {
            const q = Number(m.quantity)
            return (
              <li key={m.id} className="flex items-start justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-900">{t(INVOICE_MOVE_LABEL[m.type] ?? m.type)}{m.document && <span className="ml-1.5 font-mono text-xs font-normal text-gray-500">{m.document}</span>}</p>
                  <p className="truncate text-xs text-gray-500">{formatNumericDate(m.createdAt)}{m.userName && <> · {m.userName}</>}{m.notes && <> · {m.notes}</>}</p>
                </div>
                <div className="flex-shrink-0 text-right">
                  <p className={`text-sm font-bold ${q >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{q >= 0 ? '+' : '−'}{formatQty(Math.abs(q))}</p>
                  <p className="text-[11px] text-gray-400">{t('queda {n}', { n: formatQty(m.stockAfter) })}</p>
                </div>
              </li>
            )
          })}
        </ul>
      )}
      {totalPages > 1 && (
        <div className="mt-3 flex items-center justify-end gap-1">
          <button onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0} className="rounded-xl border border-gray-200 px-3 py-1.5 text-sm text-gray-600 disabled:opacity-40">{t('Anterior')}</button>
          <span className="px-2 text-sm text-gray-500">{page + 1} / {totalPages}</span>
          <button onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1} className="rounded-xl border border-gray-200 px-3 py-1.5 text-sm text-gray-600 disabled:opacity-40">{t('Siguiente')}</button>
        </div>
      )}
    </Shell>
  )
}

/** El dueño fija cuánto stock con factura tiene el producto (la cantidad que QUEDA). */
function AdjustModal({ row, onClose }) {
  const t = useT()
  const adjust = useAdjustInvoiceStock()
  const [quantity, setQuantity] = useState(Number(row.invoiceStock) || 0)
  const [notes, setNotes] = useState('')
  const [error, setError] = useState(null)
  const q = Number(quantity)
  const valid = quantity != null && quantity !== '' && Number.isFinite(q) && q >= 0
  const same = valid && Math.abs(q - Number(row.invoiceStock)) < 1e-9
  const over = valid && q > Number(row.currentStock)
  const save = async () => {
    setError(null)
    try {
      await adjust.mutateAsync({ productId: row.productId, quantity: q, ...(notes.trim() && { notes: notes.trim() }) })
      toast.success(t('Stock con factura actualizado'))
      onClose()
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }
  return (
    <Shell title={t('Ajustar stock con factura')} subtitle={row.name} onClose={onClose}>
      <div className="space-y-4" data-testid="invoice-adjust">
        <div className="grid grid-cols-2 gap-2 text-center text-xs">
          <div className="rounded-xl bg-sky-50 px-3 py-2"><p className="text-gray-500">{t('Con factura hoy')}</p><p className="text-lg font-bold text-sky-700">{formatQty(row.invoiceStock)}</p></div>
          <div className="rounded-xl bg-gray-50 px-3 py-2"><p className="text-gray-500">{t('Stock')}</p><p className="text-lg font-bold text-gray-800">{formatQty(row.currentStock)}</p></div>
        </div>
        <QuantityInput value={quantity} onChange={setQuantity} unit={row.unit || t('unidad')} maxDecimals={3}
          label={t('¿Cuántas tienes con factura?')} className="w-full" />
        {over && (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 ring-1 ring-amber-100">
            {t('Es más de lo que hay en stock ({n}). Se guarda igual, pero solo podrás facturar lo que hay.', { n: formatQty(row.currentStock) })}
          </p>
        )}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-gray-700">{t('Motivo (opcional)')}</label>
          <input value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={250} placeholder={t('Carga inicial, factura F001-123…')}
            className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20" />
        </div>
        <p className="text-xs text-gray-500">{t('Solo cambia el stock con factura. El stock del producto no se toca.')}</p>
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50">{t('Cancelar')}</button>
          <button type="button" onClick={save} disabled={!valid || same || adjust.isPending} data-testid="invoice-adjust-save"
            className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
            {adjust.isPending && <Loader2 size={14} className="animate-spin" />} {t('Guardar')}
          </button>
        </div>
      </div>
    </Shell>
  )
}
