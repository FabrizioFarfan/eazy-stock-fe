import { useRef, useState } from 'react'
import { PackagePlus, Search } from 'lucide-react'
import { useProductSearch } from '../../hooks/useProducts'
import { useDebounce } from '../../hooks/useDebounce'
import { productsApi } from '../../services/endpoints/products'
import LoadMoreRow from '../common/LoadMoreRow'
import { formatPrice } from '../../utils/formatMoney'
import { useT } from '../../i18n'

/**
 * «No era este producto» (William, 23-dic-2026): buscador dentro de la línea de la recepción para cambiar el
 * producto mal elegido por el correcto, sin borrar la línea ni volver a teclear la cantidad.
 * Enter con un código (lector de barras) lo busca por código exacto.
 */
export default function ReceiptSwapPicker({ current, showCost, isForeign, canCreate, onPick, onCreate, onCancel }) {
  const t = useT()
  const [query, setQuery] = useState('')
  const debounced = useDebounce(query, 350)
  const search = useProductSearch(debounced, {}, { enabled: !!debounced })
  const { items: results, isLoading, isFetching } = search
  const scanLock = useRef(false)
  const [notFound, setNotFound] = useState(false)

  const onKeyDown = async (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onCancel(); return }
    if (e.key !== 'Enter') return
    e.preventDefault()
    const code = query.trim()
    if (!code || scanLock.current) return
    scanLock.current = true
    try {
      const product = (await productsApi.scanCode(code)).data.data
      if (product) onPick(product)
    } catch {
      // No es un código: se elige de la lista. Solo avisamos si la lista también está vacía.
      setNotFound(true)
    } finally {
      scanLock.current = false
    }
  }

  const others = results.filter((p) => p.id !== current.id)

  return (
    <div className="mt-2 rounded-xl border border-blue-200 bg-blue-50 p-3" data-testid="receipt-swap">
      <p className="text-xs leading-relaxed text-blue-800">
        <span className="font-semibold">{t('¿No era este?')}</span>{' '}
        {t('Busca el producto correcto: entra en lugar de este y se queda la cantidad que escribiste.')}
      </p>
      <div className="relative mt-2">
        <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          autoFocus
          value={query}
          onChange={(e) => { setQuery(e.target.value); setNotFound(false) }}
          onKeyDown={onKeyDown}
          placeholder={t('Nombre, código o código de barras...')}
          data-testid="receipt-swap-input"
          className="w-full rounded-xl border border-gray-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
        />
      </div>
      {debounced && (
        <div className="mt-1.5 max-h-56 overflow-y-auto rounded-xl border border-gray-100 bg-white">
          {others.length === 0 && (isLoading || isFetching) ? (
            <p className="px-4 py-3 text-sm text-gray-400">{t('Buscando...')}</p>
          ) : others.length === 0 ? (
            <p className="px-4 py-3 text-sm text-gray-500">{t('Sin resultados para "{q}"', { q: debounced })}</p>
          ) : (
            <>
              {others.map((p) => (
                <button key={p.id} type="button" onClick={() => onPick(p)} data-testid="receipt-swap-option"
                  className="flex w-full items-center justify-between px-4 py-2.5 text-left text-sm hover:bg-blue-50">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-gray-900">{p.name}</p>
                    <p className="font-mono text-xs text-gray-400">
                      {p.sku}
                      {isForeign(p) && (
                        <span className="ml-2 font-sans font-semibold text-amber-600">
                          {t('habitual de {other}', { other: p.supplierName ?? t('otro proveedor') })}
                        </span>
                      )}
                    </p>
                  </div>
                  {showCost && (
                    <span className="ml-2 flex-shrink-0 font-mono text-xs text-gray-500">{formatPrice(p.purchasePrice)}</span>
                  )}
                </button>
              ))}
              <LoadMoreRow search={search} />
            </>
          )}
        </div>
      )}
      {notFound && !debounced && <p className="mt-1 text-xs text-red-600">{t('Producto no encontrado')}</p>}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        {canCreate ? (
          <button type="button" onClick={() => onCreate(query.trim())} data-testid="receipt-swap-new"
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800">
            <PackagePlus size={12} />
            {t('Es un producto nuevo: crearlo')}
          </button>
        ) : <span />}
        <button type="button" onClick={onCancel} data-testid="receipt-swap-cancel"
          className="text-xs font-semibold text-gray-600 hover:text-gray-800">
          {t('Dejar el que estaba')}
        </button>
      </div>
    </div>
  )
}
