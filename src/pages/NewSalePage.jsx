import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { lotBuckets, defaultLot, lineKey, stockKey, availableFor, lotMissing, changeLineLot, lotMatching } from '../utils/lots'
import {
  saleUnitsOf, saleUnitOf, baseQuantity, listPriceOf, isVariablePrice, startingPrice, withSaleUnit, suggestSaleUnit,
  applySuggestion, quantityIsValid, maxInSaleUnit, overStockLines, saleUnitField, unitNameOf,
} from '../utils/saleUnits'
import SaleUnitPicker from '../components/products/SaleUnitPicker'
import { createPortal } from 'react-dom'
import { Plus, X, ShoppingCart, Loader2, Check, ArrowLeft, Search, Tag, User, AlertTriangle, MapPin, TrendingDown, ScanLine, Wallet, Zap, FileCheck } from 'lucide-react'
import QuickProductModal from '../components/products/QuickProductModal'
import ProductThumb from '../components/products/ProductThumb'
import { toast } from 'sonner'
import { useAuth } from '../context/AuthContext'
import { useProductSearch, PRODUCTS_KEY } from '../hooks/useProducts'
import LoadMoreRow from '../components/common/LoadMoreRow'
import { useCreateSale, useCorrectSaleLines } from '../hooks/useSales'
import { useDifferenceMethod } from '../hooks/useDifferenceMethod'
import { CorrectionConfirmModal } from '../components/sales/SaleCorrection'
import { correctionLines, correctionChanges, lineWithGoneUnit, discountChanged, settlementPayload } from '../utils/saleCorrection'
import { usePaymentMethods, PAYMENT_METHODS_KEY } from '../hooks/usePaymentMethods'
import { paymentMethodIcon, fallbackPaymentMethods, methodKey } from '../utils/paymentMethods'
import { useQueryClient } from '@tanstack/react-query'
import { quotesApi } from '../services/endpoints/quotes'
import { QUOTES_KEY } from '../hooks/useQuotes'
import { useDebounce } from '../hooks/useDebounce'
import { productsApi } from '../services/endpoints/products'
import ScannerInput from '../components/ScannerInput'
import PriceInput from '../components/inputs/PriceInput'
import QuantityInput from '../components/inputs/QuantityInput'
import PriceInputModeToggle from '../components/inputs/PriceInputModeToggle'
import CustomerSelectModal from '../components/customers/CustomerSelectModal'
import { formatPhoneDisplay } from '../utils/phone'
import { formatAmount, round2, formatPrice, currencySymbol } from '../utils/formatMoney'
import { formatQty } from '../utils/quantity'
import HelpDrawer from '../components/common/HelpDrawer'
import { useT } from '../i18n'
import { priceWarnings } from '../utils/priceSanity'
import { useParameters } from '../hooks/useParameters'
import { adminBizParam } from '../utils/adminBiz'
import { activeSaleMarkParams, lineMarks, toggleMark, marksField } from '../utils/saleMarks'
import { invoiceShortages } from '../utils/invoiceStock'

// Aggregate amounts (sale totals, discount totals) come back rounded to 2
// decimals from the BE — `formatPrice` falls through to the same formatting.
const formatCurrency = formatPrice
// importes (líneas, subtotal, descuento, total): siempre 2 decimales; los
// precios unitarios (formatCurrency/formatPrice) conservan sus 3-6 decimales

// Parse a user-entered numeric string into a number, treating empty/invalid as 0.
function parseNumber(s) {
  if (s == null || s === '') return 0
  if (typeof s === 'number') return Number.isFinite(s) ? s : 0
  const n = parseFloat(String(s).replace(',', '.'))
  return Number.isFinite(n) ? n : 0
}

// ── ProductCard ───────────────────────────────────────────────────────────────

