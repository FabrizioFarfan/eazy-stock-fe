import { Loader2, X, ShieldCheck, CreditCard } from 'lucide-react'
import { useT } from '../../i18n'
import { periodInfo, money2 } from '../../utils/billingPeriods'
import { longDay } from './subscriptionUtils'

/**
 * EL RESUMEN ANTES DE IR A STRIPE (nota 274): una sola pantalla con el plan, cómo paga, cuánto hoy y cuándo es el
 * siguiente cobro. Recién al confirmar se va a Stripe (o se aplica el cambio, si ya paga con tarjeta).
 *
 * `kind`: 'pay' (cobra hoy) | 'setup' (en prueba: guarda la tarjeta) | 'change' (ya paga: cambia plan o período).
 * `preview` (solo 'change') = GET /billing/change-preview; `previewLoading` mientras llega.
 */
export default function PaySummaryModal({ kind, planName, option, currency, preview, previewLoading = false, busy = false, error = '', onConfirm, onClose }) {
  const t = useT()
  const info = periodInfo(option.interval)
  const total = money2(option.total, currency)
  const first = longDay(option.chargeAt)
  const renews = longDay(kind === 'change' && preview?.renewsAt ? preview.renewsAt : option.renewsAt)
  const cheaper = Number(option.total) < Number(option.listTotal)
  const dueKnown = kind === 'change' && preview?.dueToday != null
  const todayAmount = kind === 'pay' ? total
    : kind === 'setup' ? money2(0, currency)
    : !preview?.chargesNow ? money2(0, currency)
    : dueKnown ? money2(preview.dueToday, currency) : null
  const confirm = kind === 'change' ? t('Confirmar el cambio') : kind === 'setup' ? t('Continuar a guardar la tarjeta') : t('Ir a pagar {total}', { total })

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" onClick={() => !busy && onClose()}>
      <div className="flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-xl sm:max-w-xl sm:rounded-2xl" onClick={(e) => e.stopPropagation()} data-testid="pay-summary">
        <div className="flex items-start justify-between gap-3 border-b border-gray-100 px-5 py-4">
          <div>
            <h3 className="text-base font-bold text-gray-900">{kind === 'change' ? t('Revisa el cambio') : t('Revisa antes de pagar')}</h3>
            <p className="text-xs text-gray-500">{t('Esto es lo que vas a contratar. Nada se cobra hasta que confirmes.')}</p>
          </div>
          <button type="button" onClick={onClose} disabled={busy} title={t('Cerrar')} className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100"><X size={18} /></button>
        </div>

        <div className="overflow-y-auto px-5 py-4">
          <dl className="divide-y divide-gray-100 rounded-2xl border border-gray-100 bg-gray-50/60 text-sm">
            <Row label={t('Plan')} value={planName} />
            <Row label={t('Cómo pagas')} value={t(info.name)} />
            <Row label={t('Cada cobro')} testid="summary-each"
              value={<>{cheaper && <span className="mr-2 text-xs font-normal text-gray-400 line-through">{money2(option.listTotal, currency)}</span>}{total}</>}
              hint={cheaper ? (option.special ? t('Tu precio especial') : t('Con tu descuento')) : option.months > 1 ? t('equivale a {amount} al mes', { amount: money2(option.perMonth, currency) }) : null} />
            <Row label={kind === 'setup' ? t('Hoy pagas') : t('Pagas hoy')} strong testid="summary-today"
              value={previewLoading ? <Loader2 size={15} className="animate-spin text-gray-400" /> : todayAmount ?? t('La diferencia')}
              hint={kind === 'setup' ? (first ? t('Solo se guarda tu tarjeta. El primer cobro de {total} es el {date}.', { total, date: first }) : null)
                : kind === 'change' && preview && !preview.chargesNow ? (first ? t('El primer cobro, el {date}, ya será con esta forma de pago.', { date: longDay(preview.chargeAt) ?? first }) : null)
                : kind === 'change' && dueKnown && Number(preview.creditUnused) > 0 ? t('Ya descontamos {amount} de lo que pagaste y aún no usaste.', { amount: money2(preview.creditUnused, currency) })
                : kind === 'change' && !previewLoading && !dueKnown ? t('Stripe cobra solo la diferencia: lo que ya pagaste y no usaste se descuenta.')
                : null} />
            {renews && <Row label={t('Siguiente cobro')} value={renews} testid="summary-next" />}
          </dl>

          <p className="mt-4 flex items-start gap-2 text-xs text-gray-600">
            <ShieldCheck size={15} className="mt-px flex-shrink-0 text-emerald-600" />
            <span>
              {kind === 'change'
                ? t('Lo que ya pagaste no se pierde: se descuenta del nuevo cobro. Puedes volver a cambiar o cancelar cuando quieras.')
                : t('Puedes cambiar de plan, de forma de pago o cancelar cuando quieras, desde esta misma pantalla. El pago lo procesa Stripe: nosotros no vemos tu tarjeta.')}
            </span>
          </p>
          {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600" data-testid="summary-error">{error}</p>}
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-gray-100 px-5 py-4 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} disabled={busy}
            className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-60">{t('Volver')}</button>
          <button type="button" onClick={onConfirm} disabled={busy || previewLoading} data-testid="summary-confirm"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-sm shadow-emerald-600/30 hover:bg-emerald-700 disabled:opacity-60">
            {busy ? <Loader2 size={15} className="animate-spin" /> : <CreditCard size={15} />} {confirm}
          </button>
        </div>
      </div>
    </div>
  )
}

function Row({ label, value, hint, strong = false, testid }) {
  return (
    <div className="flex items-start justify-between gap-4 px-4 py-3" data-testid={testid}>
      <dt className="flex-shrink-0 text-gray-500">{label}</dt>
      <dd className="min-w-0 text-right">
        <span className={`inline-flex items-center justify-end font-bold text-gray-900 ${strong ? 'text-lg' : ''}`}>{value}</span>
        {hint && <span className="mt-0.5 block text-xs font-normal text-gray-500">{hint}</span>}
      </dd>
    </div>
  )
}
