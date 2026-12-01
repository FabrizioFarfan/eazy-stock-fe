import { useState } from 'react'
import { createPortal } from 'react-dom'
import { AlertTriangle, Trash2, X, Loader2, ShieldCheck, Wallet, FileText, Archive } from 'lucide-react'
import { toast } from 'sonner'
import { useCustomerDeletionCheck, useDeleteCustomer } from '../../hooks/useCustomers'
import { useAuth } from '../../context/AuthContext'
import { formatPrice } from '../../utils/formatMoney'
import { getErrorMessage } from '../../utils/handleApiError'
import { useT } from '../../i18n'

/**
 * ELIMINAR UN CLIENTE (William, 1-dic-2026, nota 258). Antes de confirmar pregunta a la API qué pasa:
 * - sin historial → a «Clientes eliminados» (30 días para restaurar);
 * - con ventas, cotizaciones o pagos → también, y se explica que su historial se conserva;
 * - con deuda → bloqueado: registrar el pago, ver su cuenta o (solo el dueño) perdonar la deuda escribiendo su nombre.
 * `onPay` / `onAccount`: qué hacer con «Registrar pago» y «Ver estado de cuenta» (la lista lleva a la ficha).
 */
export default function DeleteCustomerModal({ customer, onClose, onDeleted, onPay, onAccount }) {
  const t = useT()
  const { user } = useAuth()
  const scope = user?.role === 'SUPER_ADMIN' && user?.businessId ? { businessId: user.businessId } : {}
  const { data: chk, isLoading, isError, error } = useCustomerDeletionCheck(customer.id, scope)
  const remove = useDeleteCustomer()
  const [forgiving, setForgiving] = useState(false)
  const [typed, setTyped] = useState('')

  const norm = (s) => String(s ?? '').trim().replace(/\s+/g, ' ').toLowerCase()
  const nameOk = norm(typed) === norm(customer.name)

  const doDelete = async (forgive = false) => {
    try {
      await remove.mutateAsync({ id: customer.id, params: { ...scope, ...(forgive && { forgiveDebt: true, confirmName: typed }) } })
      toast.success(forgive
        ? t('Deuda perdonada y «{name}» eliminado. Lo puedes restaurar durante 30 días.', { name: customer.name })
        : t('«{name}» eliminado. Lo puedes restaurar durante 30 días.', { name: customer.name }))
      onDeleted?.()
      onClose()
    } catch (err) {
      toast.error(getErrorMessage(err))
    }
  }

  const historyParts = chk ? [
    chk.salesCount > 0 && (chk.salesCount === 1 ? t('1 venta') : t('{n} ventas', { n: chk.salesCount })),
    chk.quotesCount > 0 && (chk.quotesCount === 1 ? t('1 cotización') : t('{n} cotizaciones', { n: chk.quotesCount })),
    chk.paymentsCount > 0 && (chk.paymentsCount === 1 ? t('1 movimiento de su cuenta') : t('{n} movimientos de su cuenta', { n: chk.paymentsCount })),
  ].filter(Boolean) : []

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div role="dialog" aria-modal="true" data-testid="delete-customer-modal"
        className="w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-gray-100 px-5 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl bg-red-50 text-red-600"><Trash2 size={20} /></div>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">{t('Eliminar cliente')}</p>
              <p className="break-words text-2xl font-extrabold leading-tight text-gray-900">{customer.name}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label={t('Cerrar')} className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700"><X size={18} /></button>
        </div>

        <div className="px-5 py-5 sm:px-6">
          {isLoading ? (
            <div className="flex items-center gap-2 py-8 text-sm text-gray-500"><Loader2 size={16} className="animate-spin" />{t('Revisando su historial…')}</div>
          ) : isError ? (
            <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{getErrorMessage(error)}</p>
          ) : chk.state === 'DEBT' ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]" data-testid="delete-customer-debt">
              <div className="rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 p-5 text-white">
                <AlertTriangle size={22} className="text-amber-100" />
                <p className="mt-2 text-sm font-semibold text-amber-50">{t('Te debe')}</p>
                <p className="text-4xl font-extrabold tabular-nums">{formatPrice(chk.debt)}</p>
                <p className="mt-3 text-sm leading-snug text-amber-50">{t('Mientras tenga deuda no se puede eliminar: perderías de vista ese dinero.')}</p>
              </div>
              <div className="flex flex-col gap-2.5">
                {!forgiving ? (
                  <>
                    {onPay && (
                      <button type="button" onClick={() => { onClose(); onPay() }}
                        className="flex items-center gap-3 rounded-xl bg-blue-600 px-4 py-3 text-left text-sm font-bold text-white hover:bg-blue-700">
                        <Wallet size={18} /><span>{t('Registrar pago')}<span className="block text-xs font-medium text-blue-100">{t('Si ya te pagó, anótalo y luego lo eliminas')}</span></span>
                      </button>
                    )}
                    {onAccount && (
                      <button type="button" onClick={() => { onClose(); onAccount() }}
                        className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 text-left text-sm font-bold text-gray-800 hover:bg-gray-50">
                        <FileText size={18} className="text-gray-500" /><span>{t('Ver estado de cuenta')}<span className="block text-xs font-medium text-gray-500">{t('Qué compró al fiado y qué pagó')}</span></span>
                      </button>
                    )}
                    {chk.canForgive ? (
                      <button type="button" onClick={() => setForgiving(true)} data-testid="forgive-start"
                        className="mt-1 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-left text-sm font-bold text-red-700 hover:bg-red-100">
                        <Trash2 size={18} /><span>{t('Perdonar la deuda y eliminar')}<span className="block text-xs font-medium text-red-600">{t('Solo si ya no la vas a cobrar. Queda anotado en su cuenta.')}</span></span>
                      </button>
                    ) : (
                      <p className="mt-1 rounded-xl bg-gray-50 px-4 py-3 text-xs text-gray-500">{t('Solo el dueño puede perdonar una deuda.')}</p>
                    )}
                  </>
                ) : (
                  <div className="flex flex-col gap-3" data-testid="forgive-confirm">
                    <p className="text-sm text-gray-700">
                      {t('Vas a perdonarle {amount} y eliminarlo. Esto no se deshace: la deuda queda en cero y se anota como ajuste en su cuenta.', { amount: formatPrice(chk.debt) })}
                    </p>
                    <label className="text-sm font-semibold text-gray-800">
                      {t('Para confirmar, escribe su nombre:')} <span className="font-extrabold">{customer.name}</span>
                      <input value={typed} onChange={(e) => setTyped(e.target.value)} autoFocus data-testid="forgive-name"
                        className="mt-1.5 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-base outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/20" />
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => { setForgiving(false); setTyped('') }}
                        className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50">{t('Volver')}</button>
                      <button type="button" disabled={!nameOk || remove.isPending} onClick={() => doDelete(true)} data-testid="forgive-submit"
                        className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-40">
                        {remove.isPending ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
                        {t('Perdonar {amount} y eliminar', { amount: formatPrice(chk.debt) })}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
              <div className="flex flex-col gap-3 text-sm text-gray-700">
                {chk.state === 'HISTORY' ? (
                  <div className="flex gap-3 rounded-xl bg-emerald-50 px-4 py-3 text-emerald-900" data-testid="delete-customer-history">
                    <ShieldCheck size={20} className="mt-0.5 flex-shrink-0 text-emerald-600" />
                    <p>
                      <span className="font-bold">{t('Su historial se conserva:')}</span> {historyParts.join(', ')}.{' '}
                      {t('Seguirán en tus ventas y reportes con su nombre, como hoy.')}
                    </p>
                  </div>
                ) : (
                  <p>{t('No tiene ventas, cotizaciones ni movimientos.')}</p>
                )}
                <p>{t('Dejará de salir en la lista de clientes y al elegir cliente en una venta.')}</p>
              </div>
              <div className="flex flex-col gap-3 rounded-2xl border border-gray-100 bg-gray-50/70 p-4">
                <p className="flex items-start gap-2 text-xs text-gray-600"><Archive size={15} className="mt-0.5 flex-shrink-0 text-gray-400" />
                  {t('Va a «Clientes eliminados»: durante 30 días lo puedes restaurar con todo. Después se borran sus datos de contacto.')}</p>
                <button type="button" onClick={() => doDelete(false)} disabled={remove.isPending} data-testid="delete-customer-submit"
                  className="flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-50">
                  {remove.isPending ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}{t('Eliminar cliente')}
                </button>
                <button type="button" onClick={onClose} className="rounded-xl px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-100">{t('Cancelar')}</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}
