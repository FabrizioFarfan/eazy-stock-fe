// CORREGIR UNA VENTA YA HECHA (William, 2-dic-2026). Piezas que comparten el detalle de la venta y la pantalla
// «Corregir venta»: qué pasa con el dinero, el modal del descuento, la confirmación con el resumen y el historial.
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { X, Tag, Loader2, AlertTriangle, History, ArrowRight, Wallet, PencilLine, Plus, Minus, Check } from 'lucide-react'
import { toast } from 'sonner'
import { useDifferenceMethod } from '../../hooks/useDifferenceMethod'
import { useCorrectSaleDiscount, useSaleCorrections } from '../../hooks/useSales'
import { paymentMethodIcon, methodKey } from '../../utils/paymentMethods'
import { discountAmountOf, totalWithDiscount, discountChanged, settlementOf, settlementPayload } from '../../utils/saleCorrection'
import { formatAmount, formatPrice, currencySymbol, round2 } from '../../utils/formatMoney'
import { formatQty } from '../../utils/quantity'
import { useT, dateLocale } from '../../i18n'

const when = (str) => (str ? new Intl.DateTimeFormat(dateLocale(), {
  day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
}).format(new Date(str)) : '—')

/** Antes → Ahora, y cómo se arregla la diferencia: devolver, cobrar (con qué medio) o ajustar la deuda del fiado. */
export function MoneyChange({ sale, check, totalBefore, totalAfter, method }) {
  const t = useT()
  const diff = round2(totalAfter - totalBefore)
  const kind = settlementOf(sale, diff)
  const debt = Number(check?.customerDebt ?? sale?.customerDebtAfter ?? 0)
  const inHand = kind === 'DEBT' && diff < 0 ? round2(Math.max(0, -diff - debt)) : 0
  return (
    <div className="space-y-3" data-testid="money-change">
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 rounded-xl bg-gray-50 px-4 py-3">
        <span className="text-sm text-gray-500">{t('Antes')} <span className="font-semibold text-gray-500 line-through">{formatAmount(totalBefore)}</span></span>
        <ArrowRight size={16} className="text-gray-400" />
        <span className="text-sm text-gray-700">{t('Ahora')} <span className="text-lg font-extrabold text-gray-900" data-testid="total-after">{formatAmount(totalAfter)}</span></span>
        <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${diff === 0 ? 'bg-gray-200 text-gray-600' : diff > 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`} data-testid="total-diff">
          {diff === 0 ? t('Sin diferencia') : t('Diferencia: {amount}', { amount: `${diff > 0 ? '+' : '−'}${formatAmount(Math.abs(diff))}` })}
        </span>
      </div>

      {kind === 'DEBT' && (
        <p className="flex items-start gap-2 rounded-xl bg-amber-50 px-3.5 py-2.5 text-sm text-amber-800 ring-1 ring-amber-200" data-testid="settle-debt">
          <Wallet size={15} className="mt-0.5 flex-shrink-0 text-amber-600" />
          <span>
            {diff > 0
              ? t('Fue al fiado: la deuda de {name} sube {amount}.', { name: sale.customerName ?? t('el cliente'), amount: formatAmount(diff) })
              : t('Fue al fiado: la deuda de {name} baja {amount}.', { name: sale.customerName ?? t('el cliente'), amount: formatAmount(-diff - inHand) })}
            {inHand > 0 && ` ${t('Ya había pagado: los otros {amount} se los devuelves en mano.', { amount: formatAmount(inHand) })}`}
          </span>
        </p>
      )}

      {(kind === 'COLLECT' || kind === 'REFUND') && (
        <div className={`rounded-xl px-3.5 py-3 ring-1 ${kind === 'COLLECT' ? 'bg-emerald-50 ring-emerald-200' : 'bg-red-50 ring-red-200'}`} data-testid="settle-cash">
          <p className={`text-sm font-semibold ${kind === 'COLLECT' ? 'text-emerald-800' : 'text-red-800'}`}>
            {kind === 'COLLECT'
              ? t('Cóbrale al cliente {amount} más. ¿Con qué te paga?', { amount: formatAmount(diff) })
              : t('Devuélvele al cliente {amount}. ¿Por dónde se lo devuelves?', { amount: formatAmount(-diff) })}
          </p>
          {method.methods.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {method.methods.map((m) => {
                const { Icon } = paymentMethodIcon(m)
                const on = method.chosen && methodKey(method.chosen) === methodKey(m)
                return (
                  <button key={methodKey(m)} type="button" aria-pressed={!!on} onClick={() => method.setPayKey(methodKey(m))} data-testid="settle-method"
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                      on ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'}`}>
                    <Icon size={14} /> {t(m.name)}
                  </button>
                )
              })}
            </div>
          )}
        </div>
      )}

      {check?.closedDay && (
        <p className="flex items-start gap-2 rounded-xl bg-orange-50 px-3.5 py-2.5 text-sm text-orange-800 ring-1 ring-orange-200" data-testid="closed-day-warning">
          <AlertTriangle size={15} className="mt-0.5 flex-shrink-0 text-orange-500" />
          {t('Esta venta es de un día con caja cerrada; el cambio se verá en el cierre de ese día.')}
        </p>
      )}
    </div>
  )
}

