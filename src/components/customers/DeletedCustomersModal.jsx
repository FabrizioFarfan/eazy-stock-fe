import { createPortal } from 'react-dom'
import { Archive, RotateCcw, X, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { useDeletedCustomers, useRestoreCustomer } from '../../hooks/useCustomers'
import { formatPrice } from '../../utils/formatMoney'
import { formatPhoneDisplay } from '../../utils/phone'
import { getErrorMessage } from '../../utils/handleApiError'
import { useT, dateLocale } from '../../i18n'
import { daysLeft } from '../../utils/customerTrash'

/** «Clientes eliminados»: los de los últimos 30 días, con Restaurar. */
export default function DeletedCustomersModal({ scope = {}, onClose }) {
  const t = useT()
  const { data = [], isLoading } = useDeletedCustomers(scope)
  const restore = useRestoreCustomer()
  const fmt = (d) => new Intl.DateTimeFormat(dateLocale(), { day: 'numeric', month: 'short' }).format(new Date(d))

  const doRestore = (c) => restore.mutate({ id: c.id, params: scope }, {
    onSuccess: () => toast.success(t('«{name}» vuelve a tu lista de clientes', { name: c.name })),
    onError: (err) => toast.error(getErrorMessage(err)),
  })

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div role="dialog" aria-modal="true" data-testid="deleted-customers-modal"
        className="flex max-h-[88dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-gray-100 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gray-100 text-gray-600"><Archive size={20} /></div>
            <div>
              <p className="text-lg font-extrabold text-gray-900">{t('Clientes eliminados')}</p>
              <p className="text-xs text-gray-500">{t('Se pueden restaurar durante 30 días. Después se borran sus datos de contacto; sus ventas siguen en tu historial.')}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label={t('Cerrar')} className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700"><X size={18} /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="flex items-center gap-2 px-6 py-10 text-sm text-gray-500"><Loader2 size={16} className="animate-spin" />{t('Cargando…')}</div>
          ) : data.length === 0 ? (
            <p className="px-6 py-14 text-center text-sm font-semibold text-gray-500">{t('No hay clientes eliminados')}</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {data.map((c) => {
                const left = daysLeft(c.deletedAt)
                return (
                  <li key={c.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5 sm:px-6" data-testid="deleted-customer-row">
                    <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-gray-100 text-sm font-bold text-gray-500">
                      {c.name?.trim()?.[0]?.toUpperCase() ?? '?'}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-sm font-semibold text-gray-900">{c.name}</span>
                      <span className="block text-xs text-gray-400">
                        {[formatPhoneDisplay(c.phone) || c.documentId, t('eliminado el {d}', { d: fmt(c.deletedAt) }),
                          Number(c.currentDebt) > 0 && t('deuda {amount}', { amount: formatPrice(c.currentDebt) })].filter(Boolean).join(' · ')}
                      </span>
                    </span>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${left <= 3 ? 'bg-red-50 text-red-700' : 'bg-gray-100 text-gray-600'}`}>
                      {left === 1 ? t('queda 1 día') : t('quedan {n} días', { n: left })}
                    </span>
                    <button type="button" onClick={() => doRestore(c)} disabled={restore.isPending} data-testid="restore-customer"
                      className="flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-bold text-blue-700 hover:bg-blue-100 disabled:opacity-50">
                      <RotateCcw size={14} />{t('Restaurar')}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}
