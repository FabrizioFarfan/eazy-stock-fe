import { CreditCard } from 'lucide-react'
import { Chip } from './BossKit'
import { payState, money2 } from '../../utils/billingPeriods'
import { formatDay } from '../subscription/subscriptionUtils'
import { useT } from '../../i18n'

// Cómo paga la cuenta (Frank, 24-dic-2026): se ve de un vistazo en cada fila y se puede filtrar.
const PAY_LABEL = { card: 'Con tarjeta', saved: 'Tarjeta guardada', manual: 'Paga a mano', none: 'Sin tarjeta' }
const PAY_TONE = { card: 'emerald', saved: 'emerald', manual: 'blue', none: 'amber' }

export default function PayLine({ row, className = 'mt-1.5' }) {
  const t = useT()
  const pay = payState(row)
  const special = row.specialPrices && row.interval ? row.specialPrices[row.interval] : null
  const detail = pay.kind === 'card' ? (pay.date ? t('próximo cobro el {date}', { date: formatDay(pay.date) }) : t('cobro automático'))
    : pay.kind === 'saved' ? (pay.date ? t('primer cobro el {date}', { date: formatDay(pay.date) }) : t('aún sin cobros'))
    : pay.kind === 'manual' ? t('pagado hasta el {date}', { date: formatDay(pay.date) })
    : t('no ha puesto forma de pago')
  return (
    <p className={`${className} flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-600`} data-testid="pay-line">
      <Chip icon={CreditCard} tone={PAY_TONE[pay.kind]}>{t(PAY_LABEL[pay.kind])}</Chip>
      <span className="font-semibold text-gray-800">{pay.period ? t(pay.period) : t('Sin período elegido')}</span>
      <span className="text-gray-300">·</span>
      <span>{detail}</span>
      {special != null && <><span className="text-gray-300">·</span><span className="font-semibold text-emerald-700">{t('precio especial')} {money2(special, row.currency ?? 'PEN')}</span></>}
      {special == null && row.specialPrices?.MONTHLY != null && <><span className="text-gray-300">·</span><span className="font-semibold text-emerald-700">{t('precio especial')} {money2(row.specialPrices.MONTHLY, row.currency ?? 'PEN')}/{t('mes')}</span></>}
    </p>
  )
}
