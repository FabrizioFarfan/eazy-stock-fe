import { useEffect, useMemo, useRef, useState } from 'react'
import { X, Loader2, Trash2, Truck, AlertTriangle, PackagePlus, ChevronDown, ChevronUp, TrendingDown, Replace, Camera, CheckCircle2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useAuth } from '../../context/AuthContext'
import { useSupplierSearch, useCreateSupplier } from '../../hooks/useSuppliers'
import { useProductSearch } from '../../hooks/useProducts'
import LoadMoreRow from '../common/LoadMoreRow'
import { useDebounce } from '../../hooks/useDebounce'
import { useCreateSupplierReceipt } from '../../hooks/useSupplierReceipts'
import { useReferenceCheck, useCreateSimpleReceipt } from '../../hooks/useReceipts'
import ReferenceCheckHint from './ReferenceCheckHint'
import PriceChangeModal from './PriceChangeModal'
import SupplierChangeModal from './SupplierChangeModal'
import ReceiptParameters from './ReceiptParameters'
import LotFields from './LotFields'
import ExpiryField from './ExpiryField'
import ReceiptSwapPicker from './ReceiptSwapPicker'
import { openReceiptLabels } from '../../hooks/useReceiptLabels'
import { expiryFields } from '../../utils/expiryInput'
import { attributesDelta } from '../../utils/parameters'
import { purchasePriceChanges, decisionFields } from '../../utils/purchasePriceChanges'
import { supplierChanges, adoptFields } from '../../utils/supplierChanges'
import { cheaperThanCost } from '../../utils/supplierCompare'
import { useSupplierPrices } from '../../hooks/useSupplierPrices'
import { formatNumericDate } from '../../utils/formatDate'
import { productsApi } from '../../services/endpoints/products'
import { photoLoadsApi } from '../../services/endpoints/photoLoads'
import { vouchersApi } from '../../services/endpoints/vouchers'
import { aliasItems, invoiceBalance, voucherFromReceipt } from '../../utils/receiptPhoto'
import ScannerInput from '../ScannerInput'
import ProductFormModal from '../products/ProductFormModal'
import PriceInput from '../inputs/PriceInput'
import QuantityInput from '../inputs/QuantityInput'
import { formatPrice } from '../../utils/formatMoney'
import { formatQty, isDivisibleUnit } from '../../utils/quantity'
import { getErrorMessage } from '../../utils/handleApiError'
import { useT } from '../../i18n'
import { taxIdLabel } from '../../utils/taxIdText'

/**
 * Modal de recepción de mercadería — flujo en 2 pasos:
 *   1. Elegir proveedor (obligatorio antes que cualquier otra cosa).
 *   2. Cargar productos: el picker busca en TODO el catálogo. Un producto
 *      habitual de OTRO proveedor entra igual (al MISMO producto — William, 16-sep:
 *      este proveedor al registrar) y si no existe se crea inline. Cada línea
 *      pide cantidad y precio unitario (default product.purchasePrice, editable).
 *
 * El total se calcula sum(qty × unitCost) y queda editable arriba para
 * permitir registrar el monto real de la factura (puede diferir por
 * descuentos, gastos extra, etc.).
 *
 * `initialSupplier` ({id, name}) e `initialProduct` (producto completo):
 * prefijan paso 1 y 2 — los usa el detalle de producto en Stock para que
 * "Registrar entrada" llegue con proveedor elegido y el producto ya en el
 * carrito; el usuario puede sumar más productos del mismo proveedor.
 *
 * `simple` (Frank, 24-oct-2026): la ENTRADA SIMPLE del vendedor con «Recibir
 * mercadería». Llega el camión y el dueño no está: proveedor, productos y
 * cantidades, sin un solo precio (ni costo, ni total, ni contado/crédito). El
 * stock sube al momento y la recepción queda «sin costo» hasta que el dueño la
 * completa desde su detalle.
 */
function readInvoicePref(key) {
  try { return localStorage.getItem(key) === '1' } catch { return false }
}

/** El cuadre de la factura leída con foto contra la suma de los renglones (nota 306 B). */
export function InvoiceBalance({ balance, invoice }) {
  const t = useT()
  if (!balance) return null
  const ok = balance.state === 'ok' || balance.state === 'noTax'
  return (
    <div data-testid="invoice-balance" data-state={balance.state}
      className={`mt-2 flex items-start gap-2 rounded-xl px-3 py-2.5 text-xs leading-relaxed ring-1 ${ok ? 'bg-emerald-50 text-emerald-800 ring-emerald-100' : 'bg-amber-50 text-amber-900 ring-amber-200'}`}>
      {ok ? <CheckCircle2 size={15} className="mt-0.5 flex-shrink-0 text-emerald-600" /> : <AlertTriangle size={15} className="mt-0.5 flex-shrink-0 text-amber-600" />}
      <span>
        {balance.state === 'ok' && t('Cuadra con la factura: los renglones suman su total de {total}.', { total: formatPrice(invoice.total) })}
        {balance.state === 'noTax' && t('Cuadra con la factura sin el impuesto: los costos de los renglones van sin los {tax} de impuesto. El total a pagar es {total}.', { tax: formatPrice(balance.tax), total: formatPrice(invoice.total) })}
        {balance.state === 'short' && <><span className="font-bold">{t('A la factura le faltan {diff}', { diff: formatPrice(balance.diff) })}</span>{': '}{t('revisa si se leyó un renglón de menos o una cantidad más baja.')}</>}
        {balance.state === 'over' && <><span className="font-bold">{t('Los renglones se pasan de la factura por {diff}', { diff: formatPrice(balance.diff) })}</span>{': '}{t('revisa si hay un renglón repetido o una cantidad de más.')}</>}
      </span>
    </div>
  )
}

