import { useMemo, useState } from 'react'
import { X, Tag, Undo2, Loader2, ShoppingCart, User, UserRound, Wallet, CheckCircle2, UserPlus, TrendingDown, FileText, PencilLine, FileCheck } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { useSaleDetail } from '../../hooks/useReports'
import { useSaleReturns, useCreateSaleReturn, useAssignSaleCustomer, useSetSaleItemMark, useSaleCorrectionCheck, useSetSaleInvoice } from '../../hooks/useSales'
import { EditDiscountModal, CorrectionHistory } from '../sales/SaleCorrection'
import { useParameters } from '../../hooks/useParameters'
import { adminBizParam } from '../../utils/adminBiz'
import { activeSaleMarkParams } from '../../utils/saleMarks'
import { useCustomer } from '../../hooks/useCustomers'
import { useMyBusiness } from '../../hooks/useMyBusinesses'
import CustomerSelectModal from '../customers/CustomerSelectModal'
import QuoteActions from '../quotes/QuoteActions'
import { useAuth } from '../../context/AuthContext'
import { formatAmount, formatPrice } from '../../utils/formatMoney'
import { orderNoteNumberLabel } from '../../utils/quotePdf'
import { soldAs, soldInSaleUnit } from '../../utils/saleUnits'
import { formatQty } from '../../utils/quantity'
import { useT, dateLocale } from '../../i18n'
import { getErrorMessage } from '../../utils/handleApiError'
import { displayTaxIdType } from '../../utils/taxIdText'

// Per-line prices may carry up to 6 decimals (extended price precision);
// aggregates (subtotal/discount/total) are always 2-decimal from the BE.
// formatPrice adapts to whatever the value actually carries.
const formatCurrency = formatPrice

function formatDateFull(str) {
  if (!str) return '—'
  return new Intl.DateTimeFormat(dateLocale(), {
    day: 'numeric', month: 'long', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  }).format(new Date(str))
}

