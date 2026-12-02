import { useState } from 'react'
import { Search, X, PenLine } from 'lucide-react'
import { useProductSearch } from '../../hooks/useProducts'
import { useDebounce } from '../../hooks/useDebounce'
import { StockNotice, maintInput } from './MaintKit'
import { qty } from '../../utils/maintenance'
import { useT } from '../../i18n'

/**
 * Qué refacción hace falta: se busca en el catálogo (y ahí mismo dice si hay) o se escribe a mano.
 * value = { product: {id, name, sku, unit, currentStock} | null, text: string, quantity: string }
 */
export default function PartPicker({ value, onChange }) {
  const t = useT()
  const [search, setSearch] = useState('')
  const term = useDebounce(search, 250)
  const { items, isFetching } = useProductSearch(term.trim(), { size: 8 }, { enabled: term.trim().length >= 2 && !value.product })
  const set = (patch) => onChange({ ...value, ...patch })

  if (value.product) {
    const p = value.product
    return (
      <div className="space-y-2.5" data-testid="maint-part-chosen">
        <div className="flex items-center gap-3 rounded-xl border border-blue-200 bg-blue-50/50 px-3.5 py-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-extrabold text-gray-900">{p.name}</p>
            {p.sku && <p className="truncate text-[11px] text-gray-400">{p.sku}</p>}
          </div>
          <button type="button" onClick={() => set({ product: null })} className="rounded-lg p-2 text-gray-400 hover:bg-white hover:text-gray-700" title={t('Cambiar')}><X size={16} /></button>
        </div>
        <div className="grid grid-cols-[7rem_minmax(0,1fr)] items-center gap-2.5">
          <input type="number" inputMode="decimal" min="0" step="any" value={value.quantity} onChange={(e) => set({ quantity: e.target.value })}
            aria-label={t('Cantidad')} data-testid="maint-part-qty" className={`${maintInput} text-center font-bold`} />
          <StockNotice stock={p.currentStock} wanted={value.quantity} unit={p.unit} />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-2.5">
      <div className="relative">
        <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-300" />
        <input value={search} onChange={(e) => { setSearch(e.target.value); set({ text: e.target.value }) }}
          placeholder={t('Busca la refacción o escríbela')} data-testid="maint-part-search" className={`${maintInput} pl-10`} />
      </div>
      {term.trim().length >= 2 && (
        <ul className="overflow-hidden rounded-xl border border-gray-100 bg-white">
          {items.map((p) => (
            <li key={p.id}>
              <button type="button" data-testid="maint-part-option"
                onClick={() => { set({ product: p, text: '', quantity: value.quantity || '1' }); setSearch('') }}
                className="flex w-full items-center justify-between gap-3 border-b border-gray-50 px-3.5 py-3 text-left last:border-0 hover:bg-blue-50/50">
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-gray-900">{p.name}</span>
                  {p.sku && <span className="block truncate text-[11px] text-gray-400">{p.sku}</span>}
                </span>
                <span className={`flex-shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${Number(p.currentStock) > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600'}`}>
                  {Number(p.currentStock) > 0 ? t('Hay {n}', { n: qty(p.currentStock) }) : t('No hay')}
                </span>
              </button>
            </li>
          ))}
          {!isFetching && items.length === 0 && (
            <li className="flex items-start gap-2 px-3.5 py-3 text-sm text-gray-500">
              <PenLine size={15} className="mt-0.5 flex-shrink-0 text-gray-400" />
              {t('No está en el catálogo: se enviará tal como la escribiste.')}
            </li>
          )}
        </ul>
      )}
      {value.text.trim() && (
        <label className="flex items-center gap-2.5 text-sm font-semibold text-gray-600">
          {t('Cantidad')}
          <input type="number" inputMode="decimal" min="0" step="any" value={value.quantity} onChange={(e) => set({ quantity: e.target.value })}
            className={`${maintInput} w-28 text-center font-bold`} />
        </label>
      )}
    </div>
  )
}
