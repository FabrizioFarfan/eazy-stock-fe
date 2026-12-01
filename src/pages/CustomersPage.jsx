import { formatPhoneDisplay } from '../utils/phone'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Search, Users, ChevronLeft, ChevronRight, AlertTriangle, ArrowRight, Wallet, Award, X, MoreHorizontal, Trash2, Archive, Loader2, Eye } from 'lucide-react'
import { createPortal } from 'react-dom'
import { toast } from 'sonner'
import DeleteCustomerModal from '../components/customers/DeleteCustomerModal'
import DeletedCustomersModal from '../components/customers/DeletedCustomersModal'
import { getErrorMessage } from '../utils/handleApiError'
import { AccountsSwitcher, ReportHero, ReportHeader } from '../components/reports/ReportKit'
import { useReceivables } from '../hooks/useReports'
import { useDebounce } from '../hooks/useDebounce'
import { useCustomers, useBulkDeleteCustomers } from '../hooks/useCustomers'
import { useAuth } from '../context/AuthContext'
import CustomerFormModal from '../components/customers/CustomerFormModal'
import { formatPrice } from '../utils/formatMoney'
import HelpDrawer from '../components/common/HelpDrawer'
import { useT } from '../i18n'

const PAGE_SIZE = 20

// Acceso grande (mismo que Dashboard / Productos / Ventas).
function Tile({ icon: Icon, label, hint, onClick, primary, className = '' }) {
  return (
    <button type="button" onClick={onClick}
      className={`group flex items-center gap-3 rounded-2xl p-4 text-left transition-all active:scale-[0.98] ${
        primary
          ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30 hover:bg-blue-700'
          : 'border border-gray-100 bg-white shadow-sm hover:border-blue-200 hover:shadow-md'
      } ${className}`}>
      <div className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl ${
        primary ? 'bg-white/20 text-white' : 'bg-blue-50 text-blue-600'}`}>
        <Icon size={19} />
      </div>
      <div className="min-w-0 flex-1">
        <p className={`text-sm font-bold ${primary ? 'text-white' : 'text-gray-900'}`}>{label}</p>
        <p className={`truncate text-xs ${primary ? 'text-white/80' : 'text-gray-400'}`}>{hint}</p>
      </div>
      <ArrowRight size={15} className={`hidden flex-shrink-0 transition-transform group-hover:translate-x-0.5 sm:block ${primary ? 'text-white/80' : 'text-gray-300'}`} />
    </button>
  )
}

function DebtBadge({ debt, limit }) {
  const t = useT()
  const value = Number(debt ?? 0)
  if (value <= 0) {
    return <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-100">{t('Sin deuda')}</span>
  }
  if (limit != null && Number(limit) > 0 && value > Number(limit)) {
    return <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700 ring-1 ring-red-100">
      <AlertTriangle size={11} /> {t('Excede límite')}
    </span>
  }
  return <span className="inline-flex rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 ring-1 ring-amber-100">{t('Debe')}</span>
}

function SkeletonRow() {
  return (
    <tr>
      {Array.from({ length: 5 }).map((_, i) => (
        <td key={i} className="px-5 py-3.5">
          <div className="h-4 animate-pulse rounded-lg bg-gray-100" />
        </td>
      ))}
    </tr>
  )
}

// ⋯ de cada cliente (William, 1-dic-2026): ver la ficha o eliminarlo sin abrirla.
function RowMenu({ onOpen, onDelete }) {
  const t = useT()
  const [pos, setPos] = useState(null)   // { top, left } en la ventana: la tabla tiene overflow y cortaría el menú
  const ref = useRef(null)
  const menuRef = useRef(null)
  useEffect(() => {
    if (!pos) return
    const close = (e) => {
      if (ref.current?.contains(e.target) || menuRef.current?.contains(e.target)) return
      setPos(null)
    }
    const shut = () => setPos(null)
    document.addEventListener('mousedown', close)
    window.addEventListener('scroll', shut, true)
    window.addEventListener('resize', shut)
    return () => {
      document.removeEventListener('mousedown', close)
      window.removeEventListener('scroll', shut, true)
      window.removeEventListener('resize', shut)
    }
  }, [pos])
  const toggle = () => {
    if (pos) { setPos(null); return }
    const r = ref.current.getBoundingClientRect()
    const below = window.innerHeight - r.bottom > 110
    setPos({ top: below ? r.bottom + 4 : r.top - 96, left: Math.max(8, r.right - 192) })
  }
  return (
    <div className="relative" onClick={(e) => e.stopPropagation()}>
      <button ref={ref} type="button" onClick={toggle} aria-label={t('Más acciones')} aria-expanded={!!pos} data-testid="customer-row-menu"
        className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700"><MoreHorizontal size={18} /></button>
      {pos && createPortal(
        <div ref={menuRef} style={{ top: pos.top, left: pos.left }}
          className="fixed z-[90] w-48 overflow-hidden rounded-xl border border-gray-100 bg-white py-1 text-sm shadow-xl">
          <button type="button" onClick={() => { setPos(null); onOpen() }} className="flex w-full items-center gap-2 px-3 py-2 text-left font-medium text-gray-700 hover:bg-gray-50"><Eye size={15} />{t('Ver ficha')}</button>
          <button type="button" onClick={() => { setPos(null); onDelete() }} data-testid="customer-row-delete"
            className="flex w-full items-center gap-2 px-3 py-2 text-left font-semibold text-red-600 hover:bg-red-50"><Trash2 size={15} />{t('Eliminar cliente')}</button>
        </div>,
        document.body,
      )}
    </div>
  )
}

/** «Eliminar seleccionados»: confirma y luego dice qué pasó con cada grupo. */
function BulkDeleteModal({ ids, scope, onClose, onDone }) {
  const t = useT()
  const bulk = useBulkDeleteCustomers()
  const [result, setResult] = useState(null)
  const run = async () => {
    try {
      const r = await bulk.mutateAsync({ ids, params: scope })
      setResult(r)
      onDone(r)
      if (r.deleted > 0) toast.success(r.deleted === 1 ? t('1 cliente eliminado') : t('{n} clientes eliminados', { n: r.deleted }))
    } catch (err) { toast.error(getErrorMessage(err)) }
  }
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div role="dialog" aria-modal="true" data-testid="bulk-delete-modal" className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-gray-100 px-6 py-4">
          <p className="text-lg font-extrabold text-gray-900">{result ? t('Listo') : (ids.length === 1 ? t('¿Eliminar 1 cliente?') : t('¿Eliminar {n} clientes?', { n: ids.length }))}</p>
          <button type="button" onClick={onClose} aria-label={t('Cerrar')} className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100"><X size={18} /></button>
        </div>
        <div className="flex flex-col gap-3 px-6 py-5 text-sm text-gray-700">
          {!result ? (
            <>
              <p>{t('Los que tienen ventas o pagos se eliminan igual, pero su historial se conserva. Los que te deben dinero NO se tocan: se quedan en tu lista.')}</p>
              <p className="text-xs text-gray-500">{t('Todos van a «Clientes eliminados» y se pueden restaurar durante 30 días.')}</p>
              <div className="mt-2 flex justify-end gap-2">
                <button type="button" onClick={onClose} className="rounded-xl border border-gray-200 px-4 py-2.5 font-semibold text-gray-700 hover:bg-gray-50">{t('Cancelar')}</button>
                <button type="button" onClick={run} disabled={bulk.isPending} data-testid="bulk-delete-submit"
                  className="flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 font-bold text-white hover:bg-red-700 disabled:opacity-50">
                  {bulk.isPending ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}{t('Eliminar seleccionados')}
                </button>
              </div>
            </>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" data-testid="bulk-delete-result">
              <div className="rounded-xl bg-emerald-50 px-4 py-3 text-emerald-900">
                <p className="text-2xl font-extrabold">{result.deleted}</p>
                <p className="text-xs">{t('eliminados')}{result.withHistory > 0 && ` · ${t('{n} con historial que se conserva', { n: result.withHistory })}`}</p>
              </div>
              <div className={`rounded-xl px-4 py-3 ${result.blocked.length ? 'bg-amber-50 text-amber-900' : 'bg-gray-50 text-gray-500'}`}>
                <p className="text-2xl font-extrabold">{result.blocked.length}</p>
                <p className="text-xs">{t('no se eliminaron porque te deben')}</p>
              </div>
              {result.blocked.length > 0 && (
                <ul className="sm:col-span-2 max-h-48 divide-y divide-amber-100 overflow-y-auto rounded-xl border border-amber-100">
                  {result.blocked.map((b) => (
                    <li key={b.id} className="flex justify-between gap-3 px-3 py-2"><span className="font-semibold">{b.name}</span><span className="font-bold tabular-nums">{formatPrice(b.debt)}</span></li>
                  ))}
                </ul>
              )}
              <button type="button" onClick={onClose} className="sm:col-span-2 rounded-xl bg-gray-900 px-4 py-2.5 font-bold text-white">{t('Cerrar')}</button>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}

export default function CustomersPage() {
  const navigate = useNavigate()
  const t = useT()
  const { user, can } = useAuth()
  const canManage = can('canManageCustomers')

  const [page, setPage]               = useState(0)
  const [search, setSearch]           = useState('')
  const [withDebt, setWithDebt]       = useState(false)
  const [editing, setEditing]         = useState(null)  // null | 'new' | customer object
  // Eliminar (William, 1-dic-2026): uno desde ⋯, varios con casillas, y la papelera.
  const [deleting, setDeleting]       = useState(null)
  const [showTrash, setShowTrash]     = useState(false)
  const [selected, setSelected]       = useState(() => new Set())
  const [bulkOpen, setBulkOpen]       = useState(false)
  const toggleSel = (id) => setSelected((prev) => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n })

  const debouncedSearch = useDebounce(search, 350)

  const params = {
    page,
    size: PAGE_SIZE,
    ...(debouncedSearch && { search: debouncedSearch }),
    ...(withDebt && { withDebt: true }),
    ...(user?.role === 'SUPER_ADMIN' && user?.businessId && { businessId: user.businessId }),
  }
  const { data, isLoading, isFetching } = useCustomers(params)

  // Cifras de la franja: todos los clientes, cuántos deben y cuánto (el total
  // por cobrar solo lo ve quien ve reportes).
  const scope = user?.role === 'SUPER_ADMIN' && user?.businessId ? { businessId: user.businessId } : {}
  const { data: allC }  = useCustomers({ page: 0, size: 1, ...scope })
  const { data: debtC } = useCustomers({ page: 0, size: 1, withDebt: true, ...scope })
  const canReports = can('canViewReports')
  const { data: recv }  = useReceivables(Object.keys(scope).length ? scope : undefined, { enabled: canReports })

  const items         = data?.content       ?? []
  const totalElements = data?.totalElements ?? 0
  const totalPages    = data?.totalPages    ?? 0
  const fromRow       = totalElements === 0 ? 0 : page * PAGE_SIZE + 1
  const toRow         = Math.min((page + 1) * PAGE_SIZE, totalElements)
  const allOnPage     = items.length > 0 && items.every((c) => selected.has(c.id))
  const togglePage    = () => setSelected((prev) => {
    const n = new Set(prev)
    if (allOnPage) items.forEach((c) => n.delete(c.id)); else items.forEach((c) => n.add(c.id))
    return n
  })

  return (
    <div className="flex flex-col gap-5">
      <ReportHeader icon={Users} title={t('Clientes')}
        subtitle={t('A quién le vendes, quién te debe y cuánto')}
        help={(
          <HelpDrawer title={t('Cómo usar Clientes')} autoOpenKey="eazystock_customers_help_v2">
            <p>{t('Registra a tus clientes para poder venderles al fiado y llevar su cuenta al día.')}</p>
            <div className="rounded-xl border border-gray-100 bg-gray-50/60 p-3">
              <p className="font-semibold text-gray-800">👆 {t('Click en un cliente')}</p>
              <p className="mt-1">{t('Ves su estado de cuenta completo: deuda actual, límite de crédito, % del límite usado e historial de cargos, pagos y ajustes. Desde ahí registras pagos.')}</p>
            </div>
            <div className="rounded-xl border border-gray-100 bg-gray-50/60 p-3">
              <p className="font-semibold text-gray-800">💰 {t('¿Cómo se genera la deuda (fiado)?')}</p>
              <p className="mt-1">{t('Al hacer una venta al fiado en "Nueva venta", eliges el cliente y la deuda se anota sola en su cuenta. Solo puede fiar quien tenga el permiso "Vender al fiado", y el límite de crédito de cada cliente frena las ventas que lo superen (límite 0 = no se le fía).')}</p>
            </div>
            <div className="rounded-xl border border-gray-100 bg-gray-50/60 p-3">
              <p className="font-semibold text-gray-800">📄 {t('Estado de cuenta en PDF')}</p>
              <p className="mt-1">{t('En la ficha del cliente, el botón "PDF de deuda" genera una carta cordial con el detalle producto por producto de lo que compró al fiado, los pagos que ya hizo y el saldo pendiente. Ideal para entregarla en mano o enviarla por correo.')}</p>
            </div>
            <div className="rounded-xl border border-gray-100 bg-gray-50/60 p-3">
              <p className="font-semibold text-gray-800">💬 {t('Recordatorio por WhatsApp')}</p>
              <p className="mt-1">{t('Si el cliente tiene teléfono guardado, el botón verde "WhatsApp" abre su chat con un mensaje de recordatorio ya escrito con el saldo que debe. Mándalo y, si quieres, adjunta el PDF en el mismo chat.')}</p>
            </div>
            <div className="rounded-xl border border-gray-100 bg-gray-50/60 p-3">
              <p className="font-semibold text-gray-800">✅ {t('Cuando te pague')}</p>
              <p className="mt-1">{t('Usa "Registrar pago" con el monto recibido: la deuda baja al instante y queda asentada en el historial. Con "Ajustar deuda" corriges saldos (siempre con un motivo que queda registrado).')}</p>
            </div>
            <div className="rounded-xl border border-gray-100 bg-gray-50/60 p-3">
              <p className="font-semibold text-gray-800">🗑️ {t('Eliminar un cliente')}</p>
              <p className="mt-1">{t('Con los tres puntos (⋯) de cada cliente, o desde su ficha, lo eliminas. Sus ventas y pagos se conservan en tu historial. Si te debe dinero no se puede eliminar hasta que pague (o el dueño perdone la deuda). Para eliminar varios, marca sus casillas. Los eliminados quedan 30 días en «Clientes eliminados», donde los puedes restaurar.')}</p>
            </div>
            <p className="text-xs text-gray-400">{t('Tip: el total que te deben todos tus clientes lo ves junto en Cuentas → Por cobrar. Marca "Solo con deuda" para ver únicamente a quienes te deben.')}</p>
          </HelpDrawer>
        )} />

      <AccountsSwitcher />

      {/* Franja + accesos grandes */}
      <div className={`grid grid-cols-1 gap-4 ${canManage || canReports ? 'lg:grid-cols-3' : ''}`}>
        <div className={canManage || canReports ? 'lg:col-span-2' : ''}>
          <ReportHero icon={Users} label={t('Tus clientes')} loading={allC == null}
            value={allC?.totalElements ?? 0}
            cells={[
              [t('Con deuda'), debtC?.totalElements ?? 0, Number(debtC?.totalElements) > 0 ? 'text-amber-200' : ''],
              ...(canReports ? [[t('Te deben'), formatPrice(recv?.totalReceivable ?? 0)]] : []),
              [t('Al día'), Math.max(0, (allC?.totalElements ?? 0) - (debtC?.totalElements ?? 0))],
            ]} />
        </div>
        {(canManage || canReports) && <div className="grid grid-cols-2 gap-3 lg:grid-cols-1 lg:content-start">
          {canManage && (
            <Tile primary icon={Plus} label={t('Nuevo cliente')} hint={t('Para venderle al fiado y saber qué compra')}
              onClick={() => setEditing('new')} className="col-span-2 lg:col-span-1" />
          )}
          {canReports && (
            <Tile icon={Wallet} label={t('Cuentas x cobrar')} hint={t('Lo que te deben')} onClick={() => navigate('/reports/receivables')} />
          )}
          {canReports && (
            <Tile icon={Award} label={t('Análisis de clientes')} hint={t('Quién te compra más')} onClick={() => navigate('/reports/customers')} />
          )}
          {canManage && (
            <Tile icon={Archive} label={t('Clientes eliminados')} hint={t('Restaurar en 30 días')} onClick={() => setShowTrash(true)} />
          )}
        </div>}
      </div>

      {/* Buscador grande + atajos */}
      <div className="rounded-2xl border border-gray-100 bg-white p-3 shadow-sm sm:p-4">
        <div className="relative">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text" placeholder={t('Buscar por nombre, documento o teléfono...')}
            value={search} onChange={(e) => { setSearch(e.target.value); setPage(0) }}
            className="w-full rounded-xl border border-gray-200 bg-gray-50/60 py-3 pl-11 pr-10 text-base text-gray-900 outline-none transition-colors focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-600/20"
          />
          {search && (
            <button type="button" onClick={() => { setSearch(''); setPage(0) }} title={t('Limpiar')}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-gray-400 hover:bg-gray-200 hover:text-gray-700">
              <X size={15} />
            </button>
          )}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {[[false, t('Todos'), allC?.totalElements], [true, t('Con deuda'), debtC?.totalElements]].map(([val, label, n]) => (
            <button key={String(val)} type="button" onClick={() => { setWithDebt(val); setPage(0) }} aria-pressed={withDebt === val}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition-all ${
                withDebt === val
                  ? 'border-blue-600 bg-blue-600 text-white shadow-sm shadow-blue-600/30'
                  : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
              }`}>
              {label}
              {n != null && <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${withDebt === val ? 'bg-white/20' : 'bg-gray-100 text-gray-600'}`}>{n}</span>}
            </button>
          ))}
        </div>
      </div>

      {canManage && selected.size > 0 && (
        <div className="sticky top-2 z-20 flex flex-wrap items-center gap-2 rounded-2xl border border-red-100 bg-white px-4 py-3 shadow-lg" data-testid="customers-selection-bar">
          <span className="text-sm font-bold text-gray-900">{selected.size === 1 ? t('1 seleccionado') : t('{n} seleccionados', { n: selected.size })}</span>
          <button type="button" onClick={() => setSelected(new Set())} className="rounded-lg px-2 py-1 text-sm font-semibold text-gray-500 hover:bg-gray-100">{t('Quitar selección')}</button>
          <button type="button" onClick={() => setBulkOpen(true)} data-testid="bulk-delete-open"
            className="ml-auto flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700"><Trash2 size={15} />{t('Eliminar seleccionados')}</button>
        </div>
      )}

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="md:hidden">
          {isLoading ? (
            <div className="space-y-3 p-4">{[1, 2, 3].map((i) => <div key={i} className="h-14 animate-pulse rounded-xl bg-gray-100" />)}</div>
          ) : items.length === 0 ? (
            <p className="px-5 py-14 text-center text-sm font-semibold text-gray-500">
              {search || withDebt ? t('No hay clientes con estos filtros') : t('Aún no tenés clientes')}
            </p>
          ) : (
            <ul className={`divide-y divide-gray-100 ${isFetching ? 'opacity-60' : ''}`}>
              {items.map((c) => (
                <li key={c.id} className="flex items-center gap-1 pr-2">
                  {canManage && (
                    <input type="checkbox" checked={selected.has(c.id)} onChange={() => toggleSel(c.id)} aria-label={t('Seleccionar {name}', { name: c.name })}
                      className="ml-4 h-4 w-4 flex-shrink-0 accent-red-600" />
                  )}
                  <button type="button" onClick={() => navigate(`/customers/${c.id}`)}
                    className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3.5 text-left hover:bg-blue-50/40">
                    <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-blue-50 text-sm font-bold text-blue-700">
                      {c.name?.trim()?.[0]?.toUpperCase() ?? '?'}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-sm font-semibold text-gray-900">{c.name}</span>
                      <span className="block truncate text-xs text-gray-400">{formatPhoneDisplay(c.phone) || c.documentId || '—'}</span>
                    </span>
                    <span className="flex flex-shrink-0 flex-col items-end gap-1">
                      <span className="text-sm font-bold text-gray-900">{formatPrice(c.currentDebt)}</span>
                      <DebtBadge debt={c.currentDebt} limit={c.creditLimit} />
                    </span>
                  </button>
                  {canManage && <RowMenu onOpen={() => navigate(`/customers/${c.id}`)} onDelete={() => setDeleting(c)} />}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/60">
                {canManage && (
                  <th className="w-10 py-3.5 pl-5">
                    <input type="checkbox" checked={allOnPage} onChange={togglePage} aria-label={t('Seleccionar todos los de esta página')} className="h-4 w-4 accent-red-600" data-testid="customers-select-page" />
                  </th>
                )}
                <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-widest text-gray-400">{t('Nombre')}</th>
                <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-widest text-gray-400">{t('Documento')}</th>
                <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-widest text-gray-400">{t('Teléfono')}</th>
                <th className="px-5 py-3.5 text-right text-xs font-semibold uppercase tracking-widest text-gray-400">{t('Deuda actual')}</th>
                <th className="px-5 py-3.5 text-center text-xs font-semibold uppercase tracking-widest text-gray-400">{t('Estado')}</th>
                {canManage && <th className="w-12" />}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={canManage ? 7 : 5}>
                    <div className="flex flex-col items-center gap-4 py-16">
                      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-100">
                        <Users size={28} className="text-gray-400" />
                      </div>
                      <div className="text-center">
                        <p className="text-sm font-semibold text-gray-700">
                          {search || withDebt ? t('No hay clientes con estos filtros') : t('Aún no tenés clientes')}
                        </p>
                        <p className="mt-1 text-xs text-gray-400">
                          {t('Creá clientes para vender al fiado y registrar pagos.')}
                        </p>
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                items.map((c) => (
                  <tr key={c.id}
                    className={`cursor-pointer border-b border-gray-50 transition-colors hover:bg-blue-50/40 ${isFetching ? 'opacity-60' : ''}`}
                    onClick={() => navigate(`/customers/${c.id}`)}
                  >
                    {canManage && (
                      <td className="py-3.5 pl-5" onClick={(e) => e.stopPropagation()}>
                        <input type="checkbox" checked={selected.has(c.id)} onChange={() => toggleSel(c.id)} aria-label={t('Seleccionar {name}', { name: c.name })}
                          className="h-4 w-4 accent-red-600" data-testid="customer-select" />
                      </td>
                    )}
                    <td className="px-5 py-3.5 font-semibold text-gray-900">{c.name}</td>
                    <td className="px-5 py-3.5 font-mono text-xs text-gray-500">{c.documentId || '—'}</td>
                    <td className="px-5 py-3.5 text-gray-600">{formatPhoneDisplay(c.phone) || '—'}</td>
                    <td className="px-5 py-3.5 text-right font-bold text-gray-900">{formatPrice(c.currentDebt)}</td>
                    <td className="px-5 py-3.5 text-center"><DebtBadge debt={c.currentDebt} limit={c.creditLimit} /></td>
                    {canManage && <td className="pr-3"><RowMenu onOpen={() => navigate(`/customers/${c.id}`)} onDelete={() => setDeleting(c)} /></td>}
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
              <span className="font-semibold text-gray-700">{totalElements}</span> {t('clientes')}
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

      {editing === 'new' && (
        <CustomerFormModal customer={null} onClose={() => setEditing(null)} />
      )}
      {deleting && (
        <DeleteCustomerModal customer={deleting} onClose={() => setDeleting(null)}
          onDeleted={() => setSelected((prev) => { const n = new Set(prev); n.delete(deleting.id); return n })}
          onPay={() => navigate(`/customers/${deleting.id}`)} onAccount={() => navigate(`/customers/${deleting.id}`)} />
      )}
      {bulkOpen && (
        <BulkDeleteModal ids={[...selected]} scope={scope} onClose={() => setBulkOpen(false)}
          onDone={(r) => setSelected(new Set(r.blocked.map((b) => b.id)))} />
      )}
      {showTrash && <DeletedCustomersModal scope={scope} onClose={() => setShowTrash(false)} />}
    </div>
  )
}