export default function SupplierReceiptModal({ onClose, initialSupplier = null, initialProduct = null, simple = false, fromPhotos = false }) {
  const t = useT()
  const createReceipt = useCreateSupplierReceipt()
  const createSimple  = useCreateSimpleReceipt()
  const submitting = simple ? createSimple.isPending : createReceipt.isPending

  // ── Borrador persistente (caso William: factura con productos nuevos) ────
  // El carrito se guarda solo en localStorage mientras se arma: cerrar el
  // modal (para crear productos en Productos con calma, o por accidente) NO
  // pierde nada — al reabrir la recepción sigue donde quedó. Se limpia al
  // registrar o con «Empezar de cero». Si llega initialProduct/initialSupplier
  // (flujo «Registrar entrada» del detalle) esa intención explícita gana.
  const { user, can } = useAuth()
  // Crear productos al vuelo solo con «Gestionar productos» (el vendedor de la entrada simple, no).
  const canCreateProduct = !simple || can('canManageProducts')
  const draftKey = `eazystock_receipt${simple ? '_simple' : ''}_draft_${user?.businessId ?? 'global'}`
  const draftRef = useRef(undefined)
  if (draftRef.current === undefined) {
    let d = null
    if (!initialProduct && !initialSupplier) {
      try { d = JSON.parse(localStorage.getItem(draftKey)) } catch { d = null }
    }
    draftRef.current = d
  }
  const draft = draftRef.current
  const [restoredBanner, setRestoredBanner] = useState(!!draft?.items?.length)
  const [priceReview, setPriceReview] = useState(null)
  // William, 19-nov-2026: un producto que era de otro proveedor → al guardar se pregunta si cambia de proveedor.
  const [supplierReview, setSupplierReview] = useState(null)
  const supplierDecisionsRef = useRef({})
  const [paramsOpen, setParamsOpen] = useState(false)

  // ── Producto nuevo: abre el modal COMPLETO de producto (con código de
  // proveedor, stock mínimo, marca, etc. — dictado de Frank: el mini-form se
  // quedaba corto). El proveedor va fijo y el creado cae al carrito.
  const [newProductOpen, setNewProductOpen] = useState(false)
  const [newProductName, setNewProductName] = useState('')
  const openNewProduct = (name) => {
    setNewProductName(name)
    setNewProductOpen(true)
    setShowProductDrop(false)
  }

  // ── Paso 1: proveedor ────────────────────────────────────────────────────
  const [supplier, setSupplier]                 = useState(initialSupplier ?? draft?.supplier ?? null)
  const [supplierQuery, setSupplierQuery]       = useState('')
  const [showSupplierDrop, setShowSupplierDrop] = useState(false)
  const debouncedSupplier = useDebounce(supplierQuery, 350)
  const supplierSearch = useSupplierSearch(debouncedSupplier, {}, { enabled: !supplier })
  const supplierResults = supplierSearch.items
  // Crear el proveedor sin salir de la recepción (William, 4-nov-2026): llegó un camión de uno nuevo.
  const createSupplier = useCreateSupplier()
  const [newSupplierError, setNewSupplierError] = useState(null)
  const createSupplierInline = async () => {
    const name = supplierQuery.trim()
    if (!name) return
    setNewSupplierError(null)
    try {
      const created = await createSupplier.mutateAsync({ name })
      setSupplier(created); setShowSupplierDrop(false); setSupplierQuery('')
    } catch (err) { setNewSupplierError(getErrorMessage(err)) }
  }

  // ── Paso 2: productos (filtrados por proveedor) ──────────────────────────
  const [productQuery, setProductQuery]           = useState('')
  const [showProductDrop, setShowProductDrop]     = useState(false)
  const scanLockRef = useRef(false)
  const debouncedProduct = useDebounce(productQuery, 350)
  // Busca en TODOS los productos (no solo los del proveedor elegido): si William
  // le compra a un proveedor nuevo un producto que ya vende, lo encuentra igual:
  // la mercadería entra al MISMO producto (físicamente es uno) y la compra
  // queda a nombre de este proveedor en la recepción.
  //
  // Scroll infinito (useProductSearch): páginas de 30 que se acumulan al bajar
  // en el dropdown. El mismo buscador que usan venta, cotización y ajustes.
  const productSearch = useProductSearch(debouncedProduct, {}, { enabled: !!supplier && !!debouncedProduct })
  const { items: productResults, isLoading: loadingProducts, isFetching: fetchingProducts } = productSearch
  const isForeign = (p) => p?.supplierId && supplier && p.supplierId !== supplier.id

  // ── Carrito ──────────────────────────────────────────────────────────────
  // item shape: { product, quantity, unitCost }
  const [items, setItems] = useState(() => (
    initialProduct && initialSupplier
      ? [{ product: initialProduct, quantity: 1, unitCost: Number(initialProduct.purchasePrice ?? 0) }]
      : (draft?.items ?? [])
  ))
  const itemsRef = useRef([])
  useEffect(() => { itemsRef.current = items }, [items])
  // Tarea 2238: a quién más se le compró cada producto y a cuánto, para avisar si este costo sale más caro.
  // La entrada simple del vendedor no lleva costos; el API ya responde vacío a quien no los ve.
  const lineProductIds = useMemo(() => items.map((i) => i.product.id), [items])
  const { byProduct: otherOffers } = useSupplierPrices(lineProductIds, undefined, { enabled: !simple })

  // Cambiar de proveedor ya NO vacía el carrito (19-nov-2026): el buscador mira todo el catálogo y William cambia
  // de proveedor justo con el producto ya puesto (entra desde su ficha, que trae el proveedor viejo). Al guardar
  // se pregunta por los productos que eran de otro.
  const prevSupplierIdRef = useRef(supplier?.id)
  useEffect(() => {
    if (prevSupplierIdRef.current === supplier?.id) return
    prevSupplierIdRef.current = supplier?.id
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setProductQuery('')
  }, [supplier?.id])

  // ── Receipt header ───────────────────────────────────────────────────────
  const [paymentMode, setPaymentMode]               = useState(draft?.paymentMode ?? 'CASH')
  const [totalAmount, setTotalAmount]               = useState(draft?.totalAmount ?? null)
  const [totalTouched, setTotalTouched]             = useState(draft?.totalTouched ?? false)
  const [referenceDocument, setReferenceDocument]   = useState(draft?.referenceDocument ?? '')
  const [notes, setNotes]                           = useState(draft?.notes ?? '')
  // Nota 306 B: lo que decía la factura leída con foto (total, base, RUC, fecha) viaja con el borrador: sirve para
  // el cuadre, para guardar las equivalencias del proveedor y para «Para mi contador».
  const [invoice, setInvoice] = useState(draft?.invoice ?? null)
  const isOwner = user?.role === 'OWNER'
  const [alsoVoucher, setAlsoVoucher] = useState(draft?.alsoVoucher ?? !!(draft?.invoice?.referenceDocument && draft?.invoice?.supplierTaxId))
  const navigate = useNavigate()
  const { data: photoStatus } = useQuery({
    queryKey: ['photo-load-status', 'RECEIPT'],
    queryFn: () => photoLoadsApi.status('RECEIPT').then((r) => r.data.data),
    enabled: isOwner && !simple && !fromPhotos,
    staleTime: 60_000,
    retry: false,
  })
  const canReadInvoice = isOwner && !simple && !fromPhotos && photoStatus?.enabled === true
  // Con factura (William, 9-dic-2026): lo recibido suma al stock con factura. Se recuerda la última elección del
  // negocio: quien casi siempre compra con factura no la marca cada vez.
  const invoicePrefKey = `eazystock_receipt_with_invoice_${user?.businessId ?? 'global'}`
  const [withInvoice, setWithInvoice] = useState(draft?.withInvoice ?? readInvoicePref(invoicePrefKey))
  const chooseWithInvoice = (on) => {
    setWithInvoice(on)
    try { localStorage.setItem(invoicePrefKey, on ? '1' : '0') } catch { /* best-effort */ }
  }
  const [error, setError]                           = useState(null)
  // Factura / guía unívoca por proveedor (pedido de William): se chequea en vivo.
  const refCheck = useReferenceCheck(supplier?.id, referenceDocument)
  const refDuplicated = !!(refCheck.result?.exists && refCheck.result?.sameSupplier)

  // Autosave del borrador en cada cambio; sin contenido, se limpia solo.
  useEffect(() => {
    try {
      if (!supplier && items.length === 0 && !referenceDocument && !notes) {
        localStorage.removeItem(draftKey)
      } else {
        localStorage.setItem(draftKey, JSON.stringify({
          supplier, items, paymentMode, totalAmount, totalTouched, referenceDocument, notes, withInvoice,
          ...(invoice ? { invoice, alsoVoucher } : {}),
        }))
      }
    } catch { /* localStorage lleno o bloqueado: el borrador es best-effort */ }
  }, [supplier, items, paymentMode, totalAmount, totalTouched, referenceDocument, notes, withInvoice, draftKey, invoice, alsoVoucher])

  const startFresh = () => {
    setSupplier(null); setItems([]); setPaymentMode('CASH'); setTotalAmount(null); setInvoice(null)
    setTotalTouched(false); setReferenceDocument(''); setNotes(''); setRestoredBanner(false); setSwapId(null)
    try { localStorage.removeItem(draftKey) } catch {}
  }

  const computedTotal = useMemo(() => items.reduce(
    (sum, it) => sum + (Number(it.unitCost ?? 0) * (Number(it.quantity) || 0)),
    0,
  ), [items])

  // Mientras el OWNER no toque el campo de total, mantenemos auto-sync con la
  // suma de líneas. Una vez que tocó el campo, respeta lo que ingresó.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!totalTouched) setTotalAmount(computedTotal > 0 ? computedTotal : null)
  }, [computedTotal, totalTouched])

  const finalTotal = totalAmount != null ? totalAmount : computedTotal

  // ── Cart actions ─────────────────────────────────────────────────────────
  // En compras largas la línea recién tocada quedaba lejos del buscador y
  // había que deslizar hasta encontrarla para cambiar cantidad/precio
  // (feedback de William) → la línea se trae a la vista sola, destella, y si
  // el alta fue por click el cursor cae en la cantidad ya seleccionada.
  const lineRefs = useRef({})
  const qtyRefs  = useRef({})
  const [flashId, setFlashId] = useState(null)
  const flashTimerRef = useRef(null)
  useEffect(() => () => clearTimeout(flashTimerRef.current), [])

  const spotlightLine = (id, { focusQty = false } = {}) => {
    // Doble rAF: la línea nueva recién existe en el DOM tras el re-render.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      lineRefs.current[id]?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      // Con el escáner NO se roba el foco (rompería el escaneo en cadena).
      if (focusQty) qtyRefs.current[id]?.focus()
      setFlashId(id)
      clearTimeout(flashTimerRef.current)
      flashTimerRef.current = setTimeout(() => setFlashId(null), 1600)
    }))
  }

  const addProduct = (p, { focusQty = false } = {}) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.product.id === p.id)
      if (existing) {
        return prev.map((i) => i.product.id === p.id ? { ...i, quantity: i.quantity + 1 } : i)
      }
      // Default unitCost del purchasePrice del producto, editable por línea.
      // La línea nueva entra ARRIBA: queda pegada al buscador, no al fondo.
      return [{
        product: p,
        quantity: 1,
        unitCost: Number(p.purchasePrice ?? 0),
      }, ...prev]
    })
    setProductQuery('')
    setShowProductDrop(false)
    spotlightLine(p.id, { focusQty })
  }
  // Cantidad escribible directa (incl. decimales para productos divisibles).
  const changeQty = (id, value) => setItems((prev) =>
    prev.map((i) => i.product.id === id ? { ...i, quantity: value } : i))
  // Al re-escanear un producto ya agregado: suma 1.
  const bumpQty = (id) => setItems((prev) =>
    prev.map((i) => i.product.id === id ? { ...i, quantity: (Number(i.quantity) || 0) + 1 } : i))
  const changeUnitCost = (id, value) => setItems((prev) =>
    prev.map((i) => i.product.id === id ? { ...i, unitCost: value } : i))
  // Venta editable desde la recepción: el costo subió → el OWNER decide su
  // margen ahí mismo. Cerrar el editor descarta el cambio (venta queda como está).
  const toggleSale = (id) => setItems((prev) =>
    prev.map((i) => i.product.id === id
      ? { ...i, saleOpen: !i.saleOpen, ...(i.saleOpen ? { salePrice: null } : {}) }
      : i))
  const changeSalePrice = (id, value) => setItems((prev) =>
    prev.map((i) => i.product.id === id ? { ...i, salePrice: value } : i))
  const effSale = (i) => i.salePrice != null ? Number(i.salePrice) : Number(i.product.salePrice ?? 0)
  const marginOf = (i) => effSale(i) - Number(i.unitCost ?? 0)
  const removeItem = (id) => {
    setItems((prev) => prev.filter((i) => i.product.id !== id))
    setSwapId((cur) => (cur === id ? null : cur))
  }
  // «No era este producto» (William, 23-dic-2026): la línea cambia de producto EN SU SITIO. Se quedan la cantidad
  // y el vencimiento tecleados (son de la mercadería que llegó); el costo, la venta, el lote y los parámetros eran
  // del producto equivocado y vuelven a los del correcto.
  const [swapId, setSwapId] = useState(null)
  const replaceProduct = (oldId, p) => {
    setSwapId(null)
    if (p.id === oldId) return
    if (itemsRef.current.some((i) => i.product.id === p.id)) {
      toast.info(t('{name} ya está en esta recepción: corrige ahí su cantidad y quita la línea que sobra.', { name: p.name }))
      spotlightLine(p.id, { focusQty: true })
      return
    }
    setItems((prev) => prev.map((i) => {
      if (i.product.id !== oldId) return i
      const q = Number(i.quantity)
      const quantity = Number.isFinite(q) && q > 0 && (isDivisibleUnit(p.unit) || Number.isInteger(q)) ? i.quantity : 1
      return {
        product: p,
        quantity,
        unitCost: Number(p.purchasePrice ?? 0),
        // Lo que decía la factura en ese renglón se queda: al registrar, la equivalencia apunta al producto corregido.
        ...(i.reads?.length ? { reads: i.reads } : {}),
        ...(i.expiry ? { expiry: i.expiry, expiryInvalid: i.expiryInvalid } : {}),
      }
    }))
    delete supplierDecisionsRef.current[oldId]
    spotlightLine(p.id, { focusQty: true })
    toast.success(t('Cambiado por {name}. Revisa la cantidad y el costo.', { name: p.name }))
  }
  // Parámetros de lo que llegó (William, 7-nov-2026): se guardan con la recepción.
  const lineAttributes = (i) => i.attributes ?? i.product.attributes ?? {}
  const changeAttributes = (id, attributes) => setItems((prev) =>
    prev.map((i) => i.product.id === id ? { ...i, attributes } : i))
  // Esta compra viene distinta (William: martillos con sacapuntas): va a su lote; lo que ya había no cambia.
  const toggleLot = (id) => setItems((prev) => prev.map((i) => i.product.id === id
    ? { ...i, lotOpen: !i.lotOpen, ...(i.lotOpen ? { lot: null } : {}) } : i))
  // Vencimiento de lo que entra en esta línea (William, 9-dic-2026). Vacío = no se toca nada.
  const patchItem = (id, patch) => setItems((prev) => prev.map((i) => i.product.id === id ? { ...i, ...patch } : i))
  const changeExpiry = (id, expiry, expiryInvalid) => patchItem(id, { expiry, expiryInvalid })
  // «Más» de la línea: stock mínimo y código de barras sin ir a Productos.
  const moreFields = (i) => {
    if (!i.moreOpen) return {}
    const out = {}
    if (i.minStock != null && Number(i.minStock) !== Number(i.product.minStock ?? 0)) out.minStock = Number(i.minStock)
    const barcode = (i.barcode ?? '').trim()
    if (barcode && barcode !== (i.product.barcode ?? '')) out.barcode = barcode
    return out
  }
  const changeLineLotParams = (id, lot) => setItems((prev) => prev.map((i) => i.product.id === id ? { ...i, lot } : i))
  const parameterChanges = items.filter((i) => Object.keys(attributesDelta(i.product.attributes, lineAttributes(i))).length > 0).length

  // Cerrar con carrito != perderlo: avisamos que el borrador queda guardado.
  const handleClose = () => {
    if (itemsRef.current.length > 0) {
      toast.info(simple
        ? t('Guardado como borrador — al volver a «Anotar lo que llegó» seguirá aquí')
        : t('Recepción guardada como borrador — al volver a «Registrar recepción» seguirá aquí'))
    }
    onClose()
  }

  const handleScan = async (code) => {
    if (!supplier) { toast.warning(t('Elegí primero el proveedor')); return }
    if (scanLockRef.current) return
    scanLockRef.current = true
    try {
      const product = (await productsApi.scanCode(code)).data.data
      if (!product) { toast.error(t('Producto no encontrado')); return }
      if (itemsRef.current.some((i) => i.product.id === product.id)) {
        bumpQty(product.id)
        spotlightLine(product.id)
        toast.info(t('Cantidad actualizada'))
        return
      }
      addProduct(product)
      if (isForeign(product)) {
        toast.info(t('{product} es habitual de {other} — entra al mismo producto; esta compra queda a nombre de {supplier}', { product: product.name, other: product.supplierName ?? t('otro proveedor'), supplier: supplier.name }))
      } else {
        toast.success(product.name)
      }
    } catch {
      toast.error(t('Producto no encontrado'))
    } finally {
      scanLockRef.current = false
    }
  }

  // ── Submit ───────────────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)

    if (!supplier) { setError(t('Seleccioná el proveedor')); return }
    if (items.length === 0) { setError(t('Agregá al menos un producto')); return }
    const badQty = items.find((i) => {
      const q = Number(i.quantity)
      if (!Number.isFinite(q) || q <= 0) return true
      if (!isDivisibleUnit(i.product.unit) && !Number.isInteger(q)) return true
      return false
    })
    if (badQty) {
      setError(t('Revisá la cantidad de "{name}"', { name: badQty.product.name }))
      return
    }
    if (!simple && (!finalTotal || finalTotal <= 0)) {
      setError(t('Ingresá el monto total de la compra'))
      return
    }
    if (refDuplicated) {
      setError(t('La factura «{ref}» ya está registrada para {supplier}. Corregí el número o anulá la recepción anterior.', { ref: refCheck.result.referenceDocument, supplier: supplier.name }))
      return
    }

    if (items.some((i) => i.expiryInvalid)) {
      setError(t('Revisa la fecha de vencimiento marcada en rojo (o bórrala).'))
      return
    }

    if (simple) {
      try {
        const created = await createSimple.mutateAsync({
          supplierId: supplier.id,
          items: items.map((i) => ({ productId: i.product.id, quantity: i.quantity, ...expiryFields(i.product, i.expiry, i.expiryChoice) })),
          referenceDocument: referenceDocument.trim() || null,
          notes:             notes.trim() || null,
          withInvoice,
        })
        try { localStorage.removeItem(draftKey) } catch {}
        toast.success(t('Mercadería anotada — el stock ya subió. El dueño pondrá el costo.'), labelsAction(created))
        onClose()
      } catch (err) {
        setError(getErrorMessage(err))
      }
      return
    }

    // Cambiar el proveedor de la ficha es cosa de quien gestiona productos; sin ese permiso, la compra entra como siempre.
    const moved = can('canManageProducts') ? supplierChanges(items.map((i) => ({
      id: i.product.id, name: i.product.name, supplierId: i.product.supplierId, supplierName: i.product.supplierName,
    })), supplier) : []
    if (moved.length > 0) { setSupplierReview(moved); return }
    await reviewPrices({})
  }

  // Al terminar de registrarla: «Para etiquetar» a un toque (William, 23-dic-2026). Solo a quien puede etiquetar.
  const labelsAction = (created) => (created?.id && can('canLabelReceipts')
    ? { duration: 12000, action: { label: t('Para etiquetar'), onClick: () => openReceiptLabels(created.id) } }
    : undefined)

  const reviewPrices = async (supplierDecisions) => {
    setSupplierReview(null)
    supplierDecisionsRef.current = supplierDecisions
    // Frank, 7-nov-2026: si algo cambió de precio, antes de guardar se enseña y se pregunta.
    const changes = purchasePriceChanges(items.map((i) => ({
      id: i.product.id,
      name: i.product.name,
      quantity: i.quantity,
      oldCost: i.product.purchasePrice,
      newCost: i.unitCost,
      salePrice: i.product.priceIsVariable ? null : effSale(i),
    })))
    if (changes.length > 0) { setPriceReview(changes); return }
    await saveReceipt()
  }

  /**
   * Nota 306 B: la recepción venía de la foto de una factura y ya quedó registrada. Se guarda cómo llamó el
   * proveedor a cada producto (la próxima factura suya empareja sola) y, si el dueño lo dejó marcado, el
   * comprobante en «Para mi contador». Nada de esto frena ni deshace la recepción.
   */
  const afterInvoiceReceipt = () => {
    const learned = aliasItems(items)
    if (learned.length > 0) {
      photoLoadsApi.saveAliases({ supplierId: supplier.id, supplierTaxId: invoice.supplierTaxId ?? null, items: learned }).catch(() => {})
    }
    if (isOwner && alsoVoucher) {
      vouchersApi.fromReceipt(voucherFromReceipt({ invoice, supplier, referenceDocument, total: finalTotal, paymentMode }))
        .then((r) => {
          const res = r.data.data
          toast.success(res.saved > 0 ? t('También quedó guardada en «Para mi contador».') : t('Ese comprobante ya estaba en «Para mi contador»: no se duplicó.'))
        })
        .catch(() => toast.error(t('La recepción se registró, pero no se pudo guardar en «Para mi contador». Puedes subirla ahí con su foto.')))
    }
  }

  const saveReceipt = async (decisions = {}) => {
    setPriceReview(null)
    try {
      const created = await createReceipt.mutateAsync({
        supplierId: supplier.id,
        data: {
          items: items.map((i) => ({
            productId: i.product.id,
            quantity:  i.quantity,
            unitCost:  i.unitCost ?? null,
            salePrice: i.salePrice ?? null,
            ...decisionFields(decisions, i.product.id),
            ...adoptFields(supplierDecisionsRef.current, i.product.id),
            ...(Object.keys(attributesDelta(i.product.attributes, lineAttributes(i))).length > 0
              ? { parameters: attributesDelta(i.product.attributes, lineAttributes(i)) } : {}),
            ...(i.lot && Object.keys(i.lot).length > 0 ? { lot: i.lot } : {}),
            ...expiryFields(i.product, i.expiry, i.expiryChoice),
            ...(can('canManageProducts') ? moreFields(i) : {}),
          })),
          totalAmount:       finalTotal,
          paymentMode,
          referenceDocument: referenceDocument.trim() || null,
          notes:             notes.trim() || null,
          withInvoice,
        },
      })
      try { localStorage.removeItem(draftKey) } catch {}
      if (invoice) afterInvoiceReceipt()
      toast.success(
        paymentMode === 'CREDIT'
          ? t('Recepción registrada — {amount} sumados a la deuda con {supplier}', { amount: formatPrice(finalTotal), supplier: supplier.name })
          : t('Recepción registrada — {amount} pagados al contado a {supplier}', { amount: formatPrice(finalTotal), supplier: supplier.name }),
        labelsAction(created),
      )
      onClose()
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  const inputCls = 'w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20'
  const totalItems = items.reduce((s, i) => s + (Number(i.quantity) || 0), 0)

  // Disable step-2 fields hasta que haya proveedor.
  const step2Disabled = !supplier

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-3 sm:p-4">
      <div className="flex w-full max-w-2xl flex-col rounded-2xl bg-white shadow-2xl max-h-[92vh]">

        {/* Header */}
        <div className="flex flex-shrink-0 items-center justify-between border-b border-gray-100 px-6 py-4">
          <div className="flex items-center gap-3">
            <PackagePlus size={20} className="text-emerald-600" />
            <h3 className="text-base font-bold text-gray-900">{simple ? t('Anotar lo que llegó') : t('Nueva recepción')}</h3>
          </div>
          <button onClick={handleClose} className="rounded-xl p-2 text-gray-400 hover:bg-gray-100">
            <X size={18} />
          </button>
        </div>

        {supplierReview && <SupplierChangeModal changes={supplierReview} onConfirm={reviewPrices} onCancel={() => setSupplierReview(null)} />}
        {priceReview && <PriceChangeModal changes={priceReview} onConfirm={saveReceipt} onCancel={() => setPriceReview(null)} />}
        <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-col">
          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">

            {simple && (
              <p className="rounded-xl bg-emerald-50 px-4 py-3 text-xs leading-relaxed text-emerald-800 ring-1 ring-emerald-100">
                {t('Anota de quién es, qué llegó y cuántas unidades. El stock sube al momento; los precios y la factura los completa el dueño.')}
              </p>
            )}

            {restoredBanner && (
              <div className="flex items-start justify-between gap-3 rounded-xl bg-blue-50 px-4 py-3 ring-1 ring-blue-100">
                <p className="text-xs leading-relaxed text-blue-700">
                  {fromPhotos ? (<>
                    <span className="font-semibold">{t('Esto es lo que leímos de tus fotos.')}</span>{' '}
                    {t('Revisa cantidades, costos y cómo se pagó. Nada entra al stock hasta que pulses «Registrar recepción».')}
                  </>) : (<>
                    <span className="font-semibold">{t('Retomaste una recepción guardada.')}</span>{' '}
                    {t('El carrito se guarda solo: puedes cerrar, crear productos en Productos y volver — nada se pierde.')}
                  </>)}
                </p>
                <button
                  type="button"
                  onClick={startFresh}
                  className="flex-shrink-0 text-xs font-semibold text-blue-700 underline hover:opacity-80"
                >
                  {t('Empezar de cero')}
                </button>
              </div>
            )}

            {canReadInvoice && (
              <button type="button" data-testid="receipt-read-invoice"
                onClick={() => { onClose(); navigate('/stock/recepcion-fotos') }}
                className="flex w-full items-center gap-3 rounded-xl border border-blue-200 bg-blue-50/60 px-4 py-3 text-left transition-colors hover:bg-blue-50">
                <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white"><Camera size={17} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-blue-900">{t('Leer la factura con una foto')}</span>
                  <span className="block text-xs text-blue-800/80">{photoStatus.pending
                    ? t('Tienes una lectura por revisar')
                    : t('Estoky copia los renglones y reconoce tus productos; tú revisas antes de registrar. También lee el PDF de la factura.')}</span>
                </span>
              </button>
            )}

            {/* ── Paso 1: proveedor ──────────────────────────────────────── */}
            <section>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-sm font-semibold text-gray-900">
                  1. {t('Proveedor')} <span className="text-red-500">*</span>
                </label>
                {supplier && (
                  <button type="button" onClick={() => setSupplier(null)}
                    className="text-xs font-semibold text-blue-600 hover:text-blue-700">
                    {t('Cambiar proveedor')}
                  </button>
                )}
              </div>

              {supplier ? (
                <div className="flex items-center gap-2 rounded-xl border border-blue-300 bg-blue-50 px-3 py-2">
                  <Truck size={16} className="text-blue-600" />
                  <span className="flex-1 text-sm font-semibold text-blue-900">{supplier.name}</span>
                  {supplier.ruc && (
                    <span className="font-mono text-xs text-blue-700">{taxIdLabel()} {supplier.ruc}</span>
                  )}
                  {!simple && Number(supplier.currentDebt ?? 0) > 0 && (
                    <span className="text-xs font-mono text-red-600">
                      {t('Deuda:')} {formatPrice(supplier.currentDebt)}
                    </span>
                  )}
                </div>
              ) : (
                <div className="relative">
                  <input
                    value={supplierQuery}
                    onChange={(e) => { setSupplierQuery(e.target.value); setShowSupplierDrop(true) }}
                    onFocus={() => setShowSupplierDrop(true)}
                    placeholder={t('Buscar proveedor...')}
                    className={inputCls}
                  />
                  {showSupplierDrop && (supplierResults.length > 0 || debouncedSupplier) && (
                    <div className="absolute z-20 mt-1 w-full rounded-xl border border-gray-100 bg-white shadow-xl max-h-56 overflow-y-auto">
                      {supplierResults.length === 0 ? (
                        <p className="px-4 py-3 text-sm text-gray-400">{t('Sin resultados')}</p>
                      ) : null}
                      {debouncedSupplier.trim() && !supplierResults.some((s) => s.name.toLowerCase() === debouncedSupplier.trim().toLowerCase()) && (
                        <button type="button" onClick={createSupplierInline} disabled={createSupplier.isPending} data-testid="receipt-new-supplier"
                          className="flex w-full items-center gap-2 border-b border-gray-100 px-4 py-2.5 text-left text-sm font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-60">
                          {createSupplier.isPending ? <Loader2 size={14} className="animate-spin" /> : <PackagePlus size={14} />}
                          {t('Crear proveedor «{name}»', { name: supplierQuery.trim() })}
                        </button>
                      )}
                      {supplierResults.length > 0 && (
                        <>{supplierResults.map((s) => (
                          <button key={s.id} type="button"
                            onClick={() => { setSupplier(s); setShowSupplierDrop(false); setSupplierQuery('') }}
                            className="flex w-full items-center justify-between px-4 py-2.5 text-left text-sm hover:bg-blue-50 first:rounded-t-xl last:rounded-b-xl">
                            <div>
                              <p className="font-semibold text-gray-900">{s.name}</p>
                              {s.ruc && <p className="font-mono text-xs text-gray-400">{taxIdLabel()} {s.ruc}</p>}
                            </div>
                            {!simple && Number(s.currentDebt ?? 0) > 0 && (
                              <span className="text-xs font-mono text-red-600">
                                {t('Deuda:')} {formatPrice(s.currentDebt)}
                              </span>
                            )}
                          </button>
                        ))}
                        <LoadMoreRow search={supplierSearch} />
                        </>
                      )}
                    </div>
                  )}
                  {newSupplierError && <p className="mt-1 text-xs text-red-600">{newSupplierError}</p>}
                </div>
              )}
            </section>

            {/* ── Paso 2: productos ──────────────────────────────────────── */}
            <section className={step2Disabled ? 'opacity-50 pointer-events-none' : ''}>
              <label className="mb-1.5 block text-sm font-semibold text-gray-900">
                2. {t('Productos recibidos')} <span className="text-red-500">*</span>
              </label>

              {step2Disabled ? (
                <p className="rounded-xl bg-gray-50 px-4 py-3 text-sm text-gray-500 ring-1 ring-gray-100">
                  {t('Elegí primero el proveedor para continuar.')}
                </p>
              ) : (
                <>
                  <div className="flex items-start gap-2">
                  <div className="relative flex-1">
                    <ScannerInput
                      value={productQuery}
                      onChange={(v) => { setProductQuery(v); setShowProductDrop(true) }}
                      onScan={handleScan}
                      placeholder={t('Buscar productos de {supplier}...', { supplier: supplier.name })}
                    />
                    {showProductDrop && debouncedProduct && (
                      <div className="absolute z-20 mt-1 w-full rounded-xl border border-gray-100 bg-white shadow-xl max-h-56 overflow-y-auto">
                        {productResults.length === 0 && (loadingProducts || fetchingProducts) ? (
                          <p className="px-4 py-3 text-sm text-gray-400">{t('Buscando...')}</p>
                        ) : productResults.length === 0 ? (
                          <div className="px-4 py-3 text-sm">
                            <p className="text-gray-500">{t('Sin resultados para "{q}"', { q: debouncedProduct })}</p>
                            {canCreateProduct && <button type="button"
                              onClick={() => openNewProduct(productQuery.trim())}
                              className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700">
                              <PackagePlus size={11} />
                              {t('Crear "{q}" como producto nuevo de {supplier}', { q: debouncedProduct, supplier: supplier.name })}
                            </button>}
                          </div>
                        ) : (
                          <>
                            {productResults.map((p) => (
                              <button key={p.id} type="button" onClick={() => addProduct(p, { focusQty: true })}
                                className="flex w-full items-center justify-between px-4 py-2.5 text-left text-sm hover:bg-blue-50 first:rounded-t-xl last:rounded-b-xl">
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
                                {!simple && (
                                  <span className="ml-2 flex-shrink-0 text-xs font-mono text-gray-500">
                                    {formatPrice(p.purchasePrice)}
                                  </span>
                                )}
                              </button>
                            ))}
                            <LoadMoreRow search={productSearch} />
                          </>
                        )}
                      </div>
                    )}
                  </div>
                  {/* Producto nuevo SIEMPRE a la vista: en la factura real hay
                      productos nuevos entre los recurrentes (caso William) */}
                  {canCreateProduct && <button
                    type="button"
                    onClick={() => openNewProduct(productQuery.trim())}
                    className="flex flex-shrink-0 items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm font-semibold text-blue-600 hover:bg-blue-50 transition-colors"
                    title={t('Crear un producto que aún no existe y agregarlo a esta recepción')}
                  >
                    <PackagePlus size={14} />
                    {t('Nuevo')}
                  </button>}
                  </div>


                  {/* Carrito */}
                  {items.length === 0 ? (
                    <p className="mt-2 text-xs text-gray-400">
                      {simple
                        ? t('Busca o escanea los productos que llegaron y pon cuántas unidades de cada uno.')
                        : t('Buscá productos arriba y se irán cargando acá con su precio de compra editable.')}
                    </p>
                  ) : (
                    <div className="mt-3 space-y-2">
                      {items.map((it) => (
                        <div
                          key={it.product.id}
                          ref={(el) => { lineRefs.current[it.product.id] = el }}
                          className={`rounded-xl border p-3 transition-all duration-500 ${
                            flashId === it.product.id
                              ? 'border-blue-300 bg-blue-50/70 ring-2 ring-blue-300/60'
                              : 'border-gray-100 bg-gray-50/60 ring-2 ring-transparent'
                          }`}>
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="break-words text-sm sm:truncate font-semibold text-gray-900">{it.product.name}</p>
                              <p className="font-mono text-[10px] text-gray-400">{it.product.sku}</p>
                            </div>
                            <div className="flex flex-shrink-0 items-center gap-1">
                              <button type="button" tabIndex={-1} data-testid="receipt-line-swap"
                                onClick={() => setSwapId((cur) => (cur === it.product.id ? null : it.product.id))}
                                aria-expanded={swapId === it.product.id}
                                title={t('Elegiste otro por error: cámbialo por el producto correcto')}
                                className={`flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold hover:bg-white ${swapId === it.product.id ? 'bg-white text-blue-700' : 'text-blue-600'}`}>
                                <Replace size={13} />
                                {t('Cambiar')}
                              </button>
                              <button type="button" tabIndex={-1} onClick={() => removeItem(it.product.id)} data-testid="receipt-line-remove"
                                title={t('Quitar de la recepción')}
                                className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-gray-500 hover:bg-white hover:text-red-600">
                                <Trash2 size={13} />
                                {t('Quitar')}
                              </button>
                            </div>
                          </div>
                          {swapId === it.product.id && (
                            <ReceiptSwapPicker
                              current={it.product}
                              showCost={!simple}
                              isForeign={isForeign}
                              canCreate={canCreateProduct}
                              onPick={(p) => replaceProduct(it.product.id, p)}
                              onCreate={(name) => openNewProduct(name)}
                              onCancel={() => setSwapId(null)}
                            />
                          )}

                          {simple ? (
                            <div className="mt-2">
                              <div className="max-w-xs"><QuantityInput
                                ref={(el) => { qtyRefs.current[it.product.id] = el }}
                                value={it.quantity}
                                onChange={(v) => changeQty(it.product.id, v)}
                                unit={it.product.unit || t('unidad')}
                                maxDecimals={3}
                              /></div>
                              <div className="mt-2">
                                <ExpiryField product={it.product} value={it.expiry} choice={it.expiryChoice} group="receipt-lines"
                                onChange={(iso, bad) => changeExpiry(it.product.id, iso, bad)}
                                onChoice={(c) => patchItem(it.product.id, { expiryChoice: c })} />
                              </div>
                            </div>
                          ) : (<>
                          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                            <QuantityInput
                              ref={(el) => { qtyRefs.current[it.product.id] = el }}
                              value={it.quantity}
                              onChange={(v) => changeQty(it.product.id, v)}
                              unit={it.product.unit || t('unidad')}
                              maxDecimals={3}
                            />
                            <PriceInput
                              value={it.unitCost}
                              onChange={(v) => changeUnitCost(it.product.id, v)}
                              maxDecimals={6}
                            />
                            <div className="flex items-center justify-end text-sm font-semibold text-gray-900 sm:justify-end">
                              {formatPrice((Number(it.quantity) || 0) * Number(it.unitCost ?? 0))}
                            </div>
                          </div>
                          <div className="mt-2">
                            <ExpiryField product={it.product} value={it.expiry} choice={it.expiryChoice} group="receipt-lines"
                              onChange={(iso, bad) => changeExpiry(it.product.id, iso, bad)}
                              onChoice={(c) => patchItem(it.product.id, { expiryChoice: c })} />
                          </div>
                          {/* Venta y margen EN VIVO con el costo tipeado: si el
                              proveedor subió el precio, acá mismo se decide (y ve)
                              cuánto queda de ganancia — sin ir a Productos. */}
                          {!it.product.priceIsVariable && (
                            <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-gray-100 pt-2 text-xs">
                              <span className="text-gray-500">
                                {t('venta')} <span className="font-semibold text-gray-800">{formatPrice(effSale(it))}</span>
                              </span>
                              <span className={`font-medium ${marginOf(it) > 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                                {t('margen')} {formatPrice(marginOf(it))}
                                {effSale(it) > 0 && ` · ${Math.round((marginOf(it) / effSale(it)) * 100)}%`}
                              </span>
                              <button type="button" onClick={() => toggleSale(it.product.id)}
                                className="ml-auto font-semibold text-blue-600 hover:text-blue-700">
                                {it.saleOpen ? t('dejar la venta como está') : t('cambiar la venta')}
                              </button>
                            </div>
                          )}
                          {it.saleOpen && !it.product.priceIsVariable && (
                            <div className="mt-2">
                              <PriceInput
                                label={t('Nuevo precio de venta')}
                                value={it.salePrice ?? Number(it.product.salePrice ?? 0)}
                                onChange={(v) => changeSalePrice(it.product.id, v)}
                                maxDecimals={6}
                              />
                            </div>
                          )}
                          {it.salePrice != null && Number(it.salePrice) !== Number(it.product.salePrice ?? 0) && (
                            <p className="mt-1.5 text-xs text-blue-600">
                              {t('El precio de venta pasará de {from} a', { from: formatPrice(it.product.salePrice) })}{' '}
                              <span className="font-semibold">{formatPrice(it.salePrice)}</span>
                            </p>
                          )}
                          {/* Producto habitual de otro proveedor: es el MISMO producto —
                              el stock se suma y la compra queda a nombre de este proveedor. */}
                          {isForeign(it.product) && (
                            <p className="mt-1.5 text-xs font-medium text-violet-600">
                              {t('Habitual de {other} — es el mismo producto: el stock se suma y esta compra queda a nombre de', { other: it.product.supplierName ?? t('otro proveedor') })}{' '}
                              <span className="font-semibold">{supplier?.name}</span>
                              {can('canManageProducts') && <>. {t('Al guardar te preguntamos si cambia de proveedor.')}</>}
                            </p>
                          )}
                          {can('canManageProducts') && (
                            <div className="mt-2" data-testid="receipt-line-lot">
                              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-violet-700">
                                <input type="checkbox" checked={!!it.lotOpen} onChange={() => toggleLot(it.product.id)} data-testid="receipt-line-lot-toggle" className="h-3.5 w-3.5 rounded border-gray-300 text-violet-600" />
                                {t('Esta compra viene distinta')}
                              </label>
                              {it.lotOpen && (
                                <div className="mt-1.5 rounded-lg bg-violet-50/60 p-2.5">
                                  <p className="mb-2 text-xs text-gray-600">{t('Entra como lote aparte, al mismo precio. Lo que ya tienes de este producto no cambia, y al vender se elige de cuál.')}</p>
                                  <LotFields value={it.lot ?? {}} onChange={(lot) => changeLineLotParams(it.product.id, lot)} lots={it.product.lots ?? []} />
                                </div>
                              )}
                            </div>
                          )}
                          {can('canManageProducts') && (
                            <div className="mt-1.5" data-testid="receipt-line-more">
                              <button type="button" tabIndex={-1} onClick={() => patchItem(it.product.id, { moreOpen: !it.moreOpen })}
                                aria-expanded={!!it.moreOpen} data-testid="receipt-line-more-toggle"
                                className="flex items-center gap-1 text-xs font-semibold text-gray-500 hover:text-gray-700">
                                {t('Más')} {it.moreOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                              </button>
                              {it.moreOpen && (
                                <div className="mt-1.5 grid grid-cols-1 gap-2 rounded-lg bg-white p-2.5 sm:grid-cols-2">
                                  <QuantityInput label={t('Stock mínimo')} unit={it.product.unit || t('unidad')} maxDecimals={3}
                                    value={it.minStock ?? Number(it.product.minStock ?? 0)}
                                    onChange={(v) => patchItem(it.product.id, { minStock: v })} />
                                  <label className="block text-sm">
                                    <span className="mb-1 block text-xs font-medium text-gray-600">{t('Código de barras')}</span>
                                    <input type="text" maxLength={64} data-testid="receipt-line-barcode"
                                      value={it.barcode ?? it.product.barcode ?? ''}
                                      onChange={(e) => patchItem(it.product.id, { barcode: e.target.value })}
                                      className={inputCls} />
                                  </label>
                                  <p className="text-[11px] text-gray-400 sm:col-span-2">{t('Se guardan en el producto al registrar la recepción.')}</p>
                                </div>
                              )}
                            </div>
                          )}
                          {/* El costo tipeado pasa a ser el precio de compra del producto:
                              decirlo acá, no sorprender después en Productos. */}
                          {it.unitCost != null
                            && Number(it.unitCost) !== Number(it.product.purchasePrice ?? 0) && (
                            <p className="mt-1.5 text-xs text-blue-600">
                              {t('Antes lo pagabas {from}, ahora', { from: formatPrice(it.product.purchasePrice) })}{' '}
                              <span className="font-semibold">{formatPrice(it.unitCost)}</span>
                            </p>
                          )}
                          {(() => {
                            const hit = supplier ? cheaperThanCost(otherOffers[it.product.id], supplier.id, it.unitCost) : null
                            return hit && (
                              <p className="mt-1 flex items-start gap-1 text-xs font-medium text-amber-700" data-testid="receipt-line-cheaper">
                                <TrendingDown size={12} className="mt-0.5 flex-shrink-0" />
                                <span>{t('Ojo: a {supplier} se lo compraste a {price} el {date} ({extra} menos por unidad).', {
                                  supplier: hit.best.supplierName, price: formatPrice(hit.best.unitCost),
                                  date: formatNumericDate(hit.best.date), extra: formatPrice(hit.extra),
                                })}</span>
                              </p>
                            )
                          })()}
                          {it.unitCost != null && !it.product.priceIsVariable
                            && effSale(it) > 0 && Number(it.unitCost) >= effSale(it) && (
                            <p className="mt-1 flex items-center gap-1 text-xs font-medium text-amber-600">
                              <AlertTriangle size={11} className="flex-shrink-0" />
                              {t('Este costo iguala o supera el precio de venta ({price}) — revisá el margen', { price: formatPrice(effSale(it)) })}
                            </p>
                          )}
                          </>)}
                        </div>
                      ))}
                      <p className="text-xs text-gray-400">
                        {t('{n} producto(s)', { n: items.length })} · {t('{n} ítem(s)', { n: formatQty(totalItems) })}
                      </p>
                    </div>
                  )}
                </>
              )}
            </section>

            {!simple && can('canManageProducts') && items.length > 0 && (
              <section className={step2Disabled ? 'opacity-50 pointer-events-none' : ''}>
                <button type="button" onClick={() => setParamsOpen((v) => !v)} aria-expanded={paramsOpen} data-testid="receipt-params-toggle"
                  className="flex w-full items-center justify-between gap-2 rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-left text-sm font-semibold text-gray-700 hover:bg-gray-50">
                  <span>{t('Parámetros de estos productos')} <span className="font-normal text-gray-400">({t('opcional')})</span></span>
                  <span className="flex items-center gap-2 text-xs font-medium text-blue-600">
                    {parameterChanges > 0 && t('{n} con cambios', { n: parameterChanges })}
                    {paramsOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                  </span>
                </button>
                {paramsOpen && (
                  <div className="mt-2">
                    <ReceiptParameters onChange={changeAttributes}
                      lines={items.map((i) => ({ id: i.product.id, name: i.product.name, sku: i.product.sku, attributes: lineAttributes(i) }))} />
                  </div>
                )}
              </section>
            )}

            {/* ── Forma de pago + total + factura ────────────────────────── */}
            {!simple && <section className={step2Disabled ? 'opacity-50 pointer-events-none' : ''}>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                {t('Forma de pago')} <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setPaymentMode('CASH')}
                  className={`rounded-xl border px-3 py-2 text-sm font-semibold transition-colors ${
                    paymentMode === 'CASH'
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                      : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                  }`}>
                  {t('Al contado')}
                </button>
                <button type="button" onClick={() => setPaymentMode('CREDIT')}
                  className={`rounded-xl border px-3 py-2 text-sm font-semibold transition-colors ${
                    paymentMode === 'CREDIT'
                      ? 'border-amber-500 bg-amber-50 text-amber-700'
                      : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                  }`}>
                  {t('A crédito (suma deuda)')}
                </button>
              </div>
            </section>}

            {!simple && <section className={step2Disabled ? 'opacity-50 pointer-events-none' : ''}>
              <PriceInput
                label={<>{t('Monto total de la compra')} <span className="text-red-500">*</span></>}
                value={totalAmount}
                onChange={(v) => { setTotalAmount(v); setTotalTouched(true) }}
                maxDecimals={2}
                helperText={
                  computedTotal > 0 && totalTouched && Math.abs(computedTotal - (totalAmount ?? 0)) > 0.005
                    ? t('Diferencia con la suma de líneas: {sum}', { sum: formatPrice(computedTotal) })
                    : t('Se autocalcula desde las líneas — podés sobrescribirlo si la factura cobró distinto')
                }
              />
              {invoice && <InvoiceBalance balance={invoiceBalance({ sum: computedTotal, total: invoice.total, subtotal: invoice.subtotal, tax: invoice.tax })} invoice={invoice} />}
            </section>}

            <section className={step2Disabled ? 'opacity-50 pointer-events-none' : ''}>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                {t('Referencia (factura / guía)')} {paymentMode === 'CREDIT' && <span className="text-gray-400">{t('(recomendado)')}</span>}
              </label>
              <input
                value={referenceDocument}
                onChange={(e) => setReferenceDocument(e.target.value)}
                maxLength={100}
                placeholder={t('Factura 0023-001234')}
                className={`${inputCls} ${refDuplicated ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20' : ''}`}
                aria-invalid={refDuplicated || undefined}
              />
              <ReferenceCheckHint result={refCheck.result} checking={refCheck.checking} supplierName={supplier?.name} />
              <label className={`mt-2.5 flex cursor-pointer items-start gap-2.5 rounded-xl border px-3 py-2.5 transition-colors ${withInvoice ? 'border-emerald-300 bg-emerald-50' : 'border-gray-200 bg-white hover:bg-gray-50'}`}>
                <input type="checkbox" checked={withInvoice} onChange={(e) => chooseWithInvoice(e.target.checked)}
                  data-testid="receipt-with-invoice" className="mt-0.5 h-4 w-4 flex-shrink-0 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500" />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-gray-900">{t('Esta compra vino con factura')}</span>
                  <span className="block text-xs text-gray-500">{t('Lo que entra queda como «stock con factura»: es lo que después puedes facturar al vender.')}</span>
                </span>
              </label>
            </section>

            {invoice && isOwner && !simple && (
              <label className={`flex cursor-pointer items-start gap-2.5 rounded-xl border px-3 py-2.5 transition-colors ${alsoVoucher ? 'border-blue-300 bg-blue-50' : 'border-gray-200 bg-white hover:bg-gray-50'}`}>
                <input type="checkbox" checked={alsoVoucher} onChange={(e) => setAlsoVoucher(e.target.checked)}
                  data-testid="receipt-also-voucher" className="mt-0.5 h-4 w-4 flex-shrink-0 rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-gray-900">{t('Guardar también en «Para mi contador»')}</span>
                  <span className="block text-xs text-gray-500">{t('La factura queda en la lista de comprobantes del mes con estos mismos datos, sin volver a subirla.')}</span>
                </span>
              </label>
            )}

            <section className={step2Disabled ? 'opacity-50 pointer-events-none' : ''}>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">{t('Notas (opcional)')}</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                className={`${inputCls} resize-none`}
              />
            </section>

            {/* Resumen */}
            {simple && supplier && items.length > 0 && (
              <div className="rounded-xl bg-gray-50 px-4 py-3 text-sm ring-1 ring-gray-100">
                <p className="font-semibold text-gray-800">{t('Resumen')}</p>
                <p className="mt-1 text-gray-600">
                  {t('{n} producto(s) ({units} unidades) de', { n: items.length, units: formatQty(totalItems) })}{' '}
                  <span className="font-semibold">{supplier.name}</span>. {t('El stock sube al anotarla; el dueño pondrá el costo.')}
                </p>
              </div>
            )}
            {!simple && supplier && items.length > 0 && finalTotal > 0 && (
              <div className="rounded-xl bg-gray-50 px-4 py-3 text-sm ring-1 ring-gray-100">
                <p className="font-semibold text-gray-800">{t('Resumen')}</p>
                <p className="mt-1 text-gray-600">
                  {t('{n} producto(s) ({units} unidades) de', { n: items.length, units: totalItems })}{' '}
                  <span className="font-semibold">{supplier.name}</span> {t('por')}{' '}
                  <span className="font-mono font-semibold">{formatPrice(finalTotal)}</span>{' '}
                  {paymentMode === 'CREDIT'
                    ? <>{t('al')} <span className="font-semibold text-amber-700">{t('crédito')}</span>. {t('Se sumará a la deuda con el proveedor.')}</>
                    : <>{t('al')} <span className="font-semibold text-emerald-700">{t('contado')}</span>. {t('No genera cuenta por pagar.')}</>}
                </p>
              </div>
            )}

            {error && (
              <p className="flex items-start gap-2 rounded-xl bg-red-50 px-3 py-2.5 text-sm text-red-600 ring-1 ring-red-100">
                <AlertTriangle size={14} className="mt-0.5 flex-shrink-0" />{error}
              </p>
            )}
          </div>

          <div className="flex flex-shrink-0 justify-end gap-2 border-t border-gray-100 px-6 py-4">
            <button type="button" onClick={handleClose}
              className="rounded-xl px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100">
              {t('Cancelar')}
            </button>
            <button type="submit" disabled={submitting}
              className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white shadow-sm shadow-emerald-600/30 hover:bg-emerald-700 disabled:opacity-60">
              {submitting && <Loader2 size={14} className="animate-spin" />}
              {submitting ? t('Registrando...') : simple ? t('Anotar entrada') : t('Registrar recepción')}
            </button>
          </div>
        </form>
      </div>

      {/* Producto nuevo con el modal COMPLETO (código de proveedor, stock
          mínimo, marca…). El proveedor va FIJO (el de esta recepción), el
          stock inicial se oculta (lo suma la recepción) y el creado cae al
          carrito — que además ya persiste como borrador. */}
      {newProductOpen && supplier && (
        <ProductFormModal
          product={null}
          onClose={() => setNewProductOpen(false)}
          receiptContext={{
            supplier,
            initialName: newProductName,
            onCreated: (p) => {
              // Creado desde «Cambiar»: entra en lugar del producto equivocado.
              if (swapId && itemsRef.current.some((i) => i.product.id === swapId)) { replaceProduct(swapId, p); return }
              addProduct(p, { focusQty: true })
              toast.success(t('{name} creado y agregado — escribí su costo en la línea', { name: p.name }))
            },
          }}
        />
      )}
    </div>
  )
}
