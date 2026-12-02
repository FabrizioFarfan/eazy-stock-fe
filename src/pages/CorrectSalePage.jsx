import { useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQueries } from '@tanstack/react-query'
import { ArrowLeft, Loader2 } from 'lucide-react'
import NewSalePage from './NewSalePage'
import { useSaleDetail } from '../hooks/useReports'
import { useSaleCorrectionCheck } from '../hooks/useSales'
import { productsApi } from '../services/endpoints/products'
import { cartFromSale } from '../utils/saleCorrection'
import { useT } from '../i18n'

/**
 * «Corregir venta» (William, 2-dic-2026): abre una venta ya hecha con las mismas pantallas de Nueva venta. Aquí se
 * junta lo que hace falta (la venta, si se puede corregir y cada producto como está hoy) y se arma el carrito.
 */
export default function CorrectSalePage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const t = useT()
  const { data: sale, isLoading, isError } = useSaleDetail(id, { staleTime: 0, gcTime: 0 })
  const { data: check } = useSaleCorrectionCheck(id, { staleTime: 0, gcTime: 0 })
  const productIds = useMemo(() => [...new Set((sale?.items ?? []).map((i) => i.productId))], [sale])
  const products = useQueries({
    queries: productIds.map((pid) => ({
      queryKey: ['products', 'for-correction', id, pid],
      queryFn: () => productsApi.getById(pid).then((r) => r.data.data),
      retry: false, staleTime: 0, gcTime: 0,
    })),
  })
  const ready = !!sale && !!check && products.every((q) => !q.isPending)
  const dataKey = products.map((q) => q.dataUpdatedAt).join(',')
  const correction = useMemo(() => {
    if (!ready || !check.allowed) return null
    const byId = {}
    products.forEach((q, i) => { if (q.data) byId[productIds[i]] = q.data })
    return { sale, check, cart: cartFromSale(sale, byId) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, sale, check, dataKey])

  if (correction) return <NewSalePage key={sale.id} correction={correction} />

  const message = isError ? t('No encontramos esa venta.') : ready && !check.allowed ? t(check.message) : null
  return (
    <div className="flex flex-col items-start gap-4" data-testid="correct-sale-gate">
      <button type="button" onClick={() => navigate('/sales')}
        className="flex items-center gap-1.5 rounded-xl border border-gray-200 px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50">
        <ArrowLeft size={14} /> {t('Volver')}
      </button>
      {message
        ? <p className="rounded-2xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm font-semibold text-orange-800">{message}</p>
        : (isLoading || !ready) && <p className="flex items-center gap-2 text-sm text-gray-500"><Loader2 size={16} className="animate-spin" /> {t('Abriendo la venta…')}</p>}
    </div>
  )
}