function Shell({ title, subtitle, icon: Icon, onClose, children, footer, wide = false, testid }) {
  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 sm:items-center sm:p-4" data-testid={testid}
      onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`flex max-h-[100dvh] w-full flex-col rounded-t-2xl bg-white shadow-2xl sm:max-h-[92dvh] sm:rounded-2xl ${wide ? 'sm:max-w-3xl' : 'sm:max-w-xl'}`} role="dialog" aria-modal="true">
        <div className="flex items-start justify-between gap-3 border-b border-gray-200 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-orange-50"><Icon size={18} className="text-orange-600" /></div>
            <div>
              <h3 className="font-bold leading-tight text-gray-900">{title}</h3>
              {subtitle && <p className="mt-0.5 text-xs text-gray-400">{subtitle}</p>}
            </div>
          </div>
          <button type="button" onClick={onClose} className="rounded-xl p-2 text-gray-400 hover:bg-gray-100"><X size={18} /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6">{children}</div>
        <div className="flex flex-col-reverse gap-2 rounded-b-2xl border-t border-gray-200 bg-gray-50 px-4 py-3 sm:flex-row sm:justify-end sm:px-6">{footer}</div>
      </div>
    </div>,
    document.body,
  )
}

// ── Editar descuento ──────────────────────────────────────────────────────────

