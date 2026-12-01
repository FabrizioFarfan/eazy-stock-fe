import { HandCoins, Loader2 } from 'lucide-react'
import { useSaleMarkSummary } from '../../hooks/useSales'
import { formatAmount } from '../../utils/formatMoney'
import { formatQty } from '../../utils/quantity'
import { useT, dateLocale } from '../../i18n'

/**
 * COMISIÓN SOCIO (William, 30-nov-2026): «filtrar las ventas marcadas para saber cuánto le pago a mi socio».
 * Lo cobrado de verdad por las líneas marcadas en el período: con su parte del descuento al total y sin lo
 * devuelto. Solo cuentan las fechas y el vendedor; los demás filtros de la página no cambian esta cuenta.
 */
function periodLabel(from, to, t) {
  const fmt = (d) => new Intl.DateTimeFormat(dateLocale(), { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${d}T12:00:00`))
  if (from && to) return from === to ? fmt(from) : `${fmt(from)} – ${fmt(to)}`
  if (from) return t('desde el {d}', { d: fmt(from) })
  if (to) return t('hasta el {d}', { d: fmt(to) })
  return t('todas las fechas')
}

export default function MarkSummaryCard({ parameter, from, to, employeeId, businessId, otherFilters }) {
  const t = useT()
  const params = {
    ...(from && { from }),
    ...(to && { to }),
    ...(employeeId && { employeeId }),
    ...(businessId && { businessId }),
  }
  const { data, isLoading, isFetching, isError } = useSaleMarkSummary(parameter.id, params)
  const rows = data?.products ?? []
  const lessParts = [
    Number(data?.discountAmount) > 0 && `${t('descuentos')} −${formatAmount(data.discountAmount)}`,
    Number(data?.returnedAmount) > 0 && `${t('devuelto')} −${formatAmount(data.returnedAmount)}`,
  ].filter(Boolean)

  return (
    <div className="grid grid-cols-1 gap-4 rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] sm:p-5" data-testid="mark-summary">
      <div className="flex flex-col gap-3 rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-700 p-4 text-white">
        <div className="flex items-center gap-2">
          <HandCoins size={18} className="text-emerald-100" />
          <p className="text-sm font-bold">{parameter.name}</p>
          {isFetching && !isLoading && <Loader2 size={14} className="animate-spin text-emerald-100" />}
        </div>
        <p className="text-xs text-emerald-100">{periodLabel(from, to, t)}</p>
        {isLoading ? (
          <div className="h-10 w-40 animate-pulse rounded-lg bg-white/20" />
        ) : isError ? (
          <p className="text-sm font-semibold">{t('No pudimos calcularlo. Prueba otra vez.')}</p>
        ) : (
          <>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-100">{t('Vendido con «Sí» (cobrado)')}</p>
              <p className="text-3xl font-extrabold tabular-nums" data-testid="mark-summary-net">{formatAmount(data?.netAmount ?? 0)}</p>
              {lessParts.length > 0 && (
                <p className="mt-0.5 text-xs text-emerald-100">{formatAmount(data.grossAmount)} · {lessParts.join(' · ')}</p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2 text-center">
              <div className="rounded-lg bg-white/15 px-2 py-1.5">
                <p className="text-lg font-bold tabular-nums">{data?.salesCount ?? 0}</p>
                <p className="text-[11px] text-emerald-100">{t('ventas')}</p>
              </div>
              <div className="rounded-lg bg-white/15 px-2 py-1.5">
                <p className="text-lg font-bold tabular-nums">{data?.linesCount ?? 0}</p>
                <p className="text-[11px] text-emerald-100">{t('líneas marcadas')}</p>
              </div>
            </div>
          </>
        )}
        <p className="text-[11px] leading-snug text-emerald-100">
          {t('Con su parte del descuento al total y sin lo devuelto. Cambia las fechas para ver otro mes.')}
          {otherFilters && ` ${t('Los filtros de producto, proveedor, cliente, pago y total no cambian esta cuenta.')}`}
        </p>
      </div>

      <div className="min-w-0">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">{t('Por producto')}</p>
        {isLoading ? (
          <div className="space-y-2">{[1, 2, 3].map((i) => <div key={i} className="h-8 animate-pulse rounded-lg bg-gray-100" />)}</div>
        ) : rows.length === 0 ? (
          <p className="rounded-xl border-2 border-dashed border-gray-100 px-3 py-6 text-center text-sm text-gray-400">
            {t('Ninguna venta marcada con «{name}» en estas fechas.', { name: parameter.name })}
          </p>
        ) : (
          <div className="max-h-72 overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-white">
                <tr className="text-left text-xs text-gray-400">
                  <th className="pb-1.5 font-semibold">{t('Producto')}</th>
                  <th className="pb-1.5 text-right font-semibold">{t('Cantidad')}</th>
                  <th className="pb-1.5 text-right font-semibold">{t('Cobrado')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rows.map((r) => (
                  <tr key={r.productId}>
                    <td className="py-1.5 pr-2">
                      <p className="truncate font-medium text-gray-900">{r.productName}</p>
                      {r.productSku && <p className="font-mono text-[11px] text-gray-400">{r.productSku}</p>}
                    </td>
                    <td className="py-1.5 text-right tabular-nums text-gray-600">{formatQty(r.quantity)} <span className="text-xs text-gray-400">{r.productUnit}</span></td>
                    <td className="py-1.5 text-right font-semibold tabular-nums text-gray-900">{formatAmount(r.netAmount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
