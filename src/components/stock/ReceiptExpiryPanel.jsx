import { useState } from 'react'
import { Check, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import ExpiryField from './ExpiryField'
import { useUpdateReceiptExpiry } from '../../hooks/useReceipts'
import { formatNumericDate } from '../../utils/formatDate'
import { formatQty } from '../../utils/quantity'
import { getErrorMessage } from '../../utils/handleApiError'
import { useT } from '../../i18n'

/**
 * Vencimiento de lo que entró en una recepción ya guardada (William, 9-dic-2026): se ve y se corrige aquí.
 * La fecha queda en la línea; el producto (el que avisa «por vencer») solo cambia si se marca.
 */
export default function ReceiptExpiryPanel({ receipt, onDone }) {
  const t = useT()
  const update = useUpdateReceiptExpiry()
  const [lines, setLines] = useState(() => (receipt.movements ?? []).map((m) => ({
    productId: m.productId, productName: m.productName, productSku: m.productSku, quantity: m.quantity,
    original: m.expirationDate ?? '', expiry: m.expirationDate ?? '', invalid: false,
    productDate: m.productExpirationDate ?? '',
    // Sin fecha en el producto no hay nada que pisar: se le pone. Con otra fecha, se pregunta (casilla sin marcar).
    toProduct: !m.productExpirationDate,
  })))
  const [error, setError] = useState(null)
  const patch = (productId, p) => setLines((prev) => prev.map((l) => l.productId === productId ? { ...l, ...p } : l))
  const changed = lines.filter((l) => l.expiry !== l.original || (l.expiry && l.toProduct && l.expiry !== l.productDate))

  const save = async () => {
    setError(null)
    if (lines.some((l) => l.invalid)) { setError(t('Revisa la fecha de vencimiento marcada en rojo (o bórrala).')); return }
    try {
      await update.mutateAsync({
        id: receipt.id, supplierId: receipt.supplierId,
        items: changed.map((l) => ({ productId: l.productId, expirationDate: l.expiry || null, updateProduct: !!(l.expiry && l.toProduct) })),
      })
      toast.success(t('Vencimiento guardado'))
      onDone()
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  return (
    <div className="space-y-4" data-testid="receipt-expiry-panel">
      <p className="text-sm text-gray-600">
        {t('La fecha de vencimiento de lo que entró con esta recepción. Escríbela como viene en el envase (31/03/27 o 03/27); vacía la quita.')}
      </p>
      <div className="space-y-2">
        {lines.map((l) => (
          <div key={l.productId} className="rounded-xl border border-gray-100 bg-gray-50/60 p-3">
            <div className="flex items-baseline justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-gray-900">{l.productName}</p>
                <p className="font-mono text-[10px] text-gray-400">{l.productSku}</p>
              </div>
              <span className="flex-shrink-0 font-mono text-sm text-gray-700">× {formatQty(l.quantity)}</span>
            </div>
            <div className="mt-2">
              <ExpiryField compact group="receipt-expiry" value={l.expiry}
                onChange={(iso, bad) => patch(l.productId, { expiry: iso, invalid: bad })} />
            </div>
            {l.expiry && l.expiry !== l.productDate && (
              <label className="mt-2 flex cursor-pointer items-start gap-2 text-xs text-gray-700">
                <input type="checkbox" checked={l.toProduct} onChange={(e) => patch(l.productId, { toProduct: e.target.checked })}
                  data-testid="receipt-expiry-to-product" className="mt-0.5 h-3.5 w-3.5 rounded border-gray-300 text-blue-600" />
                <span>
                  {l.productDate
                    ? t('Avisarme del producto con esta fecha (hoy avisa con {date})', { date: formatNumericDate(l.productDate, 'dd/MM/yyyy') })
                    : t('Avisarme cuando esté por vencer')}
                </span>
              </label>
            )}
          </div>
        ))}
      </div>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onDone} className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50">{t('Volver')}</button>
        <button type="button" onClick={save} disabled={update.isPending || changed.length === 0} data-testid="receipt-expiry-save"
          className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50">
          {update.isPending ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />} {t('Guardar las fechas')}
        </button>
      </div>
    </div>
  )
}