export function EditDiscountModal({ sale, check, onClose }) {
  const t = useT()
  const subtotal = Number(sale.subtotalBeforeDiscount ?? sale.total)
  const [type, setType] = useState(sale.discountType ?? 'FIXED_AMOUNT')
  const [value, setValue] = useState(sale.discountValue != null ? String(Number(sale.discountValue)) : '')
  const method = useDifferenceMethod(sale)
  const save = useCorrectSaleDiscount()

  const v = Number(String(value).replace(',', '.'))
  const invalid = value !== '' && (!Number.isFinite(v) || v < 0 || (type === 'PERCENTAGE' ? v > 100 : v > subtotal))
  const amount = invalid ? 0 : discountAmountOf(type, value, subtotal)
  const totalAfter = invalid ? Number(sale.total) : totalWithDiscount(subtotal, type, value)
  const changed = !invalid && discountChanged(sale, type, value)
  const diff = round2(totalAfter - Number(sale.total))

  const submit = () => save.mutate({
    saleId: sale.id,
    data: {
      ...(amount > 0 && { discountType: type, discountValue: v }),
      expectedTotal: totalAfter,
      currentTotal: Number(sale.total),
      ...settlementPayload(sale, diff, method),
    },
  }, {
    onSuccess: () => { toast.success(t('Descuento corregido: la venta ahora es de {total}', { total: formatAmount(totalAfter) })); onClose() },
    onError: (err) => toast.error(err?.response?.data?.message ?? t('No pudimos corregir el descuento')),
  })

  return (
    <Shell title={t('Editar descuento')} subtitle={t('Cambia el tipo o el valor. El stock no se toca.')} icon={Tag} onClose={onClose} testid="edit-discount-modal"
      footer={<>
        <button type="button" onClick={onClose} disabled={save.isPending}
          className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50">{t('Cancelar')}</button>
        <button type="button" onClick={submit} disabled={!changed || save.isPending} data-testid="save-discount"
          className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50">
          {save.isPending ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}{t('Guardar')}
        </button>
      </>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-gray-400">{t('Tipo de descuento')}</p>
          <div className="grid grid-cols-2 gap-2">
            {[['FIXED_AMOUNT', t('Monto fijo')], ['PERCENTAGE', `% ${t('Porcentaje')}`]].map(([k, label]) => (
              <button key={k} type="button" onClick={() => setType(k)} aria-pressed={type === k} data-testid={`discount-type-${k}`}
                className={`rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors ${type === k ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'}`}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-gray-400">{t('Valor')}</p>
          <div className="relative">
            <input type="number" inputMode="decimal" step="0.01" min="0" value={value} onChange={(e) => setValue(e.target.value)} autoFocus
              placeholder="0" data-testid="discount-value"
              className={`w-full rounded-xl border bg-white px-3 py-2.5 pr-10 text-sm text-gray-900 outline-none focus:ring-2 ${invalid ? 'border-red-400 focus:ring-red-500/20' : 'border-gray-200 focus:border-blue-600 focus:ring-blue-600/20'}`} />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-gray-400">{type === 'PERCENTAGE' ? '%' : currencySymbol()}</span>
          </div>
          {invalid && (
            <p className="mt-1 text-xs font-semibold text-red-600">
              {type === 'PERCENTAGE' ? t('El porcentaje va de 0 a 100') : t('El descuento no puede pasar del subtotal ({subtotal})', { subtotal: formatAmount(subtotal) })}
            </p>
          )}
          <p className="mt-1 text-xs text-gray-400">{t('Deja 0 para quitar el descuento.')}</p>
        </div>
      </div>

      <div className="mt-4 space-y-1 rounded-xl border border-gray-100 px-4 py-3 text-sm">
        <div className="flex justify-between text-gray-500"><span>{t('Subtotal')}</span><span>{formatAmount(subtotal)}</span></div>
        <div className="flex justify-between text-orange-600">
          <span>{t('Descuento')}{amount > 0 && type === 'PERCENTAGE' ? ` (${v}%)` : ''}</span>
          <span data-testid="discount-preview">−{formatAmount(amount)}</span>
        </div>
      </div>
      <div className="mt-3">
        <MoneyChange sale={sale} check={check} totalBefore={Number(sale.total)} totalAfter={totalAfter} method={method} />
      </div>
    </Shell>
  )
}

// ── Confirmar la corrección de líneas ─────────────────────────────────────────

const lineText = (t, l) => `${formatQty(l.quantity)} ${l.unitName || ''} × ${formatPrice(l.unitPrice)}${l.lotLabel ? ` · ${l.lotLabel}` : ''}`.replace(/\s+/g, ' ')

export function ChangeList({ changes }) {
  const t = useT()
  const META = {
    removed: { Icon: Minus, cls: 'bg-red-100 text-red-700', label: t('Se quita') },
    added: { Icon: Plus, cls: 'bg-emerald-100 text-emerald-700', label: t('Se añade') },
    changed: { Icon: PencilLine, cls: 'bg-blue-100 text-blue-700', label: t('Cambia') },
  }
  return (
    <ul className="space-y-1.5" data-testid="correction-changes">
      {changes.map((c, i) => {
        const { Icon, cls, label } = META[c.kind]
        return (
          <li key={i} className="flex items-start gap-2.5 rounded-xl border border-gray-100 px-3 py-2 text-sm">
            <span className={`mt-0.5 inline-flex flex-shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-bold ${cls}`}><Icon size={11} />{label}</span>
            <span className="min-w-0">
              <span className="block font-semibold text-gray-900">{c.name}</span>
              <span className="block text-xs text-gray-500">
                {c.before && <span className={c.after ? 'line-through' : ''}>{lineText(t, c.before)}</span>}
                {c.before && c.after && ' → '}
                {c.after && <span className="font-semibold text-gray-700">{lineText(t, c.after)}</span>}
              </span>
            </span>
          </li>
        )
      })}
    </ul>
  )
}

export function CorrectionConfirmModal({ sale, check, changes, discountNote, totalAfter, method, notes, setNotes, pending, error, onConfirm, onClose }) {
  const t = useT()
  return (
    <Shell wide title={t('¿Guardar la corrección?')} icon={PencilLine} onClose={onClose} testid="correction-confirm"
      subtitle={t('La venta conserva su número y su fecha. El stock y el dinero se ajustan solos.')}
      footer={<>
        <button type="button" onClick={onClose} disabled={pending}
          className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50">{t('Seguir corrigiendo')}</button>
        <button type="button" onClick={onConfirm} disabled={pending} data-testid="confirm-correction"
          className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60">
          {pending ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}{t('Sí, guardar la corrección')}
        </button>
      </>}>
      <div className="grid gap-5 lg:grid-cols-2">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">{t('Qué cambia')}</p>
          {changes.length > 0 ? <ChangeList changes={changes} /> : <p className="text-sm text-gray-500">{t('Las líneas quedan igual.')}</p>}
          {discountNote && <p className="mt-2 rounded-xl border border-orange-100 bg-orange-50 px-3 py-2 text-sm text-orange-700"><Tag size={12} className="-mt-0.5 mr-1 inline" />{discountNote}</p>}
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">{t('El dinero')}</p>
          <MoneyChange sale={sale} check={check} totalBefore={Number(sale.total)} totalAfter={totalAfter} method={method} />
          <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={300} placeholder={t('Motivo de la corrección (opcional)')}
            className="mt-3 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20" />
        </div>
      </div>
      {error && <p className="mt-3 rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700 ring-1 ring-red-100" data-testid="correction-error">{error}</p>}
    </Shell>
  )
}

// ── Historial de cambios en el detalle ────────────────────────────────────────

/** before/after del historial → la misma lista de cambios, comparando línea a línea por producto, lote y unidad. */
function historyChanges(before, after) {
  const key = (i) => `${i.productId}|${i.lotLabel ?? ''}|${i.unit ?? ''}`
  const shape = (i) => ({ quantity: Number(i.quantity), unitName: i.unit, unitPrice: Number(i.unitPrice), lotLabel: i.lotLabel })
  const b = new Map((before?.items ?? []).map((i) => [key(i), i]))
  const a = new Map((after?.items ?? []).map((i) => [key(i), i]))
  const out = []
  for (const [k, i] of b) {
    const n = a.get(k)
    if (!n) out.push({ kind: 'removed', name: i.name, before: shape(i) })
    else if (Number(n.quantity) !== Number(i.quantity) || Number(n.unitPrice) !== Number(i.unitPrice)) out.push({ kind: 'changed', name: i.name, before: shape(i), after: shape(n) })
  }
  for (const [k, i] of a) if (!b.has(k)) out.push({ kind: 'added', name: i.name, after: shape(i) })
  return out
}

function discountText(t, s) {
  if (!s?.discountType || !(Number(s.discountAmount) > 0)) return t('sin descuento')
  return s.discountType === 'PERCENTAGE'
    ? t('{value} % (−{amount})', { value: Number(s.discountValue), amount: formatAmount(s.discountAmount) })
    : t('monto fijo −{amount}', { amount: formatAmount(s.discountAmount) })
}

export function CorrectionHistory({ saleId }) {
  const t = useT()
  const { data: list = [] } = useSaleCorrections(saleId)
  if (list.length === 0) return null
  return (
    <div className="mt-5 rounded-xl border border-orange-100 bg-orange-50/50 px-4 py-3" data-testid="correction-history">
      <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-orange-600">
        <History size={11} /> {t('Historial de cambios')}
      </p>
      <ul className="space-y-3">
        {list.map((c) => {
          const changes = historyChanges(c.before, c.after)
          const discountMoved = discountText(t, c.before) !== discountText(t, c.after)
          const diff = Number(c.difference)
          return (
            <li key={c.id} className="text-sm">
              <p className="flex flex-wrap items-baseline justify-between gap-x-3 text-gray-700">
                <span><span className="font-semibold">{c.userName ?? '—'}</span> · {when(c.createdAt)}</span>
                <span className="font-semibold">
                  <span className="text-gray-400 line-through">{formatAmount(c.totalBefore)}</span> → {formatAmount(c.totalAfter)}
                </span>
              </p>
              {discountMoved && <p className="mt-1 text-xs text-orange-700">{t('Descuento')}: <span className="line-through">{discountText(t, c.before)}</span> → <span className="font-semibold">{discountText(t, c.after)}</span></p>}
              {changes.length > 0 && <div className="mt-1.5"><ChangeList changes={changes} /></div>}
              {diff !== 0 && (
                <p className="mt-1 text-xs text-gray-500">
                  {c.settlement === 'DEBT'
                    ? (Number(c.debtDelta) >= 0
                      ? t('La deuda del cliente subió {amount}.', { amount: formatAmount(c.debtDelta) })
                      : t('La deuda del cliente bajó {amount}.', { amount: formatAmount(-Number(c.debtDelta)) }))
                    : diff > 0
                      ? t('Se cobró la diferencia de {amount} ({method}).', { amount: formatAmount(diff), method: c.paymentMethod ?? t('sin medio') })
                      : t('Se devolvió la diferencia de {amount} ({method}).', { amount: formatAmount(-diff), method: c.paymentMethod ?? t('sin medio') })}
                  {Number(c.refundInHand) > 0 && ` ${t('Se devolvieron {amount} en mano.', { amount: formatAmount(c.refundInHand) })}`}
                </p>
              )}
              {c.closedDay && <p className="mt-0.5 text-xs text-orange-700">{t('Era de un día con caja cerrada.')}</p>}
              {c.notes && <p className="mt-0.5 text-xs italic text-gray-500">«{c.notes}»</p>}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