export default function SaleDetailModal({ saleId, onClose }) {
  const t = useT()
  const { can, user } = useAuth()
  const { data: sale, isLoading } = useSaleDetail(saleId)
  const { data: returns = [] } = useSaleReturns(saleId)
  // Facturar la venta después de hecha, quitarle la factura o cambiar el número (William, 9-dic-2026).
  const setInvoice = useSetSaleInvoice()
  const [invoiceOpen, setInvoiceOpen] = useState(false)
  const [invoiceDraft, setInvoiceDraft] = useState('')
  const [invoiceError, setInvoiceError] = useState(null)
  const openInvoice = () => { setInvoiceDraft(sale?.invoiceNumber ?? ''); setInvoiceError(null); setInvoiceOpen(true) }
  const saveInvoice = async (withInvoice) => {
    setInvoiceError(null)
    try {
      await setInvoice.mutateAsync({ saleId, withInvoice, invoiceNumber: invoiceDraft.trim() })
      toast.success(withInvoice ? t('Venta facturada: ya se descontó de tu stock con factura') : t('Factura quitada: el stock con factura volvió'))
      setInvoiceOpen(false)
    } catch (err) {
      setInvoiceError(getErrorMessage(err))
    }
  }
  // Nota de pedido (William, 19-oct-2026): el cliente que no quiere factura se
  // lleva igual un papel con todo lo que compró. Mismo molde que la cotización
  // (PDF, WhatsApp, correo, imprimir); el negocio aporta su RUC y el cliente su
  // teléfono/correo si la venta tiene uno asociado.
  const [noteOpen, setNoteOpen] = useState(false)
  const { data: business } = useMyBusiness({ enabled: noteOpen })
  const { data: customer } = useCustomer(sale?.customerId, { enabled: noteOpen && !!sale?.customerId })
  const createReturn = useCreateSaleReturn(saleId)
  // Asociar cliente a una venta pasada (tarea 250). No en fiado: ahí el cliente es el deudor.
  const assignCustomer = useAssignSaleCustomer()
  const [pickingCustomer, setPickingCustomer] = useState(false)
  const canAssignCustomer = !!sale && !sale.onCredit && can('canRegisterSale')
  const changeCustomer = (customerId) => {
    assignCustomer.mutate({ saleId, customerId }, {
      onSuccess: (data) => toast.success(customerId
        ? t('Venta asociada a {name}', { name: data.customerName })
        : t('Cliente quitado de la venta')),
      onError: (err) => toast.error(err?.response?.data?.message ?? t('No pudimos actualizar el cliente')),
    })
  }

  // Comisión socio (William, 30-nov-2026): las líneas se marcan o desmarcan también después de vender.
  const { data: allParams } = useParameters(adminBizParam(user), { enabled: !!saleId })
  const markParams = activeSaleMarkParams(allParams)
  const setMark = useSetSaleItemMark()
  const canMark = !!sale && can('canRegisterSale') && (user?.role !== 'EMPLOYEE' || sale.employeeId === user?.id)
  const toggleMark = (item, p, on) => setMark.mutate({ saleId, itemId: item.id, parameterId: p.id, on }, {
    onSuccess: () => toast.success(on ? t('«{name}»: Sí en {product}', { name: p.name, product: item.productName })
      : t('«{name}»: No en {product}', { name: p.name, product: item.productName })),
    onError: (err) => toast.error(err?.response?.data?.message ?? t('No pudimos cambiar la marca')),
  })

  // Corregir la venta después de hecha (William, 2-dic-2026): el descuento aquí mismo; las líneas, en la pantalla de venta.
  const navigate = useNavigate()
  const { data: check } = useSaleCorrectionCheck(saleId, { enabled: !!sale && user?.role !== 'SUPER_ADMIN' })
  const canCorrect = !!check?.allowed
  // Facturar: el dueño cualquier venta; el vendedor con «Registrar ventas», las suyas (el API lo vuelve a comprobar).
  const canInvoice = user?.role === 'OWNER' || (can('canRegisterSale') && sale?.employeeId === user?.id)
  const [editingDiscount, setEditingDiscount] = useState(false)

  const [returnMode, setReturnMode] = useState(false)
  const [returnQty, setReturnQty] = useState({})   // { saleItemId: "1.5" }
  const [returnNotes, setReturnNotes] = useState('')

  // Backwards compatibility: ventas pre-descuentos no tienen subtotalBeforeDiscount,
  // así que cualquier valor null lo derivamos del total.
  const subtotal = sale?.subtotalBeforeDiscount ?? sale?.total
  const hasDiscount = sale?.discountAmount != null && sale.discountAmount > 0

  // Cantidad ya devuelta por línea (suma de todas las devoluciones previas)
  const returnedByItem = useMemo(() => {
    const map = {}
    for (const r of returns) {
      for (const ri of r.items ?? []) {
        map[ri.saleItemId] = (map[ri.saleItemId] ?? 0) + Number(ri.quantity)
      }
    }
    return map
  }, [returns])

  const totalReturned = returns.reduce((acc, r) => acc + Number(r.totalRefund), 0)

  // Fiado: customerDebtAfter es la deuda ACTUAL del cliente al momento de la
  // consulta. Si llegó a 0, todo lo fiado (de esta y otras ventas) ya se pagó.
  const debtPending = sale?.onCredit && Number(sale.customerDebtAfter ?? 0) > 0
  const orderNote = useMemo(() => {
    if (!sale) return null
    const taxId = business?.taxId?.trim()
    return {
      id: sale.id,
      createdAt: sale.createdAt,
      number: orderNoteNumberLabel(sale),
      businessName: business?.name || sale.businessName || user?.businessName,
      businessTaxLabel: taxId ? `${displayTaxIdType(business?.taxIdType)} ${taxId}` : '',
      authorName: sale.employeeName || user?.name,
      customer: {
        name: sale.customerName ?? customer?.name ?? '',
        phone: customer?.phone ?? '',
        email: customer?.email ?? '',
      },
      // Lo vendido por ciento o por caja sale como se cobró: «2 ciento × 12.00».
      items: (sale.items || []).map((it) => {
        const as = soldAs(it)
        return {
          name: it.productName,
          sku: it.productSku,
          qty: as.quantity,
          ...(soldInSaleUnit(it) && { unit: as.unitName }),
          unitPrice: as.price,
          subtotal: Number(it.subtotal),
        }
      }),
      notes: '',
      paymentLabel: sale.onCredit
        ? (debtPending ? t('Al fiado · pendiente de pago') : t('Al fiado · pagado'))
        : (sale.paymentMethod || ''),
      discountAmount: Number(sale.discountAmount) || 0,
      discountLabel: sale.discountType === 'PERCENTAGE' ? `${t('Descuento')} (${sale.discountValue}%)` : undefined,
      total: Number(sale.total),
    }
  }, [sale, business, customer, user, debtPending, t])
  const anythingReturnable = (sale?.items || []).some(
    (item) => Number(item.quantity) - (returnedByItem[item.id] ?? 0) > 0,
  )

  const setQty = (saleItemId, value) =>
    setReturnQty((prev) => ({ ...prev, [saleItemId]: value }))

  const submitReturn = () => {
    const items = Object.entries(returnQty)
      .map(([saleItemId, qty]) => ({ saleItemId, quantity: Number(qty) }))
      .filter((i) => Number.isFinite(i.quantity) && i.quantity > 0)

    if (items.length === 0) {
      toast.error(t('Indica la cantidad a devolver en al menos un producto'))
      return
    }
    for (const i of items) {
      const saleItem = sale.items.find((s) => s.id === i.saleItemId)
      const remaining = Number(saleItem.quantity) - (returnedByItem[i.saleItemId] ?? 0)
      if (i.quantity > remaining) {
        toast.error(t("'{name}': solo quedan {n} por devolver", { name: saleItem.productName, n: remaining }))
        return
      }
    }

    createReturn.mutate(
      { items, notes: returnNotes || undefined },
      {
        onSuccess: (data) => {
          toast.success(`${t('Devolución registrada')} · ${formatAmount(data.totalRefund)}`)
          setReturnMode(false)
          setReturnQty({})
          setReturnNotes('')
        },
        onError: (err) => {
          toast.error(err?.response?.data?.message ?? t('No pudimos registrar la devolución'))
        },
      },
    )
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="flex max-h-[92dvh] w-full max-w-xl flex-col rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-gray-200 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-blue-50">
              <ShoppingCart size={20} className="text-blue-600" />
            </div>
            <div>
              <h3 className="font-bold leading-tight text-gray-900">{t('Detalle de venta')}</h3>
              {sale && (
                <p className="mt-0.5 text-xs text-gray-400">
                  {formatDateFull(sale.createdAt)}
                  {sale.correctedAt && (
                    <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-orange-100 px-2 py-0.5 text-[11px] font-bold text-orange-700" data-testid="sale-corrected-badge"
                      title={t('Corregida el {date}', { date: formatDateFull(sale.correctedAt) })}>
                      <PencilLine size={10} /> {t('Corregida')}
                    </span>
                  )}
                </p>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-2 text-gray-400 hover:bg-gray-100 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6">
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-12 animate-pulse rounded-lg bg-gray-100" />
              ))}
            </div>
          ) : (
            <>
              {/* Chips de contexto: quién vendió, a quién, y condiciones */}
              <div className="mb-3 flex flex-wrap items-center gap-1.5">
                {sale?.employeeName && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-700">
                    <User size={11} />
                    {sale.employeeName}
                  </span>
                )}
                {sale?.customerName && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                    <UserRound size={11} />
                    {sale.customerName}
                    {canAssignCustomer && (
                      <>
                        <button type="button" onClick={() => setPickingCustomer(true)} disabled={assignCustomer.isPending}
                          className="ml-1 rounded px-1 text-[11px] font-semibold text-blue-600 hover:bg-blue-100" title={t('Cambiar cliente')}>
                          {t('Cambiar')}
                        </button>
                        <button type="button" onClick={() => changeCustomer(null)} disabled={assignCustomer.isPending}
                          className="rounded p-0.5 text-blue-500 hover:bg-blue-100" aria-label={t('Quitar cliente')} title={t('Quitar cliente')}>
                          <X size={11} />
                        </button>
                      </>
                    )}
                  </span>
                )}
                {canAssignCustomer && !sale?.customerName && (
                  <button type="button" onClick={() => setPickingCustomer(true)} disabled={assignCustomer.isPending}
                    title={t('Asocia esta venta a un cliente para verla en su ficha y en el ranking de clientes')}
                    className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-blue-300 bg-white px-2.5 py-1 text-xs font-semibold text-blue-600 hover:bg-blue-50 transition-colors">
                    {assignCustomer.isPending ? <Loader2 size={11} className="animate-spin" /> : <UserPlus size={11} />}
                    {t('Asociar cliente')}
                  </button>
                )}
                <CustomerSelectModal
                  open={pickingCustomer}
                  onClose={() => setPickingCustomer(false)}
                  onSelect={(c) => changeCustomer(c.id)}
                  title={t('¿Quién compró?')}
                  showDebt={false}
                />
                {sale?.onCredit && (
                  <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold uppercase tracking-wide ${
                    debtPending ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
                  }`}>
                    <Wallet size={11} />
                    {debtPending ? t('Fiado') : t('Fiado · pagado')}
                  </span>
                )}
                {sale?.withInvoice && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-sky-700" data-testid="sale-invoice-badge">
                    <FileCheck size={11} />
                    {sale.invoiceNumber ? t('Factura {n}', { n: sale.invoiceNumber }) : t('Con factura')}
                  </span>
                )}
                {!sale?.onCredit && sale?.paymentMethod && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-emerald-700">
                    <Wallet size={11} />
                    {sale.paymentMethod}
                  </span>
                )}
                {hasDiscount && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2.5 py-1 text-xs font-bold text-orange-700">
                    <Tag size={11} />
                    {sale.discountType === 'PERCENTAGE'
                      ? `−${sale.discountValue}%`
                      : `−${formatAmount(sale.discountAmount)}`}
                  </span>
                )}
              </div>

              {/* Estado del fiado */}
              {sale?.onCredit && (
                debtPending ? (
                  <div className="mb-4 flex items-center gap-2.5 rounded-xl bg-amber-50 px-4 py-2.5 text-sm text-amber-800 ring-1 ring-amber-200">
                    <Wallet size={15} className="flex-shrink-0 text-amber-600" />
                    <span>
                      {t('Venta al fiado — cobro pendiente.')}
                      {sale.customerName && (
                        <> {t('Deuda actual de')} <span className="font-semibold">{sale.customerName}</span>:{' '}
                        <span className="font-bold">{formatAmount(sale.customerDebtAfter)}</span></>
                      )}
                    </span>
                  </div>
                ) : (
                  <div className="mb-4 flex items-center gap-2.5 rounded-xl bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800 ring-1 ring-emerald-200">
                    <CheckCircle2 size={15} className="flex-shrink-0 text-emerald-600" />
                    <span>
                      {t('Fue al fiado y ya está saldado')}
                      {sale.customerName && <> — <span className="font-semibold">{sale.customerName}</span> {t('no tiene deuda pendiente')}</>}.
                    </span>
                  </div>
                )
              )}
              <div className="overflow-x-auto">
              <table className={returnMode ? 'w-full min-w-[30rem] text-sm' : 'w-full min-w-[24rem] text-sm'}>
                <thead>
                  <tr className="border-b border-gray-200 text-left text-xs font-semibold uppercase tracking-wide text-gray-400">
                    <th className="pb-2">{t('Producto')}</th>
                    <th className="pb-2 text-center">{t('Cant.')}</th>
                    <th className="pb-2 text-right">{t('P. unitario')}</th>
                    <th className="pb-2 text-right">{t('Subtotal')}</th>
                    {returnMode && <th className="pb-2 text-right">{t('Devolver')}</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {(sale?.items || []).map((item) => {
                    const hasOverride = item.unitPriceOverride != null
                      && Number(item.unitPriceOverride) !== Number(item.unitPrice)
                    // Vendido por ciento o por caja: se enseña como se cobró (2 ciento a 12), con lo que fue en unidades.
                    const as = soldAs(item, t('unidad'))
                    const inForm = soldInSaleUnit(item)
                    const effectivePrice = as.price
                    const returned = returnedByItem[item.id] ?? 0
                    const remaining = Number(item.quantity) - returned
                    return (
                      <tr key={item.id}>
                        <td className="py-2.5">
                          <p className="font-medium text-gray-900">{item.productName}</p>
                          <p className="font-mono text-xs text-gray-400">{item.productSku}</p>
                          {item.lotLabel && <p className="mt-0.5 text-xs font-semibold text-violet-700" data-testid="sale-item-lot">{item.lotLabel}</p>}
                          {hasOverride && item.belowList ? (
                            <p className="mt-0.5 text-xs font-semibold text-red-600" data-testid="below-list-line">
                              <TrendingDown size={10} className="-mt-0.5 inline" /> {t('Por debajo del precio de venta')}{' '}
                              <span className="line-through">{formatCurrency(as.listPrice)}</span>
                              {' · '}−{formatAmount(item.belowListAmount)}
                            </p>
                          ) : hasOverride ? (
                            <p className="mt-0.5 text-xs text-orange-600">
                              <Tag size={10} className="-mt-0.5 inline" /> {t('Precio modificado de')}{' '}
                              <span className="line-through">{formatCurrency(as.listPrice)}</span>
                            </p>
                          ) : null}
                          {markParams.length > 0 && (
                            <div className="mt-1 flex flex-wrap gap-1" data-testid="sale-item-marks">
                              {markParams.map((p) => {
                                const on = (item.marks ?? []).includes(p.id)
                                if (!canMark && !on) return null
                                return (
                                  <button key={p.id} type="button" role="switch" aria-checked={on} disabled={!canMark || setMark.isPending}
                                    onClick={() => toggleMark(item, p, !on)} data-testid="sale-item-mark"
                                    title={canMark ? t('Toca para cambiarlo en esta venta') : undefined}
                                    className={`rounded-md border px-1.5 py-0.5 text-[11px] font-semibold transition-colors disabled:cursor-default ${
                                      on ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-gray-300 bg-white text-gray-400 hover:bg-gray-50'}`}>
                                    {on ? '✓' : '○'} {p.name}: {on ? t('Sí') : t('No')}
                                  </button>
                                )
                              })}
                            </div>
                          )}
                          {returned > 0 && (
                            <p className="mt-0.5 text-xs text-purple-600">
                              <Undo2 size={10} className="-mt-0.5 inline" /> {t('Devuelto')}: {returned}
                            </p>
                          )}
                        </td>
                        <td className="py-2.5 text-center font-mono text-gray-700">
                          {inForm ? (
                            <span data-testid="sale-item-form">
                              {formatQty(as.quantity)} <span className="font-sans font-semibold">{as.unitName}</span>
                              <span className="block font-sans text-[11px] text-gray-400">= {formatQty(as.baseQuantity)} {as.baseUnit}</span>
                            </span>
                          ) : item.quantity}
                        </td>
                        <td className={`py-2.5 text-right ${hasOverride ? (item.belowList ? 'font-semibold text-red-600' : 'font-semibold text-orange-600') : 'text-gray-600'}`}>
                          {formatCurrency(effectivePrice)}
                        </td>
                        <td className="py-2.5 text-right font-semibold text-gray-900">{formatAmount(item.subtotal)}</td>
                        {returnMode && (
                          <td className="py-2.5 text-right">
                            {remaining > 0 ? (
                              <>
                              <input
                                type="number"
                                inputMode="decimal"
                                min="0"
                                max={remaining}
                                step="any"
                                value={returnQty[item.id] ?? ''}
                                onChange={(e) => setQty(item.id, e.target.value)}
                                placeholder={t('máx {n}', { n: remaining })}
                                className="w-20 rounded-lg border border-gray-200 px-2 py-1.5 text-right text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 sm:w-24"
                              />
                              {/* Se devuelve en la unidad del producto, aunque se vendiera por ciento. */}
                              {inForm && <span className="mt-0.5 block text-[11px] text-gray-400">{t('en {unit}', { unit: as.baseUnit })}</span>}
                              </>
                            ) : (
                              <span className="text-xs text-gray-300">{t('Devuelto')}</span>
                            )}
                          </td>
                        )}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              </div>

              {returnMode && (
                <div className="mt-4">
                  <input
                    type="text"
                    value={returnNotes}
                    onChange={(e) => setReturnNotes(e.target.value)}
                    placeholder={t('Motivo de la devolución (opcional)')}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>
              )}

              {sale?.correctedAt && !returnMode && <CorrectionHistory saleId={saleId} />}

              {/* Devoluciones previas */}
              {returns.length > 0 && !returnMode && (
                <div className="mt-5 rounded-xl border border-purple-100 bg-purple-50/50 px-4 py-3">
                  <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-purple-600">
                    <Undo2 size={11} /> {t('Devoluciones')}
                  </p>
                  <ul className="space-y-1">
                    {returns.map((r) => (
                      <li key={r.id} className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">
                          {formatDateFull(r.createdAt)}
                          {r.notes ? <span className="text-gray-400"> · {r.notes}</span> : null}
                        </span>
                        <span className="font-semibold text-purple-700">−{formatAmount(r.totalRefund)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        {sale && (
          <div className="space-y-1.5 rounded-b-2xl border-t border-gray-200 bg-gray-50 px-4 py-4 text-sm sm:px-6">
            {hasDiscount && (
              <>
                <div className="flex items-center justify-between text-gray-500">
                  <span>{t('Subtotal')}</span>
                  <span>{formatAmount(subtotal)}</span>
                </div>
                <div className="flex items-center justify-between text-orange-600">
                  <span>
                    {t('Descuento')}{sale.discountType === 'PERCENTAGE' ? ` (${sale.discountValue}%)` : ''}
                  </span>
                  <span className="flex items-center gap-2">
                    {canCorrect && check.canEditDiscount && !returnMode && (
                      <button type="button" onClick={() => setEditingDiscount(true)} data-testid="edit-discount"
                        className="inline-flex items-center gap-1 rounded-lg border border-orange-200 bg-white px-2 py-0.5 text-xs font-semibold text-orange-700 hover:bg-orange-50">
                        <PencilLine size={11} /> {t('Editar descuento')}
                      </button>
                    )}
                    −{formatAmount(sale.discountAmount)}
                  </span>
                </div>
                <div className="my-1.5 border-t border-gray-200" />
              </>
            )}
            {Number(sale.belowListAmount) > 0 && (
              <div className="flex items-center justify-between text-red-600" data-testid="below-list-total">
                <span className="flex items-center gap-1">
                  <TrendingDown size={13} />
                  {sale.belowListCount === 1
                    ? t('1 producto por debajo del precio de venta')
                    : t('{n} productos por debajo del precio de venta', { n: sale.belowListCount })}
                </span>
                <span className="font-semibold">−{formatAmount(sale.belowListAmount)}</span>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="font-semibold text-gray-700">
                {sale.onCredit && debtPending ? t('Total de la venta') : t('Total cobrado')}
              </span>
              <span className="text-lg font-bold text-gray-900">{formatAmount(sale.total)}</span>
            </div>
            {totalReturned > 0 && (
              <div className="flex items-center justify-between text-purple-700">
                <span>{t('Total devuelto')}</span>
                <span className="font-semibold">−{formatAmount(totalReturned)}</span>
              </div>
            )}

            {!returnMode && (
              <div className="pt-2" data-testid="order-note">
                {noteOpen && orderNote ? (
                  <div className="rounded-xl border border-blue-100 bg-white px-3 py-3">
                    <div className="mb-2 flex items-start justify-between gap-2">
                      <div>
                        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-blue-600">
                          <FileText size={12} /> {t('Nota de pedido')} · {orderNote.number}
                        </p>
                        <p className="mt-0.5 text-xs text-gray-500">
                          {t('Para el cliente que no quiere factura: todo lo que compró, con el total.')}
                        </p>
                      </div>
                      <button type="button" onClick={() => setNoteOpen(false)}
                        className="rounded-lg px-2 py-1 text-xs font-semibold text-gray-500 hover:bg-gray-100">
                        {t('Ocultar')}
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      <QuoteActions quote={orderNote} kind="orderNote" primary="whatsapp" compact />
                    </div>
                  </div>
                ) : (
                  <button type="button" onClick={() => setNoteOpen(true)} data-testid="order-note-button"
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-100 transition-colors sm:w-auto sm:ml-auto">
                    <FileText size={14} />
                    {t('Nota de pedido')}
                  </button>
                )}
              </div>
            )}

            {!returnMode && sale && canInvoice && (
              <div className="pt-2" data-testid="invoice-actions">
                {invoiceOpen ? (
                  <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-3">
                    <p className="text-sm font-semibold text-gray-900">{sale.withInvoice ? t('Factura de esta venta') : t('Facturar esta venta')}</p>
                    <p className="mt-0.5 text-xs text-gray-500">
                      {sale.withInvoice
                        ? t('Puedes cambiar el número o quitarle la factura: lo vendido vuelve a tu stock con factura.')
                        : t('Lo vendido se descuenta de tu stock con factura. El stock general no cambia: ya lo movió la venta.')}
                    </p>
                    <input value={invoiceDraft} onChange={(e) => setInvoiceDraft(e.target.value)} maxLength={60} data-testid="invoice-number-input"
                      placeholder={t('N.º de factura (opcional)')}
                      className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20" />
                    {invoiceError && <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600" data-testid="invoice-error">{invoiceError}</p>}
                    <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:justify-end">
                      <button type="button" onClick={() => setInvoiceOpen(false)}
                        className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50">{t('Cancelar')}</button>
                      {sale.withInvoice && (
                        <button type="button" onClick={() => saveInvoice(false)} disabled={setInvoice.isPending} data-testid="invoice-remove"
                          className="rounded-xl border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60">{t('Quitar la factura')}</button>
                      )}
                      <button type="button" onClick={() => saveInvoice(true)} disabled={setInvoice.isPending} data-testid="invoice-save"
                        className="flex items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-60">
                        {setInvoice.isPending ? <Loader2 size={14} className="animate-spin" /> : <FileCheck size={14} />}
                        {sale.withInvoice ? t('Guardar número') : t('Facturar')}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex justify-end">
                    <button type="button" onClick={openInvoice} data-testid="invoice-open"
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-sky-200 bg-white px-4 py-2 text-sm font-semibold text-sky-700 hover:bg-sky-50 transition-colors sm:w-auto">
                      <FileCheck size={14} /> {sale.withInvoice ? t('Factura de esta venta') : t('Facturar esta venta')}
                    </button>
                  </div>
                )}
              </div>
            )}

            {!returnMode && canCorrect && (
              <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:justify-end" data-testid="correct-actions">
                {check.canEditDiscount && !hasDiscount && (
                  <button type="button" onClick={() => setEditingDiscount(true)} data-testid="add-discount"
                    className="flex items-center justify-center gap-2 rounded-xl border border-orange-200 bg-white px-4 py-2 text-sm font-semibold text-orange-700 hover:bg-orange-50 transition-colors">
                    <Tag size={14} /> {t('Poner descuento')}
                  </button>
                )}
                <button type="button" onClick={() => { onClose(); navigate(`/sales/${saleId}/corregir`) }} data-testid="correct-sale"
                  className="flex items-center justify-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-4 py-2 text-sm font-semibold text-orange-700 hover:bg-orange-100 transition-colors">
                  <PencilLine size={14} /> {t('Corregir venta')}
                </button>
              </div>
            )}
            {!returnMode && check && !check.allowed && check.reason !== 'NO_PERMISSION' && (
              <p className="pt-1 text-right text-xs text-gray-400" data-testid="correct-blocked">{t(check.message)}</p>
            )}
            {editingDiscount && sale && <EditDiscountModal sale={sale} check={check} onClose={() => setEditingDiscount(false)} />}

            {can('canCancelSale') && anythingReturnable && (
              <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                {returnMode ? (
                  <>
                    <button
                      onClick={() => { setReturnMode(false); setReturnQty({}); setReturnNotes('') }}
                      disabled={createReturn.isPending}
                      className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-colors"
                    >
                      {t('Cancelar')}
                    </button>
                    <button
                      onClick={submitReturn}
                      disabled={createReturn.isPending}
                      className="flex items-center justify-center gap-2 rounded-xl bg-purple-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-purple-700 disabled:opacity-60 transition-all"
                    >
                      {createReturn.isPending
                        ? <Loader2 size={14} className="animate-spin" />
                        : <Undo2 size={14} />}
                      {t('Confirmar devolución')}
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => setReturnMode(true)}
                    className="flex items-center justify-center gap-2 rounded-xl border border-purple-200 bg-purple-50 px-4 py-2 text-sm font-semibold text-purple-700 hover:bg-purple-100 transition-colors"
                  >
                    <Undo2 size={14} />
                    {t('Registrar devolución')}
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