function ProductCard({ product, inCart, onAdd, canEditPrices, onSalePriceSaved, query = '' }) {
  const t = useT()
  // De cuál (William, 20-nov-2026: 10 martillos, 5 con agarre adherente y 5 sin): el grupo se elige ya en la tarjeta,
  // y si lo que se buscó nombra a uno («martillo agarre») viene marcado. undefined = se elige luego en el carrito.
  const buckets = lotBuckets(product)
  const [lotPick, setLotPick] = useState(() => lotMatching(buckets, product, query))
  const picked = lotPick === undefined ? null : buckets.find((b) => b.lotId === lotPick) ?? null
  const stockHere = picked ? picked.quantity : Number(product.currentStock ?? 0)
  // Creado al vuelo y «por completar» (20-oct): se vende aunque no tenga stock cargado.
  const quick      = !!product.quickCreated
  const noStock    = product.currentStock === 0 && !quick
  const isVariable = !!product.priceIsVariable

  // Cantidad y precio se deciden ACÁ, antes de agregar (dictado de William):
  // en ventas largas la línea del carrito queda lejos de la mano — la tarjeta
  // tiene espacio de sobra para decir "llevo 5" y ajustar la venta si hace
  // falta, y al carrito ya entra listo. Default siempre 1.
  const [qty, setQty]           = useState(1)
  const [priceOpen, setPriceOpen] = useState(false)
  const [price, setPrice]       = useState(null) // null = precio de lista
  // «Cambiar precio de venta» cambia el precio del PRODUCTO para siempre
  // (William, 25-sep): el precio de una sola venta ya se toca en el carrito.
  // Sirve para corregir al vuelo los precios que el import dejó viejos o mal
  // redondeados. Dueño siempre; vendedor solo con el permiso «Editar precios».
  const [listEditOpen, setListEditOpen] = useState(false)
  const [newListPrice, setNewListPrice] = useState(null)
  const [confirmList, setConfirmList]   = useState(false)
  const [savingList, setSavingList]     = useState(false)
  const listPrice = Number(product.salePrice ?? 0)
  const newListValid = newListPrice != null && Number(newListPrice) > 0
    && Math.abs(Number(newListPrice) - listPrice) > 0.0000005

  // Aviso de precio raro (William, 4-nov-2026): si el nuevo precio cambia más de un 80 % (o queda bajo el
  // costo, cuando se conoce), el botón de confirmar lo dice con el precio anterior antes de guardar.
  const listWarnings = newListValid
    ? priceWarnings({ newPrice: newListPrice, oldPrice: listPrice, cost: product.purchasePrice ?? null })
    : []

  const saveListPrice = async () => {
    setSavingList(true)
    try {
      const updated = (await productsApi.updateSalePrice(product.id, Number(newListPrice))).data.data
      toast.success(t('Precio de venta actualizado: {name} ahora cuesta {price}', { name: product.name, price: formatCurrency(updated.salePrice) }))
      setConfirmList(false); setListEditOpen(false); setNewListPrice(null)
      onSalePriceSaved?.(updated)
    } catch (e) {
      toast.error(e?.response?.data?.message || t('No se pudo cambiar el precio'))
    } finally {
      setSavingList(false)
    }
  }

  // Forma de venta (William, 11-nov-2026): suelto, por ciento, por caja… null = la unidad del producto.
  const forms = saleUnitsOf(product)
  const [unitId, setUnitId] = useState(null)
  const draft = { product, quantity: qty, saleUnitId: unitId }
  const form  = saleUnitOf(draft)

  const q = Number(qty)
  const qtyInvalid = !Number.isFinite(q) || !quantityIsValid(draft)
    || (!quick && baseQuantity(draft) > stockHere + 1e-9)

  const handleAdd = () => {
    onAdd(product, q, !form && priceOpen && price != null ? price : null, form ? form.id : null, picked ? picked.lotId : undefined)
    setQty(1); setPriceOpen(false); setPrice(null); setUnitId(null)
  }

  return (
    <div className={`rounded-2xl border bg-white p-3.5 transition-all ${
      inCart
        ? 'border-blue-200 shadow-sm shadow-blue-100/80'
        : 'border-gray-100 shadow-sm hover:border-blue-200 hover:shadow-md'
    }`}>
      <div className="flex items-start justify-between gap-2">
        {/* Miniatura + ubicación: el vendedor reconoce el producto y sabe
            dónde ir a buscarlo sin preguntar (pedido de William). */}
        <ProductThumb product={product} size={52} rounded="rounded-xl" />
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 break-words text-sm font-bold leading-snug text-gray-900">{product.name}</p>
          {product.presentation && (
            <p className="truncate text-xs text-gray-400">{product.presentation}</p>
          )}
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <span className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-xs text-gray-500">
              {product.sku}
            </span>
            {(product.brandName || product.supplierName) && (
              <span className="truncate text-xs text-gray-400">
                {[product.brandName, product.supplierName].filter(Boolean).join(' · ')}
              </span>
            )}
          </div>
          {product.locationName && (
            <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-100">
              <MapPin size={11} /> {product.locationName}
            </p>
          )}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0">
          {quick ? (
            <p className="mb-1 inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-100"
              title={t('Creado al vuelo: aún sin stock cargado. Se vende igual; complétalo en Productos.')}>
              <Zap size={11} /> {t('Por completar')} · {t('Stock')}: {formatQty(product.currentStock)}
            </p>
          ) : (
          <p className={`mb-1 inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${
            noStock ? 'bg-red-50 text-red-600 ring-red-100' : 'bg-emerald-50 text-emerald-700 ring-emerald-100'}`}>
            {t('Stock')}: {formatQty(product.currentStock)} {product.unit || t('unidad')}
          </p>
          )}
          {form ? (
            <p className="text-xl font-extrabold tracking-tight text-gray-900" data-testid="card-form-price">
              {formatCurrency(form.salePrice)} <span className="text-xs font-semibold text-gray-400">/ {form.name}</span>
            </p>
          ) : isVariable ? (
            <span className="inline-flex rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-orange-700">
              {t('Precio variable')}
            </span>
          ) : (
            <p className="text-xl font-extrabold tracking-tight text-gray-900">{formatCurrency(product.salePrice)}</p>
          )}
          {/* Precio variable: se define para ESTA venta antes de agregar.
              Precio fijo: el botón cambia el precio del producto (ver arriba);
              el precio de una sola venta se ajusta en el carrito. */}
          {!inCart && !noStock && isVariable && !form && (
            <button type="button"
              onClick={() => { setPriceOpen((o) => !o); setPrice(null) }}
              className="mt-0.5 block text-[11px] font-semibold text-blue-600 hover:text-blue-700">
              {priceOpen ? t('dejar precio de lista') : t('Definir precio de venta')}
            </button>
          )}
          {!isVariable && canEditPrices && (
            <button type="button" data-testid="change-list-price"
              onClick={() => { setListEditOpen((o) => !o); setNewListPrice(null) }}
              className="mt-0.5 block text-[11px] font-semibold text-blue-600 hover:text-blue-700">
              {listEditOpen ? t('Cancelar') : t('Cambiar precio de venta')}
            </button>
          )}
        </div>

        {inCart ? (
          <button disabled className="flex items-center gap-1.5 rounded-xl border border-blue-300 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
            <Check size={12} />{t('En carrito')}
          </button>
        ) : noStock ? (
          <button disabled className="cursor-not-allowed rounded-xl bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-400">
            {t('Sin stock')}
          </button>
        ) : (
          <div className="flex w-full items-center gap-2 sm:w-auto sm:flex-shrink-0">
            <QuantityInput
              value={qty}
              onChange={setQty}
              unit={form ? form.name : product.unit || t('unidad')}
              max={quick ? undefined : maxInSaleUnit(stockHere, draft)}
              maxDecimals={3}
              className="min-w-0 flex-1 sm:w-32 sm:flex-none"
            />
            <button onClick={handleAdd} disabled={qtyInvalid}
              className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm shadow-blue-600/30 transition-all hover:bg-blue-700 active:scale-[0.95] disabled:cursor-not-allowed disabled:opacity-50">
              <Plus size={14} />{t('Agregar')}
            </button>
          </div>
        )}
      </div>

      {/* ¿De cuál? Solo si el stock del producto está repartido en grupos (lotes por parámetro). */}
      {buckets.length > 1 && !inCart && !noStock && (
        <div className="mt-2.5" data-testid="card-lot-picker">
          <p className="mb-1 text-xs font-semibold text-gray-500">{t('De cuál')}</p>
          <div className="flex flex-wrap gap-1.5" role="radiogroup">
            {buckets.map((b) => {
              const on = picked?.lotId === b.lotId
              return (
                <button key={b.lotId ?? 'loose'} type="button" role="radio" aria-checked={on} data-testid="card-lot-option"
                  onClick={() => { setLotPick(on ? undefined : b.lotId); setQty(1) }}
                  className={`rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors ${on ? 'border-violet-600 bg-violet-600 text-white' : 'border-gray-200 bg-white text-gray-700 hover:border-violet-300'}`}>
                  {b.label ?? t('Sin lote')} <span className={on ? 'text-violet-100' : 'text-gray-400'}>· {formatQty(b.quantity)}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* ¿Cómo lo lleva? Solo si el producto tiene formas de venta. */}
      {forms.length > 0 && !inCart && !noStock && (
        <SaleUnitPicker product={product} value={unitId} onChange={(id) => { setUnitId(id); setQty(1) }} className="mt-2.5" />
      )}

      {listEditOpen && !isVariable && (
        <div className="mt-2.5 border-t border-gray-100 pt-2.5">
          <div className="mb-2 flex gap-2 rounded-xl bg-amber-50 p-2.5 text-[11px] leading-snug text-amber-800 ring-1 ring-amber-200">
            <AlertTriangle size={14} className="mt-0.5 flex-shrink-0" />
            <p>
              <strong>{t('Cambia el precio del producto para siempre.')}</strong>{' '}
              {t('Todas las ventas desde ahora saldrán con el precio nuevo. Si solo quieres otro precio en esta venta, agrégalo y cámbialo en el carrito.')}
            </p>
          </div>
          <PriceInput
            label={t('Nuevo precio de venta')}
            value={newListPrice ?? listPrice}
            onChange={setNewListPrice}
            maxDecimals={6}
            autoFocus
          />
          <div className="mt-2 flex gap-2">
            <button type="button" onClick={() => { setListEditOpen(false); setNewListPrice(null) }}
              className="flex-1 rounded-xl border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50">
              {t('Cancelar')}
            </button>
            <button type="button" disabled={!newListValid} onClick={() => setConfirmList(true)}
              data-testid="save-list-price"
              className="flex-1 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">
              {t('Guardar precio nuevo')}
            </button>
          </div>
        </div>
      )}

      {/* Portal al <body>: dentro de la tarjeta el fixed quedaba atrapado en
          el contexto de apilado de la lista y el fondo oscuro no tapaba el
          carrito ni la barra superior (Frank, 25-sep). */}
      {confirmList && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl" role="dialog" aria-modal="true">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-orange-100">
                <Tag size={18} className="text-orange-600" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-bold text-gray-900">{t('¿Cambiar el precio de venta?')}</h3>
                <p className="mt-1 break-words text-sm font-semibold text-gray-700">{product.name}</p>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-center gap-3 rounded-xl bg-gray-50 p-3">
              <span className="text-base font-semibold text-gray-400 line-through">{formatCurrency(listPrice)}</span>
              <span className="text-gray-400">→</span>
              <span className="text-lg font-bold text-gray-900">{formatCurrency(Number(newListPrice))}</span>
            </div>
            {listWarnings.length > 0 && (
              <ul className="mt-3 space-y-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800" data-testid="list-price-warning">
                {listWarnings.map((w) => (
                  <li key={w.code} className="flex items-start gap-1.5">
                    <AlertTriangle size={13} className="mt-0.5 flex-shrink-0 text-amber-500" />
                    {w.code === 'BELOW_COST'
                      ? t('Queda por DEBAJO del costo: vendes a {price} y te cuesta {cost}.', { price: formatCurrency(w.newPrice), cost: formatCurrency(w.cost) })
                      : w.down
                        ? t('Baja un {pct} %: antes costaba {old} y ahora {price}.', { pct: w.pct, old: formatCurrency(w.oldPrice), price: formatCurrency(w.newPrice) })
                        : t('Sube un {pct} %: antes costaba {old} y ahora {price}.', { pct: w.pct, old: formatCurrency(w.oldPrice), price: formatCurrency(w.newPrice) })}
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-sm text-gray-500">
              {t('Desde ahora este producto se venderá a {price} en todas las ventas, las tuyas y las de tus vendedores. Las ventas ya hechas no cambian.', { price: formatCurrency(Number(newListPrice)) })}
            </p>
            <div className="mt-5 flex flex-col gap-2">
              <button type="button" onClick={saveListPrice} disabled={savingList} data-testid="confirm-list-price"
                className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60">
                {savingList && <Loader2 size={14} className="animate-spin" />}
                {t('Sí, cambiar el precio')}
              </button>
              <button type="button" onClick={() => setConfirmList(false)} disabled={savingList}
                className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50">
                {t('Cancelar')}
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )}

      {priceOpen && !inCart && !noStock && isVariable && !form && (
        <div className="mt-2.5 border-t border-gray-100 pt-2.5">
          <PriceInput
            label={isVariable ? t('Precio de venta de esta venta') : t('Nuevo precio de venta')}
            value={price ?? (isVariable ? null : Number(product.salePrice ?? 0))}
            onChange={setPrice}
            maxDecimals={6}
            autoFocus
          />
          {!isVariable && price != null && Number(price) < Number(product.salePrice ?? 0) - 0.0000005 && (
            <p className="mt-1 text-[11px] font-semibold text-red-600">
              {t('Por debajo del precio de venta ({list}): −{diff} por {unit}', { list: formatCurrency(product.salePrice), diff: formatCurrency(Number(product.salePrice) - Number(price)), unit: product.unit || t('unidad') })}
            </p>
          )}
        </div>
      )}
    </div>
  )
}

// ── CartItem ──────────────────────────────────────────────────────────────────

function CartItem({ item, canApplyDiscount, onQtyChange, onRemove, onPriceChange, onLotChange, onAddLine, canAddLine,
  onSaleUnitChange, onApplySuggestion, onAddFormLine, canAddFormLine, overStock, markParams = [], onToggleMark, invoiceMode = false, invoiceShort = null }) {
  const t = useT()
  const { product, quantity, unitPrice } = item
  const key = lineKey(item)
  const buckets = lotBuckets(product)
  const missingLot = lotMissing(item)
  // Con una forma de venta (ciento, caja…) la cantidad y el precio de la línea van en esa forma.
  const forms        = saleUnitsOf(product)
  const form         = saleUnitOf(item)
  const unitName     = unitNameOf(item, t('unidad'))
  const suggestion   = suggestSaleUnit(item)
  const isVariable   = isVariablePrice(item)
  const numericPrice = parseNumber(unitPrice)
  const subtotal     = round2((Number(quantity) || 0) * numericPrice)
  const listPrice    = listPriceOf(item)
  const isModified   = !isVariable && Math.abs(numericPrice - listPrice) > 0.0000005
  const isBelow      = !isVariable && numericPrice < listPrice - 0.0000005
  const variableMissing = isVariable && (unitPrice === '' || unitPrice == null || numericPrice <= 0)

  // Corregir una venta: un producto que ya no está en el catálogo no se puede mover; su línea se queda como se vendió.
  if (product.locked) {
    return (
      <div className="rounded-xl border border-gray-200 bg-gray-100/70 p-3" data-testid="locked-line">
        <p className="text-sm font-semibold leading-snug text-gray-700">{product.name}</p>
        <p className="mt-1 flex items-center justify-between text-sm text-gray-600">
          <span>{formatQty(quantity)} {unitName} × {formatCurrency(numericPrice)}</span>
          <span className="font-bold text-gray-900">{formatAmount(subtotal)}</span>
        </p>
        <p className="mt-1 text-[11px] text-gray-500">{t('Este producto ya no está en tu catálogo: la línea se queda como se vendió.')}</p>
      </div>
    )
  }

  // El precio de la línea lo puede tocar cualquier vendedor (William, 15-sep):
  // por debajo del precio de venta se avisa y queda marcado, nunca se impide.
  const priceInputDisabled = false

  return (
    <div className={`rounded-xl border p-3 ${
      variableMissing || missingLot
        ? 'border-orange-300 bg-orange-50/70 ring-1 ring-orange-200'
        : isBelow
          ? 'border-red-200 bg-red-50/60 ring-1 ring-red-100'
          : 'border-gray-100 bg-gray-50/60'
    }`} data-below-list={isBelow || undefined}>
      <div className="flex items-start justify-between gap-2">
        <p className="flex-1 text-sm font-semibold leading-snug text-gray-900">{product.name}</p>
        <button onClick={() => onRemove(key)} aria-label={t('Quitar')}
          className="flex-shrink-0 rounded-lg p-1 text-gray-400 transition-colors hover:bg-gray-200 hover:text-gray-700">
          <X size={13} />
        </button>
      </div>

      {/* William (30-nov-2026): «Comisión socio» y demás Sí/No que se marcan en cada venta. Sale como lo tenga el
          producto; el vendedor lo cambia en esta línea sin tocar el producto. */}
      {markParams.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5" data-testid="sale-line-marks">
          {markParams.map((p) => {
            const on = lineMarks(item, markParams).includes(p.id)
            return (
              <button key={p.id} type="button" role="switch" aria-checked={on} onClick={() => onToggleMark(key, p.id, !on)}
                data-testid="sale-line-mark"
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                  on ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-gray-300 bg-white text-gray-500 hover:bg-gray-50'}`}>
                <span className={`relative inline-block h-3.5 w-6 rounded-full transition-colors ${on ? 'bg-white/40' : 'bg-gray-200'}`}>
                  <span className={`absolute top-0.5 h-2.5 w-2.5 rounded-full transition-all ${on ? 'left-3 bg-white' : 'left-0.5 bg-gray-400'}`} />
                </span>
                {p.name}: {on ? t('Sí') : t('No')}
              </button>
            )
          })}
        </div>
      )}

      {/* Frank, 7-nov-2026: al vender se dice si es del lote o no. Mismo precio; lo que cambia es de dónde sale. */}
      {buckets.length > 0 && (
        <div className="mt-2" data-testid="sale-lot-picker">
          <p className={`mb-1 text-xs font-semibold ${missingLot ? 'text-orange-700' : 'text-gray-500'}`}>
            {missingLot ? t('¿De cuál le das? Elige uno') : t('De cuál')}
          </p>
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={t('De cuál')}>
            {buckets.map((b) => {
              const on = item.lotId === b.lotId
              return (
                <button key={b.lotId ?? 'loose'} type="button" role="radio" aria-checked={on} onClick={() => onLotChange(key, b.lotId)} data-testid="sale-lot-option"
                  className={`rounded-lg border px-2.5 py-1.5 text-left text-xs font-semibold transition-colors ${on ? 'border-violet-600 bg-violet-600 text-white' : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'}`}>
                  {b.label ?? t('Sin lote')} <span className={on ? 'text-violet-100' : 'text-gray-400'}>· {formatQty(b.quantity)}</span>
                </button>
              )
            })}
          </div>
          {canAddLine && !missingLot && (
            <button type="button" onClick={() => onAddLine(product)} data-testid="sale-lot-add-line" className="mt-1.5 text-xs font-semibold text-blue-600 hover:underline">
              {t('+ Lleva también del otro')}
            </button>
          )}
        </div>
      )}

      {forms.length > 0 && (
        <SaleUnitPicker product={product} value={item.saleUnitId ?? null} onChange={(id) => onSaleUnitChange(key, id)} className="mt-2" />
      )}

      <div className="mt-2.5 flex items-end justify-between gap-2">
        <QuantityInput
          value={quantity}
          onChange={(v) => onQtyChange(key, v)}
          unit={unitName}
          max={product.quickCreated ? undefined : maxInSaleUnit(availableFor(item), item)}
          maxDecimals={3}
          className="w-36"
          label={t('Cantidad')}
        />
        <p className="pb-2 text-sm font-bold text-gray-900">{formatAmount(subtotal)}</p>
      </div>
      {form && (
        <p className="mt-1 text-[11px] text-gray-500" data-testid="sale-form-equals">
          {t('= {n} {unit} del stock', { n: formatQty(baseQuantity(item)), unit: product.unit || t('unidad') })}
        </p>
      )}
      {overStock && (
        <p className="mt-1 text-[11px] font-semibold text-red-600" data-testid="sale-form-overstock">
          {t('Entre todas las líneas de este producto pides más de lo que hay ({n} {unit}).', { n: formatQty(availableFor(item)), unit: product.unit || t('unidad') })}
        </p>
      )}
      {/* Venta que se factura: cuánto hay con factura de este producto, y en rojo si no alcanza. */}
      {invoiceMode && product.invoiceStock != null && (
        <p className={`mt-1 text-[11px] font-semibold ${invoiceShort ? 'text-red-600' : 'text-sky-700'}`} data-testid="sale-invoice-stock">
          {invoiceShort
            ? t('Solo tienes {n} {unit} con factura: no alcanza para facturar {q}.', { n: formatQty(invoiceShort.available), unit: product.unit || t('unidad'), q: formatQty(invoiceShort.needed) })
            : t('Con factura: {n} {unit}', { n: formatQty(product.invoiceStock), unit: product.unit || t('unidad') })}
        </p>
      )}
      {/* William escribió 100 esperando el precio del ciento: se le ofrece, y lo acepta con un toque. */}
      {suggestion && (
        <button type="button" onClick={() => onApplySuggestion(key)} data-testid="sale-form-suggestion"
          className="mt-2 flex w-full items-center justify-between gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-2 text-left text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100">
          <span>{t('¿Es {count} {name}? Sale a {total}', { count: formatQty(suggestion.count), name: suggestion.saleUnit.name, total: formatAmount(suggestion.total) })}</span>
          <span className="flex-shrink-0 rounded-md bg-emerald-600 px-2 py-1 text-[11px] text-white">{t('Cambiar')}</span>
        </button>
      )}
      {canAddFormLine && (
        <button type="button" onClick={() => onAddFormLine(item)} data-testid="sale-form-add-line" className="mt-1.5 text-xs font-semibold text-blue-600 hover:underline">
          {t('+ Lleva también de otra forma')}
        </button>
      )}

      <div className="mt-2">
        <PriceInput
          value={isVariable && (unitPrice === '' || unitPrice == null) ? null : numericPrice}
          onChange={(v) => onPriceChange(key, v)}
          disabled={priceInputDisabled}
          maxDecimals={6}
          autoFocus={isVariable && variableMissing}
          placeholderWhole={isVariable ? t('Definir') : '0'}
          placeholderDecimals={isVariable ? '00' : '00'}
        />
        {isVariable ? (
          variableMissing ? (
            <p className="mt-1 text-[11px] font-medium text-orange-700">
              {t('Este producto tiene precio variable — definir antes de cobrar')}
            </p>
          ) : (
            <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-orange-700">
              <Tag size={10} />{t('Precio definido en la venta')}
            </span>
          )
        ) : isBelow ? (
          <p className="mt-1.5 text-[11px] font-semibold text-red-600">
            <TrendingDown size={11} className="-mt-0.5 mr-1 inline" />
            {t('Por debajo del precio de venta ({list}): −{diff} por {unit}', { list: formatCurrency(listPrice), diff: formatCurrency(listPrice - numericPrice), unit: unitName })}
            {Number(quantity) > 1 && ` · ${t('−{total} en la línea', { total: formatAmount((listPrice - numericPrice) * Number(quantity)) })}`}
          </p>
        ) : isModified ? (
          <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-orange-700">
            <Tag size={10} />{t('Precio modificado')}
          </span>
        ) : null}
      </div>
    </div>
  )
}

// ── DiscountSection ───────────────────────────────────────────────────────────

function DiscountSection({ subtotal, discountType, setDiscountType, discountValue, setDiscountValue }) {
  const t = useT()
  const numericValue   = parseNumber(discountValue)
  const discountAmount = discountType === 'PERCENTAGE'
    ? Math.min(subtotal, subtotal * Math.min(numericValue, 100) / 100)
    : Math.min(subtotal, numericValue)

  const safeAmount = Number.isFinite(discountAmount) && discountAmount > 0 ? discountAmount : 0

  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
      <h3 className="mb-3 text-sm font-bold text-gray-900">{t('Descuento total')}</h3>

      <div className="mb-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setDiscountType('PERCENTAGE')}
          className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
            discountType === 'PERCENTAGE'
              ? 'border-blue-600 bg-blue-50 text-blue-700'
              : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
          }`}
        >
          % {t('Porcentaje')}
        </button>
        <button
          type="button"
          onClick={() => setDiscountType('FIXED_AMOUNT')}
          className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
            discountType === 'FIXED_AMOUNT'
              ? 'border-blue-600 bg-blue-50 text-blue-700'
              : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
          }`}
        >
          {t('Monto fijo')}
        </button>
      </div>

      <div className="relative">
        <input
          type="number"
          inputMode="decimal"
          step="0.01"
          min="0"
          max={discountType === 'PERCENTAGE' ? 100 : subtotal || undefined}
          value={discountValue}
          onChange={(e) => setDiscountValue(e.target.value)}
          placeholder={discountType === 'PERCENTAGE' ? '0' : '0.00'}
          className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 pr-10 text-sm text-gray-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
        />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-gray-400">
          {discountType === 'PERCENTAGE' ? '%' : currencySymbol()}
        </span>
      </div>

      {safeAmount > 0 && (
        <div className="mt-3 space-y-1 border-t border-gray-100 pt-3 text-sm">
          <div className="flex items-center justify-between text-gray-500">
            <span>{t('Subtotal')}</span>
            <span>{formatAmount(subtotal)}</span>
          </div>
          <div className="flex items-center justify-between text-orange-600">
            <span>
              {t('Descuento')}{discountType === 'PERCENTAGE' ? ` (${numericValue}%)` : ''}
            </span>
            <span>−{formatAmount(safeAmount)}</span>
          </div>
        </div>
      )}
    </div>
  )
}

// ── CustomerSection — cliente de la venta (opcional) + vender al fiado ────────
// Tarea 250 (William): cualquier venta puede llevar cliente, sin obligar a
// nadie. Si el cajero no toca nada, se vende como siempre; si lo elige, el
// negocio sabe quién compró qué y cuándo (ficha, ranking, inactivos). El fiado
// vive dentro de la misma tarjeta: el cliente es el mismo, no se pregunta dos veces.

function CustomerSection({ customer, onSelectCustomer, creditEnabled, onToggleCredit, canSellOnCredit, total }) {
  const t = useT()
  const [picking, setPicking] = useState(false)
  const debt   = customer ? Number(customer.currentDebt ?? 0) : 0
  const limit  = customer && customer.creditLimit != null ? Number(customer.creditLimit) : null
  const noCredit  = customer && (limit == null || limit <= 0)
  const projected = debt + total
  const exceeds   = limit != null && limit > 0 && projected > limit

  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-sm font-bold text-gray-900">
          <User size={14} className="text-blue-600" />
          {t('Cliente')}
          <span className="text-xs font-normal text-gray-400">{t('(opcional)')}</span>
        </span>
        {!customer && (
          <button
            type="button"
            onClick={() => setPicking(true)}
            className="flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-100"
          >
            <Plus size={13} /> {t('Asociar cliente')}
          </button>
        )}
      </div>

      {customer ? (
        <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-blue-300 bg-blue-50 px-3 py-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-blue-900">{customer.name}</p>
            <p className="truncate text-xs text-blue-700">
              {[customer.documentId, formatPhoneDisplay(customer.phone)].filter(Boolean).join(' · ') || t('Cliente seleccionado')}
            </p>
          </div>
          <div className="flex flex-shrink-0 items-center gap-1">
            <button type="button" onClick={() => setPicking(true)}
              className="rounded-lg px-2 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100">{t('Cambiar')}</button>
            <button type="button" onClick={() => { onSelectCustomer(null); onToggleCredit(false) }} aria-label={t('Quitar')}
              className="rounded-lg p-1 text-blue-700 hover:bg-blue-100"><X size={14} /></button>
          </div>
        </div>
      ) : (
        <p className="mt-2 text-xs text-gray-400">
          {t('Si lo asocias, sabrás qué compra, cada cuánto vuelve y quiénes son tus mejores clientes.')}
        </p>
      )}
      <CustomerSelectModal
        open={picking}
        onClose={() => setPicking(false)}
        onSelect={onSelectCustomer}
        title={creditEnabled ? undefined : t('¿Quién compra?')}
        showDebt={creditEnabled}
      />

      {canSellOnCredit && (
        <div className="mt-3 border-t border-gray-100 pt-3">
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <span className="text-sm font-semibold text-gray-800">{t('Vender al fiado')}</span>
            <span className={`relative inline-flex h-6 w-11 flex-shrink-0 rounded-full transition-colors ${creditEnabled ? 'bg-blue-600' : 'bg-gray-200'}`}>
              <input type="checkbox" checked={creditEnabled} onChange={(e) => onToggleCredit(e.target.checked)} className="sr-only" />
              <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 mt-0.5 ${creditEnabled ? 'translate-x-5' : 'translate-x-0.5'}`} />
            </span>
          </label>

          {creditEnabled && (
            <div className="mt-3 space-y-3">
              {!customer && (
                <button
                  type="button"
                  onClick={() => setPicking(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-blue-300 bg-blue-50/50 px-3 py-3 text-sm font-semibold text-blue-700 transition-colors hover:bg-blue-50"
                >
                  <User size={15} /> {t('Elegir cliente')}
                </button>
              )}

              {customer && (
                <>
                  {noCredit ? (
                    <p className="rounded-xl bg-orange-50 px-3 py-2 text-xs text-orange-700 ring-1 ring-orange-100">
                      {t('Este cliente no tiene crédito habilitado. Editá su ficha para habilitarlo o vendé al contado.')}
                    </p>
                  ) : (
                    <div className="space-y-1 rounded-xl border border-gray-100 bg-gray-50 px-3 py-2 text-xs">
                      <div className="flex items-center justify-between text-gray-500">
                        <span>{t('Deuda actual')}</span>
                        <span className="font-mono">{formatPrice(debt)}</span>
                      </div>
                      <div className="flex items-center justify-between text-gray-500">
                        <span>{t('Límite')}</span>
                        <span className="font-mono">{formatPrice(limit)}</span>
                      </div>
                      <div className="flex items-center justify-between font-semibold text-gray-900">
                        <span>{t('Después de esta venta')}</span>
                        <span className="font-mono">{formatPrice(projected)}</span>
                      </div>
                    </div>
                  )}

                  {exceeds && (
                    <p className="flex items-start gap-2 rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 ring-1 ring-red-100">
                      <AlertTriangle size={13} className="mt-0.5 flex-shrink-0" />
                      {t('Esta venta dejaría al cliente con {debt} de deuda, excediendo su límite de {limit}. Podés continuar igual.', { debt: formatPrice(projected), limit: formatPrice(limit) })}
                    </p>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ── Borrador de venta ─────────────────────────────────────────────────────────
// La venta en curso se guarda en localStorage (por usuario): el cajero puede ir
// a Productos o Reportes a mitad de venta, volver, y seguir donde estaba.
// Sobrevive también a un refresh. Se limpia al cobrar o al descartarla.

const saleDraftKey = (userId) => `eazystock_sale_draft_${userId || 'anon'}`


function loadSaleDraft(userId) {
  try {
    const d = JSON.parse(localStorage.getItem(saleDraftKey(userId)))
    return Array.isArray(d?.cart) && d.cart.length > 0 ? d : null
  } catch { return null }
}

// ── Page ──────────────────────────────────────────────────────────────────────

/**
 * `correction` = { sale, check, cart }: la misma pantalla en modo «Corregir venta» (William, 2-dic-2026). Arranca con
 * la venta ya hecha en el carrito; no hay borrador, cliente ni medio de pago que elegir, y al guardar se confirma el
 * resumen de cambios y cómo se arregla la diferencia de dinero.
 */
export default function NewSalePage({ correction = null }) {
  const navigate      = useNavigate()
  const t             = useT()
  const { user, can } = useAuth()
  const canApplyDiscount = can('canApplyDiscount')
  const canEditPrices    = can('canEditPrices')
  const canSellOnCredit  = can('canSellOnCredit')

  const createSale    = useCreateSale()
  const correctSale   = useCorrectSaleLines()
  const fixing        = correction?.sale ?? null
  const diffMethod    = useDifferenceMethod(fixing)
  const [confirming, setConfirming]     = useState(false)
  const [fixNotes, setFixNotes]         = useState('')
  // El producto con el stock de hoy MÁS lo que esta venta ya se llevó: así los topes valen al corregir.
  const fixProducts = correction ? Object.fromEntries(correction.cart.map((l) => [l.product.id, l.product])) : {}
  const qc            = useQueryClient()
  const cartRef       = useRef(null)
  const scanLockRef   = useRef(false)
  const cartStateRef  = useRef([])

  const [search, setSearch]               = useState('')
  const debouncedSearch                   = useDebounce(search, 400)
  // Crear al vuelo (20-oct): { name, barcode } abre el modal; null = cerrado.
  const [quickOpen, setQuickOpen]         = useState(null)
  const canRegisterSale  = can('canRegisterSale')
  const [cart, setCart]                   = useState(() => correction?.cart ?? [])
  const [notes, setNotes]                 = useState('')
  const [discountType, setDiscountType]   = useState(fixing?.discountType ?? 'PERCENTAGE')
  const [discountValue, setDiscountValue] = useState(fixing?.discountValue != null ? String(Number(fixing.discountValue)) : '')
  const [onCredit, setOnCredit]           = useState(false)
  const [customer, setCustomer]           = useState(null)
  // Facturar la venta (William, 9-dic-2026): cada producto sale también de su stock con factura.
  const location = useLocation()
  const [withInvoice, setWithInvoice]     = useState(() => !correction && !!location.state?.invoiceProducts?.length)
  const [invoiceNumber, setInvoiceNumber] = useState('')
  // Cómo pagó (William): se guarda con la venta y sale como burbuja en el
  // historial. Multi-país (24-oct-2026): los botones son los medios de pago
  // ACTIVOS del negocio, en el orden del dueño (Ajustes › Medios de pago); ya
  // no hay «Otro…» de texto libre ni chips en localStorage. `payKey` = id del
  // medio (o «name:…» si el API es viejo y se usa el respaldo del país).
  const paymentMethodsQuery = usePaymentMethods()
  const payMethods = paymentMethodsQuery.data?.length
    ? paymentMethodsQuery.data.filter((m) => m.active !== false)
    : (paymentMethodsQuery.isError ? fallbackPaymentMethods() : [])
  const [payKey, setPayKey]               = useState(null)
  const defaultPay = payMethods.find((m) => m.cash) ?? payMethods[0] ?? null
  const chosenMethod = payMethods.find((m) => methodKey(m) === payKey) ?? defaultPay
  // null = cerrado; string (incluso vacío) = abierto con ese nombre prellenado.
  const [pendingLeave, setPendingLeave]       = useState(false)
  // Venta que nace de una cotización del historial: al cobrar se enlaza y la
  // cotización pasa a «Vendida». { id, number } o null.
  const [fromQuote, setFromQuote]             = useState(null)

  useEffect(() => { cartStateRef.current = cart }, [cart])

  // Restaurar el borrador al entrar (una sola vez, cuando ya sabemos quién es).
  const draftRestoredRef = useRef(false)
  useEffect(() => {
    if (correction || !user?.id || draftRestoredRef.current) return
    draftRestoredRef.current = true
    const d = loadSaleDraft(user.id)
    if (!d) return
    setCart(d.cart)
    setNotes(d.notes ?? '')
    setDiscountType(d.discountType ?? 'PERCENTAGE')
    setDiscountValue(d.discountValue ?? '')
    setOnCredit(!!d.onCredit)
    setCustomer(d.customer ?? null)
    // Borradores de antes guardaban el nombre (payMethod): se busca por nombre al cobrar.
    setPayKey(d.payKey ?? (d.payMethod && d.payMethod !== '__otro__' ? `name:${d.payMethod}` : null))
    setFromQuote(d.fromQuote ?? null)
    if (d.withInvoice) setWithInvoice(true)
    setInvoiceNumber(d.invoiceNumber ?? '')
    if (d.fromQuote?.number) {
      toast.info(t('Venta armada desde la cotización N.º {n} ({c} producto(s)) — revisa cantidades y cobra', { n: d.fromQuote.number, c: d.cart.length }))
    } else {
      toast.info(t('Se restauró tu venta en curso ({n} producto(s))', { n: d.cart.length }))
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id])

  // Desde «Stock con factura» › «Facturar seleccionados»: esos productos entran al carrito (sin repetir los que
  // ya estaban en el borrador) y la venta nace marcada para facturar.
  const invoicePreloadRef = useRef(false)
  useEffect(() => {
    const ids = location.state?.invoiceProducts
    if (correction || !user?.id || !draftRestoredRef.current || invoicePreloadRef.current || !ids?.length) return
    invoicePreloadRef.current = true
    // Sin cancelar al cambiar location.state: lo limpiamos nosotros mismos justo abajo.
    Promise.allSettled(ids.map((id) => productsApi.getById(id).then((r) => r.data.data))).then((results) => {
      const products = results.filter((r) => r.status === 'fulfilled' && r.value).map((r) => r.value)
      setCart((prev) => {
        const have = new Set(prev.map((i) => i.product.id))
        const fresh = products.filter((p) => !have.has(p.id)).map((p) => ({
          product: p, quantity: 1, lotId: defaultLot(p), saleUnitId: null, unitPrice: startingPrice(p, null),
        }))
        return [...prev, ...fresh]
      })
      setWithInvoice(true)
      if (products.length > 0) toast.info(t('{n} producto(s) listos para facturar: pon las cantidades y cobra', { n: products.length }))
    })
    navigate(location.pathname, { replace: true, state: null })   // al recargar no se vuelven a añadir
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, location.state])

  // Desde el chat con Estoky («venta preparada»): esos renglones entran al carrito con su cantidad (y el precio que
  // se dijo, si se dijo). Lo que ya estaba en el carrito no se toca. Aquí se revisa y se cobra como cualquier venta.
  const estokyNonceRef = useRef(null)
  useEffect(() => {
    const lines = location.state?.estokyCart
    const nonce = location.state?.estokyNonce
    if (correction || !user?.id || !draftRestoredRef.current || !lines?.length || estokyNonceRef.current === nonce) return
    estokyNonceRef.current = nonce
    Promise.allSettled(lines.map((l) => productsApi.getById(l.productId).then((r) => ({ product: r.data.data, line: l })))).then((results) => {
      const ok = results.filter((r) => r.status === 'fulfilled' && r.value.product).map((r) => r.value)
      setCart((prev) => {
        const have = new Set(prev.map((i) => i.product.id))
        const fresh = ok.filter(({ product }) => !have.has(product.id)).map(({ product, line }) => ({
          product, quantity: Number(line.quantity) > 0 ? Number(line.quantity) : 1, lotId: defaultLot(product), saleUnitId: null,
          unitPrice: line.price != null && Number(line.price) > 0 ? Number(line.price) : startingPrice(product, null),
        }))
        return [...prev, ...fresh]
      })
      if (ok.length > 0) toast.info(t('Estoky dejó {n} producto(s) en la venta: revísala y cobra', { n: ok.length }))
    })
    navigate(location.pathname, { replace: true, state: null })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, location.state])

  // Autosave del borrador en cada cambio; carrito vacío = no hay venta que guardar.
  useEffect(() => {
    if (correction || !user?.id || !draftRestoredRef.current) return
    if (cart.length === 0) { localStorage.removeItem(saleDraftKey(user.id)); return }
    localStorage.setItem(saleDraftKey(user.id), JSON.stringify({
      cart, notes, discountType, discountValue, onCredit, customer, payKey, fromQuote, withInvoice, invoiceNumber, savedAt: Date.now(),
    }))
  }, [cart, notes, discountType, discountValue, onCredit, customer, payKey, fromQuote, withInvoice, invoiceNumber, user?.id, correction])

  const discardDraft = () => {
    if (user?.id) localStorage.removeItem(saleDraftKey(user.id))
  }

  // Salir de la venta: si hay productos cargados, preguntar qué hacer con ella.
  const requestLeave = () => {
    if (correction) {
      if (!fixDirty || window.confirm(t('¿Salir sin guardar la corrección? La venta se queda como estaba.'))) navigate('/sales')
      return
    }
    if (cart.length > 0) setPendingLeave(true)
    else navigate('/sales')
  }

  // Scroll infinito: el cajero ve TODOS los matches ("silicona" = 35 en
  // Ferrefano) bajando en la lista, sin tope ni paginación.
  const productSearch = useProductSearch(debouncedSearch)
  // Sí/No que se marcan en cada venta (Comisión socio): cada línea del carrito trae su interruptor.
  const { data: allParams } = useParameters(adminBizParam(user))
  const markParams = activeSaleMarkParams(allParams)
  const { items: searchResults, isLoading: loadingProducts } = productSearch
  const cartIds       = new Set(cart.map((i) => i.product.id))

  // La tarjeta puede mandar cantidad y precio ya decididos; el escáner usa
  // los defaults (1 unidad, precio de lista).
  const addToCart = (product, quantity = 1, priceOverride = null, saleUnitId = null, lotId = undefined) => {
    setCart((prev) => [
      ...prev,
      {
        product: fixProducts[product.id] ?? product,
        quantity,
        lotId: lotId !== undefined ? lotId : defaultLot(fixProducts[product.id] ?? product),
        // Forma de venta (ciento, caja…): la cantidad y el precio de la línea van en esa forma. null = por unidad.
        saleUnitId,
        // Precio variable arranca vacío para forzar al cajero a definirlo
        unitPrice: priceOverride != null ? priceOverride : startingPrice(product, saleUnitId),
      },
    ])
  }
  // Cambiar la forma de una línea; si ya hay otra línea igual (mismo producto, lote y forma), se queda esa.
  const changeSaleUnit = (key, saleUnitId) => setCart((prev) => {
    const line = prev.find((i) => lineKey(i) === key)
    if (!line) return prev
    const moved = withSaleUnit(line, saleUnitId)
    if (prev.some((i) => i !== line && lineKey(i) === lineKey(moved))) return prev.filter((i) => i !== line)
    return prev.map((i) => (i === line ? moved : i))
  })
  // «¿Es 1 ciento?»: la línea por unidad pasa a la forma sugerida (o se suma a la que ya hay de esa forma).
  const acceptSuggestion = (key) => setCart((prev) => {
    const line = prev.find((i) => lineKey(i) === key)
    const suggestion = line && suggestSaleUnit(line)
    if (!suggestion) return prev
    const moved = applySuggestion(line, suggestion)
    const target = prev.find((i) => i !== line && lineKey(i) === lineKey(moved))
    if (!target) return prev.map((i) => (i === line ? moved : i))
    return prev.filter((i) => i !== line).map((i) => (i === target ? { ...i, quantity: (Number(i.quantity) || 0) + suggestion.count } : i))
  })
  // Formas del producto que aún no tienen línea en ese lote: 1 caja y además 30 sueltos.
  const freeForms = (item) => [null, ...saleUnitsOf(item.product).map((u) => u.id)]
    .filter((id) => !cart.some((c) => stockKey(c) === stockKey(item) && (c.saleUnitId ?? null) === id))
  const addFormLine = (item) => {
    const [saleUnitId] = freeForms(item)
    if (saleUnitId === undefined) return
    setCart((prev) => [...prev, { product: item.product, quantity: 1, lotId: item.lotId, saleUnitId, unitPrice: startingPrice(item.product, saleUnitId) }])
  }
  // Precio del producto cambiado desde su tarjeta: se refresca la búsqueda y,
  // si ya estaba en el carrito a precio de lista, la línea pasa al precio nuevo
  // (si el cajero le había puesto otro precio a mano, se respeta el suyo).
  const onSalePriceSaved = (updated) => {
    setCart((prev) => prev.map((i) => {
      if (i.product.id !== updated.id) return i
      // Una línea por ciento o por caja tiene su propio precio: el de la unidad no la toca.
      if (saleUnitOf(i)) return { ...i, product: { ...i.product, salePrice: updated.salePrice } }
      const wasList = Math.abs(parseNumber(i.unitPrice) - Number(i.product.salePrice ?? 0)) <= 0.0000005
      return { ...i, product: { ...i.product, salePrice: updated.salePrice },
        unitPrice: wasList ? Number(updated.salePrice) : i.unitPrice }
    }))
    qc.invalidateQueries({ queryKey: [PRODUCTS_KEY] })
  }
  // Las líneas se identifican por producto + lote: el mismo producto puede ir en dos, una por lote.
  const removeFromCart = (key) => setCart((prev) => prev.filter((i) => lineKey(i) !== key))
  const changeMark = (key, paramId, on) => setCart((prev) => prev.map((i) => (lineKey(i) === key ? toggleMark(i, markParams, paramId, on) : i)))
  const changeLot = (key, lotId) => setCart((prev) => changeLineLot(prev, key, lotId))
  const addLotLine = (product) => setCart((prev) => [...prev, {
    product, quantity: 1, lotId: undefined,
    unitPrice: product.priceIsVariable ? '' : Number(product.salePrice ?? 0),
  }])
  // Cantidad escribible directa (incl. decimales para productos divisibles).
  const changeQty = (key, value) => setCart((prev) =>
    prev.map((i) => lineKey(i) === key ? { ...i, quantity: value } : i))
  // Al re-escanear un producto ya en el carrito: suma 1 a su primera línea (tope = lo disponible en ella).
  const bumpQty = (id) => setCart((prev) => {
    const first = prev.find((i) => i.product.id === id)
    return prev.map((i) => i === first
      ? { ...i, quantity: i.product.quickCreated ? (Number(i.quantity) || 0) + 1 : Math.min((Number(i.quantity) || 0) + 1, maxInSaleUnit(availableFor(i), i)) }
      : i)
  })
  const changePrice = (key, raw) => setCart((prev) =>
    prev.map((i) => lineKey(i) === key ? { ...i, unitPrice: raw } : i))

  const scanCode = async (code) => {
    if (scanLockRef.current) return
    scanLockRef.current = true
    try {
      const product = (await productsApi.scanCode(code)).data.data
      if (!product) {
        // Código desconocido: crearlo al vuelo con el código ya puesto (20-oct).
        if (canRegisterSale) setQuickOpen({ name: '', barcode: code })
        else toast.error(t('Producto no encontrado'))
        return
      }
      if (product.currentStock === 0 && !product.quickCreated) { toast.warning(t('Sin stock disponible')); return }
      if (cartStateRef.current.some((i) => i.product.id === product.id)) {
        bumpQty(product.id)
        toast.info(t('Cantidad actualizada'))
        return
      }
      addToCart(product)
      toast.success(product.name)
    } catch {
      if (canRegisterSale) setQuickOpen({ name: '', barcode: code })
      else toast.error(t('Producto no encontrado'))
    } finally {
      scanLockRef.current = false
    }
  }

  // ── live totals ───────────────────────────────────────────────────────────
  // cada línea redondeada a centavos ANTES de sumar — igual que el servidor —
  // para que las líneas que se ven sumen exactamente el total que se cobra
  const subtotal = round2(cart.reduce(
    (sum, i) => sum + round2(i.quantity * parseNumber(i.unitPrice)),
    0,
  ))
  // Al corregir, el descuento que ya tenía la venta se respeta aunque quien corrige no pueda poner descuentos.
  const numericDiscount = canApplyDiscount || correction ? parseNumber(discountValue) : 0
  const discountAmount  = numericDiscount <= 0
    ? 0
    : discountType === 'PERCENTAGE'
      ? Math.min(subtotal, subtotal * Math.min(numericDiscount, 100) / 100)
      : Math.min(subtotal, numericDiscount)
  const total = round2(Math.max(0, subtotal - discountAmount))

  // Líneas vendidas por debajo del precio de venta: se avisa (no se bloquea)
  const belowLines = cart.filter((i) => !isVariablePrice(i)
    && parseNumber(i.unitPrice) < listPriceOf(i) - 0.0000005)
  const belowAmount = belowLines.reduce(
    (sum, i) => sum + (listPriceOf(i) - parseNumber(i.unitPrice)) * (Number(i.quantity) || 0), 0)

  const isFiado = canSellOnCredit && onCredit
  const fiadoMissingCustomer = isFiado && !customer
  const fiadoCustomerNoCredit = isFiado && customer && (
    customer.creditLimit == null || Number(customer.creditLimit) <= 0
  )

  // Productos variables sin precio definido — bloquean la confirmación
  const variableWithoutPrice = cart.filter((i) =>
    isVariablePrice(i) && parseNumber(i.unitPrice) <= 0,
  )
  const hasVariableWithoutPrice = variableWithoutPrice.length > 0

  // Cantidades inválidas: vacías/0, sobre stock, o con decimales en productos por unidad.
  // Suelto y por ciento gastan del mismo stock: se suma lo de todas las líneas del producto (y lote).
  const overStock = overStockLines(cart, availableFor, stockKey)
  const invalidQtyItem = cart.find((i) => {
    const q = Number(i.quantity)
    if (!Number.isFinite(q) || !quantityIsValid(i)) return true
    return overStock.includes(i)
  })

  const lotMissingItem = cart.find(lotMissing)

  // Venta que se factura: productos que no alcanzan con factura (las líneas del mismo producto se suman).
  const invoiceShort = withInvoice && !correction ? invoiceShortages(cart, baseQuantity) : []
  const invoiceShortOf = (item) => invoiceShort.find((s) => s.product.id === item.product.id) ?? null

  // ── Corregir venta: qué cambió y cuánto ───────────────────────────────────
  const fixChanges = correction ? correctionChanges(fixing, cart, {
    unitNameOf: (l) => unitNameOf(l, t('unidad')),
    lotLabelOf: (l) => lotBuckets(l.product).find((b) => b.lotId === l.lotId)?.label ?? null,
  }) : []
  const fixDiscountChanged = !!correction && discountChanged(fixing, discountType, discountValue)
  const fixDirty = fixChanges.length > 0 || fixDiscountChanged
  const fixDiff = correction ? round2(total - Number(fixing.total)) : 0
  const discountLabel = (type, value, amount) => (!(amount > 0) ? t('sin descuento')
    : type === 'PERCENTAGE' ? `${Number(value)} % (−${formatAmount(amount)})` : `${t('Monto fijo')} −${formatAmount(amount)}`)
  const saveCorrection = () => correctSale.mutate({
    saleId: fixing.id,
    data: {
      items: correctionLines(cart, (l) => (markParams.length > 0 ? lineMarks(l, markParams) : undefined)),
      ...(discountAmount > 0 && { discountType, discountValue: numericDiscount }),
      expectedTotal: total,
      currentTotal: Number(fixing.total),
      ...(fixNotes.trim() && { notes: fixNotes.trim() }),
      ...settlementPayload(fixing, fixDiff, diffMethod),
    },
  }, {
    onSuccess: () => { toast.success(t('Venta corregida: ahora es de {total}', { total: formatAmount(total) })); navigate(`/sales?sale=${fixing.id}`) },
  })

  const handleSubmit = async () => {
    if (cart.length === 0) return
    if (lotMissingItem) {
      toast.error(t('Elige de cuál das en «{name}»', { name: lotMissingItem.product.name }))
      return
    }
    if (hasVariableWithoutPrice) {
      toast.error(t('Definí el precio de los productos variables antes de cobrar'))
      return
    }
    if (invalidQtyItem) {
      toast.error(t('Revisá la cantidad de "{name}"', { name: invalidQtyItem.product.name }))
      return
    }
    if (fiadoMissingCustomer) {
      toast.error(t('Seleccioná un cliente para la venta al fiado'))
      return
    }
    if (invoiceShort.length > 0) {
      toast.error(t('«{name}» no alcanza con factura: baja la cantidad o quita «Facturar esta venta»', { name: invoiceShort[0].product.name }))
      return
    }
    if (fiadoCustomerNoCredit) {
      toast.error(t('El cliente no tiene crédito habilitado'))
      return
    }
    if (correction) {
      const gone = lineWithGoneUnit(cart)
      if (gone) {
        toast.error(t('«{name}»: esa forma de venta ya no existe. Elige otra.', { name: gone.product.name }))
        return
      }
      correctSale.reset()
      setConfirming(true)
      return
    }
    try {
      const items = cart.map((i) => {
        const enteredPrice = parseNumber(i.unitPrice)
        const original     = listPriceOf(i)
        // Para precio variable, el override SIEMPRE viaja — es el único precio.
        // Para precio fijo, si el cajero lo cambió (cualquier vendedor puede;
        // por debajo del precio de venta se avisa y queda marcado).
        const overrideUsed = isVariablePrice(i)
          || Math.abs(enteredPrice - original) > 0.0001
        return {
          productId: i.product.id,
          // Con forma de venta, cantidad y precio viajan en esa forma (2 cientos a 12): el API baja el stock en unidades.
          quantity: i.quantity,
          ...saleUnitField(i),
          ...(i.lotId && { lotId: i.lotId }),
          ...(overrideUsed && { unitPriceOverride: enteredPrice }),
          ...marksField(i, markParams),
        }
      })

      const includeTotalDiscount = canApplyDiscount && numericDiscount > 0
      // Medio elegido; un borrador viejo con el nombre se casa con el medio de ese nombre.
      const pay = payKey?.startsWith('name:')
        ? (payMethods.find((m) => m.name.toLowerCase() === payKey.slice(5).toLowerCase()) ?? chosenMethod)
        : chosenMethod
      const sale = await createSale.mutateAsync({
        items,
        // paymentMethodId manda (API 1.13.0); el nombre va también para un API anterior.
        ...(!isFiado && pay?.id && { paymentMethodId: pay.id }),
        ...(!isFiado && pay && { paymentMethod: pay.name }),
        ...(notes.trim() && { notes: notes.trim() }),
        ...(includeTotalDiscount && {
          discountType,
          discountValue: numericDiscount,
        }),
        // Cliente en toda venta (tarea 250): al contado es opcional; al fiado obligatorio.
        ...(customer && { customerId: customer.id }),
        ...(isFiado && { isOnCredit: true }),
        ...(withInvoice && { withInvoice: true, ...(invoiceNumber.trim() && { invoiceNumber: invoiceNumber.trim() }) }),
      })

      if (!sale?.onCredit && sale?.customerName) {
        toast.success(t('Venta registrada a nombre de {name}', { name: sale.customerName }))
      }
      if (sale?.onCredit && sale?.customerName) {
        toast.success(
          t('Venta al fiado registrada. {name} ahora debe {debt}', { name: sale.customerName, debt: formatPrice(sale.customerDebtAfter) }),
          sale.exceedsCreditLimit
            ? { description: t('Excede el límite de crédito configurado.') }
            : undefined,
        )
      }
      if (fromQuote?.id && sale?.id) {
        // Best-effort: la venta ya está registrada; si esto falla la cotización
        // simplemente queda abierta en el historial.
        try { await quotesApi.markConverted(fromQuote.id, sale.id) } catch { /* noop */ }
        qc.invalidateQueries({ queryKey: [QUOTES_KEY] })
      }
      discardDraft()
      navigate('/sales')
    } catch (err) {
      // El dueño desactivó el medio mientras se cobraba (400 PAYMENT_METHOD_INACTIVE): se recarga la lista.
      if (['PAYMENT_METHOD_INACTIVE', 'NOT_FOUND'].includes(err?.response?.data?.code)) {
        qc.invalidateQueries({ queryKey: [PAYMENT_METHODS_KEY] })
        setPayKey(null)
      }
      /* el error se muestra con createSale.isError */
    }
  }

  return (
    <div className="flex flex-col gap-4 pb-24 lg:pb-0">

      <div className="flex flex-wrap items-center gap-3">
        <button onClick={requestLeave}
          className="flex items-center gap-1.5 rounded-xl border border-gray-200 px-3 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-50">
          <ArrowLeft size={14} />
          <span className="hidden sm:inline">{t('Volver')}</span>
        </button>
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-md shadow-blue-600/30">
            <ShoppingCart size={22} />
          </div>
          <div>
            <h2 className="text-xl font-extrabold leading-tight text-gray-900 sm:text-2xl" data-testid="sale-page-title">
              {correction ? t('Corregir venta #{ref}', { ref: String(fixing.id).slice(0, 8) }) : t('Nueva venta')}
            </h2>
            <p className="hidden text-xs text-gray-400 sm:block">
              {correction ? t('Cambia cantidades, precios o productos. Conserva su número y su fecha.') : t('Busca, agrega y cobra.')}
            </p>
          </div>
        </div>
        {/* el formato del precio a la vista desde el primer producto (William, 16-sep:
            solo estaba dentro del carrito y con el carrito vacío no se veía) */}
        <div className="flex items-center gap-1.5" data-testid="price-mode-header">
          <span className="hidden text-[11px] text-gray-400 sm:inline">{t('Formato de precio')}</span>
          <PriceInputModeToggle />
        </div>
        {fromQuote?.number && (
          <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
            {t('Desde la cotización N.º {n}', { n: fromQuote.number })}
          </span>
        )}
        {correction?.check?.closedDay && (
          <span className="rounded-full bg-orange-100 px-2.5 py-1 text-xs font-semibold text-orange-700" data-testid="closed-day-chip">
            {t('Venta de un día con caja cerrada')}
          </span>
        )}
        {!correction && <HelpDrawer title={t('Cómo registrar una venta')} autoOpenKey="eazystock_newsale_help_v2">
          <p>{t('Vender toma')} <strong>{t('segundos')}</strong>: {t('busca, agrega y cobra.')}</p>
          <div className="rounded-xl border border-gray-100 bg-gray-50/60 p-3">
            <p className="font-semibold text-gray-800">{t('1️⃣ Busca o escanea el producto')}</p>
            <p className="mt-1">{t('Escribe el nombre, el código o el SKU, o')} <strong>{t('escanea el código de barras o QR')}</strong> {t('con la cámara del celular o tu lector físico. Con el lector, cada lectura agrega 1 unidad; si vuelves a escanear el mismo producto, la cantidad sube sola.')}</p>
          </div>
          <div className="rounded-xl border border-gray-100 bg-gray-50/60 p-3">
            <p className="font-semibold text-gray-800">{t('2️⃣ Cantidad y unidad de venta')}</p>
            <p className="mt-1">{t('En la tarjeta indicas cuánto lleva antes de agregar. Los productos por kilo, litro, metro o gramo aceptan decimales (1.5 kg); los que se venden por unidad, solo enteros. Nunca podrás superar el stock disponible.')}</p>
          </div>
          <div className="rounded-xl border border-gray-100 bg-gray-50/60 p-3">
            <p className="font-semibold text-gray-800">{t('🧩 ¿De cuál le das?')}</p>
            <p className="mt-1">{t('Si un producto tiene el stock repartido en grupos (por ejemplo martillos con agarre y sin agarre), en la tarjeta aparece «De cuál»: toca el grupo y la cantidad se limita a lo que queda en él. Si buscas «martillo agarre» ya viene marcado. Para llevar de dos grupos, usa «+ Lleva también del otro» en el carrito: sale una línea por cada uno. No se puede cobrar sin decir de cuál.')}</p>
          </div>
          <div className="rounded-xl border border-gray-100 bg-gray-50/60 p-3">
            <p className="font-semibold text-gray-800">{t('💲 Precio variable y cambio de precio')}</p>
            <p className="mt-1">{t('Los productos marcados «Precio variable» entran sin precio: defínelo antes de cobrar (la venta no se confirma hasta entonces). El precio de UNA venta se cambia en el carrito (queda marcado como «Precio modificado»). El botón «Cambiar precio de venta» de la tarjeta cambia el precio del producto para siempre: lo tiene el dueño y el vendedor con el permiso «Cambiar precios de venta».')}</p>
          </div>
          <div className="rounded-xl border border-gray-100 bg-gray-50/60 p-3">
            <p className="font-semibold text-gray-800">{t('🏷️ Descuentos')}</p>
            <p className="mt-1">{t('Con permiso, aplica un descuento al total en porcentaje o monto fijo. Verás subtotal, descuento y total a cobrar antes de confirmar.')}</p>
          </div>
          <div className="rounded-xl border border-gray-100 bg-gray-50/60 p-3">
            <p className="font-semibold text-gray-800">{t('💳 ¿Cómo pagó?')}</p>
            <p className="mt-1">{t('Toca el medio con el que te pagó. Los botones son los medios de pago de tu negocio, en el orden que eligió el dueño (los cambia en Ajustes › Medios de pago). El medio de pago sale como burbuja en el historial y en el cierre de caja.')}</p>
          </div>
          <div className="rounded-xl border border-gray-100 bg-gray-50/60 p-3">
            <p className="font-semibold text-gray-800">{t('🧾 Vender al fiado')}</p>
            <p className="mt-1">{t('Activa «Vender al fiado», busca al cliente (o regístralo ahí mismo) y la deuda se anota sola en su cuenta. Verás su deuda actual, el límite y cómo queda después de esta venta. Los cobros y recordatorios por WhatsApp se gestionan en Cuentas por cobrar.')}</p>
          </div>
          <div className="rounded-xl border border-gray-100 bg-gray-50/60 p-3">
            <p className="font-semibold text-gray-800">{t('📄 Cotización → venta')}</p>
            <p className="mt-1">{t('Si el cliente aceptó una cotización, registra la venta aquí con los mismos productos y precios: la cotización no descuenta stock, la venta sí.')}</p>
          </div>
          <p className="text-xs text-gray-400">{t('Tip: la venta en curso se guarda sola — puedes ir a otra página y volver donde la dejaste. Al confirmar, el stock se descuenta automáticamente.')}</p>
          <p>
            {t('¿El cliente pide factura? Marca «Facturar esta venta» antes de cobrar: cada producto se descuenta también de tu stock con factura, y el sistema te avisa si de alguno no te alcanza. Si te la piden después, ábrela en el historial y toca «Facturar esta venta».')}
          </p>
        </HelpDrawer>}
      </div>

      <div className="flex flex-col gap-5 lg:flex-row lg:items-start">

        {/* La columna de resultados también se capa al alto de pantalla y
            scrollea POR DENTRO (2º reporte de Frank: con ~100 resultados la
            página entera se estiraba y había que atravesarlos todos). El
            buscador queda fijo arriba; el carrito siempre a la vista al lado. */}
        <div className="flex flex-col gap-3 lg:min-w-0 lg:flex-1 lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)]">
          <div className="rounded-2xl border border-gray-100 bg-white p-3 shadow-sm sm:p-4">
            <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-400">
              <Search size={13} /> {t('¿Qué lleva el cliente?')}
            </p>
            {quickOpen && (
              <QuickProductModal initialName={quickOpen.name} barcode={quickOpen.barcode}
                onClose={() => setQuickOpen(null)}
                onCreated={(product) => { addToCart(product); setQuickOpen(null); setSearch('') }} />
            )}
            <ScannerInput
              value={search}
              onChange={setSearch}
              onScan={scanCode}
              placeholder={t('Buscar por nombre, código o escanear...')}
            />
          </div>

         <div className="lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
          {!debouncedSearch ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                { n: 1, icon: ScanLine, title: t('Busca o escanea'), text: t('Escribe el nombre, código o usa el lector de códigos') },
                { n: 2, icon: Plus, title: t('Agrega con su cantidad'), text: t('En la tarjeta dices cuánto lleva y entra listo al carrito') },
                { n: 3, icon: Wallet, title: t('Cobra'), text: t('Elige cómo pagó y confirma: el stock se descuenta solo') },
              ].map(({ n, icon: Icon, title, text }) => (
                <div key={n} className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">{n}</span>
                    <Icon size={18} className="text-blue-600" />
                  </div>
                  <p className="mt-3 text-sm font-bold text-gray-900">{title}</p>
                  <p className="mt-0.5 text-xs leading-snug text-gray-400">{text}</p>
                </div>
              ))}
            </div>
          ) : loadingProducts ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-24 animate-pulse rounded-2xl bg-gray-100" />
              ))}
            </div>
          ) : searchResults.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-12">
              <p className="text-sm font-medium text-gray-500">{t('Sin resultados')}</p>
              <p className="text-xs text-gray-400">{t('No se encontraron productos para "{q}"', { q: debouncedSearch })}</p>
              {canRegisterSale && (
                <button type="button" onClick={() => setQuickOpen({ name: debouncedSearch, barcode: '' })} data-testid="quick-create"
                  className="mt-3 flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm shadow-blue-600/30 hover:bg-blue-700">
                  <Zap size={14} /> {t('Crear «{q}» y vender ahora', { q: debouncedSearch })}
                </button>
              )}
              {canRegisterSale && (
                <p className="max-w-xs text-center text-[11px] text-gray-400">{t('Solo nombre y precio. Queda «por completar» para terminarlo después en Productos.')}</p>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              {searchResults.map((p) => (
                <ProductCard key={p.id} product={fixProducts[p.id] ?? p} inCart={cartIds.has(p.id)} onAdd={addToCart} query={debouncedSearch}
                  canEditPrices={canEditPrices} onSalePriceSaved={onSalePriceSaved} />
              ))}
              <LoadMoreRow search={productSearch} className="border-t-0" />
            </div>
          )}
         </div>
        </div>

        {/* La columna sticky se capa al alto de la pantalla y scrollea POR
            DENTRO: sin esto, con muchos productos el fondo (fiado, notas,
            confirmar) quedaba clavado fuera de la vista y no había forma de
            llegar (bug reportado por William). El total + confirmar viven
            FUERA del área scrolleable: siempre visibles. */}
        <div ref={cartRef} className="flex flex-col gap-3 lg:w-96 lg:flex-shrink-0 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-9.5rem)]">
         <div className="flex flex-col gap-3 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">

          <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <ShoppingCart size={15} />
              </div>
              <h3 className="text-sm font-bold text-gray-900">{t('Carrito')}</h3>
              {cart.length > 0 && (
                <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-bold text-blue-700">
                  {cart.length}
                </span>
              )}
            </div>

            {cart.length === 0 ? (
              <div className="flex flex-col items-center gap-2 rounded-xl border-2 border-dashed border-gray-100 py-8">
                <ShoppingCart size={32} className="text-gray-200" />
                <p className="text-center text-xs text-gray-400">
                  {t('Agrega productos para completar la venta')}
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-end gap-2 pb-0.5">
                  <span className="text-[11px] text-gray-400">{t('Formato de precio')}</span>
                  <PriceInputModeToggle />
                </div>
                {cart.map((item) => (
                  <CartItem
                    key={lineKey(item)}
                    item={item}
                    canApplyDiscount={canApplyDiscount}
                    onQtyChange={changeQty}
                    onRemove={removeFromCart}
                    onPriceChange={changePrice}
                    onLotChange={changeLot}
                    onAddLine={addLotLine}
                    canAddLine={new Set(cart.filter((c) => c.product.id === item.product.id).map(stockKey)).size < lotBuckets(item.product).length}
                    onSaleUnitChange={changeSaleUnit}
                    onApplySuggestion={acceptSuggestion}
                    onAddFormLine={addFormLine}
                    canAddFormLine={saleUnitsOf(item.product).length > 0 && !lotMissing(item) && freeForms(item).length > 0}
                    overStock={overStock.includes(item)}
                    markParams={markParams}
                    onToggleMark={changeMark}
                    invoiceMode={withInvoice && !correction}
                    invoiceShort={invoiceShortOf(item)}
                  />
                ))}
              </div>
            )}
          </div>

          {canApplyDiscount && cart.length > 0 && (
            <DiscountSection
              subtotal={subtotal}
              discountType={discountType}
              setDiscountType={setDiscountType}
              discountValue={discountValue}
              setDiscountValue={setDiscountValue}
            />
          )}

          {cart.length > 0 && !correction && (
            <CustomerSection
              customer={customer}
              onSelectCustomer={setCustomer}
              creditEnabled={isFiado}
              onToggleCredit={setOnCredit}
              canSellOnCredit={canSellOnCredit}
              total={total}
            />
          )}

          {/* ¿Cómo pagó? — no aplica al fiado (todavía no pagó) */}
          {cart.length > 0 && !isFiado && !correction && (
            <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
              <h3 className="mb-2.5 text-sm font-bold text-gray-900">{t('¿Cómo pagó?')}</h3>
              {payMethods.length === 0 ? (
                <div className="flex justify-center py-3"><Loader2 size={16} className="animate-spin text-gray-400" /></div>
              ) : (
                <div className="grid grid-cols-3 gap-2" data-testid="pay-methods">
                  {payMethods.map((m) => {
                    const { Icon } = paymentMethodIcon(m)
                    const on = chosenMethod && methodKey(chosenMethod) === methodKey(m)
                    return (
                      <button key={methodKey(m)} type="button" onClick={() => setPayKey(methodKey(m))} aria-pressed={!!on}
                        className={`flex min-w-0 flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-bold transition-all active:scale-[0.97] ${
                          on
                            ? 'border-emerald-500 bg-emerald-50 text-emerald-700 ring-2 ring-emerald-500/20'
                            : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                        }`}>
                        <Icon size={18} />
                        <span className="max-w-full truncate">{t(m.name)}</span>
                      </button>
                    )
                  })}
                </div>
              )}
              {user?.role === 'OWNER' && (
                <p className="mt-2 text-[11px] text-gray-400">{t('¿Falta uno? Agrégalo en Ajustes › Medios de pago.')}</p>
              )}
            </div>
          )}

          {/* ¿Se factura? — sale también del stock con factura de cada producto */}
          {cart.length > 0 && !correction && (
            <div className={`rounded-2xl border p-4 shadow-sm transition-colors ${withInvoice ? 'border-sky-200 bg-sky-50/60' : 'border-gray-100 bg-white'}`}>
              <label className="flex cursor-pointer items-start gap-2.5">
                <input type="checkbox" checked={withInvoice} onChange={(e) => setWithInvoice(e.target.checked)} data-testid="sale-with-invoice"
                  className="mt-0.5 h-4 w-4 flex-shrink-0 rounded border-gray-300 text-sky-600 focus:ring-sky-500" />
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5 text-sm font-bold text-gray-900"><FileCheck size={15} className="text-sky-600" /> {t('Facturar esta venta')}</span>
                  <span className="block text-xs text-gray-500">{t('Descuenta cada producto de tu stock con factura. Solo deja facturar lo que compraste con factura.')}</span>
                </span>
              </label>
              {withInvoice && (
                <>
                  <input value={invoiceNumber} onChange={(e) => setInvoiceNumber(e.target.value)} maxLength={60} data-testid="sale-invoice-number"
                    placeholder={t('N.º de factura (opcional)')}
                    className="mt-3 w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none placeholder-gray-400 focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20" />
                  {invoiceShort.length > 0 && (
                    <div className="mt-3 rounded-xl bg-red-50 px-3 py-2.5 text-xs text-red-700 ring-1 ring-red-100" data-testid="sale-invoice-short">
                      <p className="font-bold">{t('No alcanza con factura:')}</p>
                      <ul className="mt-1 space-y-0.5">
                        {invoiceShort.map((s) => (
                          <li key={s.product.id}>
                            {t('{name}: pides {q} y tienes {n} con factura', { name: s.product.name, q: formatQty(s.needed), n: formatQty(s.available) })}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {!correction && <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t('Notas (opcional)...')}
            rows={2}
            className="w-full resize-none rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none placeholder-gray-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
          />}
         </div>

          <div className="relative overflow-hidden rounded-2xl bg-blue-600 p-4 text-white shadow-md shadow-blue-600/30 sm:p-5 lg:flex-shrink-0" data-testid="sale-total">
            <div className="pointer-events-none absolute -right-10 -top-14 h-40 w-40 rounded-full bg-white/10" />
            {discountAmount > 0 && (
              <div className="relative mb-3 space-y-1 border-b border-white/20 pb-3 text-sm">
                <div className="flex items-center justify-between text-white/80">
                  <span>{t('Subtotal')}</span>
                  <span>{formatAmount(subtotal)}</span>
                </div>
                <div className="flex items-center justify-between font-semibold text-amber-200">
                  <span>{t('Descuento')}</span>
                  <span>−{formatAmount(discountAmount)}</span>
                </div>
              </div>
            )}
            <div className="relative mb-3">
              <span className="text-xs font-semibold uppercase tracking-widest text-white/80">{correction ? t('Total corregido') : t('Total a cobrar')}</span>
              <p className="text-3xl font-extrabold tracking-tight xl:text-4xl">{formatAmount(total)}</p>
              {correction && (
                <p className="text-xs font-semibold text-white/90" data-testid="fix-before-after">
                  {t('Antes')} {formatAmount(fixing.total)}
                  {fixDiff !== 0 && ` · ${t('Diferencia: {amount}', { amount: `${fixDiff > 0 ? '+' : '−'}${formatAmount(Math.abs(fixDiff))}` })}`}
                </p>
              )}
              {cart.length > 0 && !correction && (
                <p className="text-xs text-white/75">{t('{n} producto(s)', { n: cart.length })}{isFiado ? ` · ${t('al fiado')}` : chosenMethod ? ` · ${t(chosenMethod.name)}` : ''}</p>
              )}
            </div>

            {createSale.isError && (
              <p className="relative mb-3 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs text-red-600 ring-1 ring-red-100">
                {createSale.error?.response?.data?.code === 'PAYMENT_METHOD_INACTIVE'
                  ? t('Ese medio de pago se desactivó: elige otro y vuelve a cobrar')
                  : createSale.error?.response?.data?.message ?? t('Error al registrar la venta')}
              </p>
            )}

            {belowLines.length > 0 && (
              <p className="relative mb-2 flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 ring-1 ring-red-100" data-testid="below-list-summary">
                <TrendingDown size={13} />
                {belowLines.length === 1
                  ? t('1 producto por debajo del precio de venta · −{amount}', { amount: formatAmount(belowAmount) })
                  : t('{n} productos por debajo del precio de venta · −{amount}', { n: belowLines.length, amount: formatAmount(belowAmount) })}
              </p>
            )}
            <button
              onClick={handleSubmit}
              disabled={cart.length === 0 || createSale.isPending || !!lotMissingItem || hasVariableWithoutPrice || !!invalidQtyItem || (!!correction && !fixDirty)}
              data-testid="confirm-sale"
              className="relative flex w-full items-center justify-center gap-2 rounded-xl bg-white py-3.5 text-base font-extrabold text-blue-700 shadow-sm transition-all hover:bg-blue-50 active:scale-[0.98] disabled:opacity-60"
            >
              {createSale.isPending && <Loader2 size={14} className="animate-spin" />}
              {correction
                ? (fixDirty ? t('Revisar y guardar') : t('Aún no cambiaste nada'))
                : createSale.isPending
                  ? t('Registrando...')
                  : isFiado ? t('Confirmar venta al fiado') : t('Confirmar venta')}
            </button>
          </div>
        </div>
      </div>

      {/* Barra de cobro rápido: solo móvil — en desktop el Total + Confirmar
          ya viven SIEMPRE visibles al pie de la columna del carrito. */}
      {cart.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-blue-600 px-4 py-3 text-white shadow-2xl lg:hidden">
          <div className="flex items-center gap-3">
            <div className="flex-1">
              <p className="text-xs text-white/80">
                {t('{n} producto(s)', { n: cart.length })}
                {discountAmount > 0 && ` · −${formatAmount(discountAmount)} ${t('desc.')}`}
              </p>
              <p className="text-xl font-extrabold leading-none">
                {formatAmount(total)}
              </p>
            </div>
            <button
              onClick={handleSubmit}
              disabled={createSale.isPending || !!lotMissingItem || hasVariableWithoutPrice || !!invalidQtyItem || (!!correction && !fixDirty)}
              className="flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-blue-700 shadow-sm transition-all hover:bg-blue-50 active:scale-[0.98] disabled:opacity-60"
            >
              {createSale.isPending && <Loader2 size={13} className="animate-spin" />}
              {correction
                ? t('Revisar y guardar')
                : createSale.isPending
                  ? t('Registrando...')
                  : isFiado ? t('Confirmar venta al fiado') : t('Confirmar venta')}
            </button>
          </div>
        </div>
      )}

      {confirming && correction && (
        <CorrectionConfirmModal
          sale={fixing}
          check={correction.check}
          changes={fixChanges}
          discountNote={fixDiscountChanged
            ? `${t('Descuento')}: ${discountLabel(fixing.discountType, fixing.discountValue, Number(fixing.discountAmount))} → ${discountLabel(discountType, numericDiscount, discountAmount)}`
            : null}
          totalAfter={total}
          method={diffMethod}
          notes={fixNotes}
          setNotes={setFixNotes}
          pending={correctSale.isPending}
          error={correctSale.isError ? (correctSale.error?.response?.data?.message ?? t('No pudimos guardar la corrección')) : null}
          onConfirm={saveCorrection}
          onClose={() => setConfirming(false)}
        />
      )}


      {pendingLeave && (
        <ConfirmLeaveModal
          onStay={() => setPendingLeave(false)}
          onLeaveKeep={() => { setPendingLeave(false); navigate('/sales') }}
          onDiscard={() => { setPendingLeave(false); discardDraft(); setCart([]); setFromQuote(null); navigate('/sales') }}
        />
      )}
    </div>
  )
}

// ── ConfirmLeaveModal — evita perder una venta en proceso por error ───────────

function ConfirmLeaveModal({ onStay, onLeaveKeep, onDiscard }) {
  const t = useT()
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-orange-100">
            <AlertTriangle size={18} className="text-orange-600" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-bold text-gray-900">{t('¿Salir de la venta?')}</h3>
            <p className="mt-1 text-sm text-gray-500">
              {t('Tienes productos en el carrito. Puedes salir tranquilo: la venta queda guardada y sigue donde la dejaste cuando vuelvas.')}
            </p>
          </div>
        </div>
        <div className="mt-5 flex flex-col gap-2">
          <button
            onClick={onLeaveKeep}
            className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
          >
            {t('Salir — la venta queda guardada')}
          </button>
          <button
            onClick={onStay}
            className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-600 transition-colors hover:bg-gray-50"
          >
            {t('Seguir con la venta')}
          </button>
          <button
            onClick={onDiscard}
            className="rounded-xl px-4 py-2 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50"
          >
            {t('Descartar la venta')}
          </button>
        </div>
      </div>
    </div>
  )
}
