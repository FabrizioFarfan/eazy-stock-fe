import { Check, PiggyBank, CalendarClock, Sparkles } from 'lucide-react'
import { useT } from '../../i18n'
import { longDay } from './subscriptionUtils'
import { periodInfo, money2, bestSaving } from '../../utils/billingPeriods'

/**
 * LAS CUATRO FORMAS DE PAGAR, todas a la vista (nota 274, William, 9-dic-2026): una tarjeta grande por período,
 * con lo que se paga de una vez, lo que sale por mes, el ahorro en dinero y cuándo vuelve a cobrarse.
 *
 * `options` = las de GET /billing/options (lo que paga ESTA cuenta) o las de lista (`listOptions`, en /planes).
 * `mode`: 'pay' (se cobra hoy) | 'setup' (en prueba: se guarda la tarjeta, se cobra al terminar) | 'info' (/planes).
 * `current` = el período con el que paga hoy (se marca «Así pagas hoy»). Sin `onSelect` las tarjetas no se tocan.
 */
export default function PeriodCards({ options = [], currency = 'PEN', selected = null, onSelect, current = null, mode = 'pay', dark = false }) {
  const t = useT()
  const best = bestSaving({ options })
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4" role={onSelect ? 'radiogroup' : undefined} data-testid="period-cards">
      {options.map((o) => {
        const info = periodInfo(o.interval)
        const isSel = selected === o.interval
        const isCur = current === o.interval
        const isBest = best?.interval === o.interval
        const cheaper = Number(o.total) < Number(o.listTotal)
        const renews = longDay(o.renewsAt)
        const first = longDay(o.chargeAt)
        const Tag = onSelect ? 'button' : 'div'
        const shell = dark
          ? `border text-white ${isBest ? 'border-emerald-400/60 bg-white/[0.08]' : 'border-white/10 bg-white/[0.05]'}`
          : `border-2 bg-white text-gray-900 ${isSel ? 'border-emerald-600 shadow-lg shadow-emerald-600/15' : 'border-gray-200 hover:border-emerald-300'}`
        const muted = dark ? 'text-slate-400' : 'text-gray-500'
        return (
          <Tag key={o.interval} {...(onSelect ? { type: 'button', role: 'radio', 'aria-checked': isSel, onClick: () => onSelect(o.interval) } : {})}
            data-testid={`period-card-${o.interval}`} data-selected={isSel || undefined}
            className={`relative flex h-full flex-col rounded-2xl p-4 text-left transition-all ${shell} ${onSelect ? 'cursor-pointer active:scale-[0.99]' : ''}`}>
            <div className="flex min-h-[1.5rem] flex-wrap items-center gap-1.5">
              {isBest && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                  <Sparkles size={10} /> {t('La que más ahorra')}
                </span>
              )}
              {isCur && (
                <span className="inline-flex rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-blue-700">{t('Así pagas hoy')}</span>
              )}
            </div>

            <div className="mt-1 flex items-start justify-between gap-2">
              <p className="text-base font-extrabold leading-tight">{t(info.name)}</p>
              {onSelect && (
                <span className={`flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full border-2 ${isSel ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-gray-300 bg-white text-transparent'}`} aria-hidden="true">
                  <Check size={14} strokeWidth={3} />
                </span>
              )}
            </div>

            <div className="mt-3">
              {cheaper && (
                <p className={`text-xs ${muted}`}>
                  <span className="line-through" data-testid="period-list-price">{money2(o.listTotal, currency)}</span>{' '}
                  <span className="font-bold text-emerald-600">{o.special ? t('Tu precio especial') : t('Con tu descuento')}</span>
                </p>
              )}
              <p className="font-mono text-2xl font-extrabold leading-tight tracking-tight" data-testid="period-total">
                {money2(o.total, currency)}
                {mode === 'pay' && <span className={`ml-1.5 font-sans text-sm font-semibold ${muted}`}>{t('hoy')}</span>}
              </p>
              {mode === 'setup' && first && (
                <p className={`text-xs font-semibold ${muted}`}>{t('se cobra el {date}', { date: first })}</p>
              )}
              <p className={`mt-1 text-xs ${muted}`}>
                {o.months === 1 ? t('se cobra cada mes') : t('equivale a {amount} al mes', { amount: money2(o.perMonth, currency) })}
              </p>
            </div>

            <div className="mt-3 flex-1 space-y-1.5 text-xs">
              {o.savingsYear != null ? (
                <p className="flex items-start gap-1.5 font-bold text-emerald-600" data-testid="period-savings">
                  <PiggyBank size={14} className="mt-px flex-shrink-0" /> {t('Ahorras {amount} al año', { amount: money2(o.savingsYear, currency) })}
                </p>
              ) : o.months === 1 ? (
                <p className={`flex items-start gap-1.5 ${muted}`}><PiggyBank size={14} className="mt-px flex-shrink-0" /> {t('Sin ahorro: es el precio de siempre')}</p>
              ) : null}
              {renews && (
                <p className={`flex items-start gap-1.5 ${muted}`} data-testid="period-renews">
                  <CalendarClock size={14} className="mt-px flex-shrink-0" /> {t('vuelve a cobrarse el {date}', { date: renews })}
                </p>
              )}
            </div>
          </Tag>
        )
      })}
    </div>
  )
}
