import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle, ArrowLeft, Camera, CheckCircle2, Eye, FileText, ImagePlus, Loader2, RotateCcw, Save, Sparkles, Trash2, X,
} from 'lucide-react'
import { toast } from 'sonner'
import { photoLoadsApi } from '../services/endpoints/photoLoads'
import { vouchersApi } from '../services/endpoints/vouchers'
import { useAuth } from '../context/AuthContext'
import Estoky from '../components/ui/Estoky'
import VoucherSteps from '../components/vouchers/VoucherSteps'
import VoucherInput from '../components/vouchers/VoucherFields'
import { reviewFields } from '../utils/voucherFields'
import { getErrorCode, getErrorMessage } from '../utils/handleApiError'
import { shrinkImage } from '../utils/productImage'
import { formatPrice } from '../utils/formatMoney'
import { MAX_PDF_BYTES, MAX_PHOTO_BYTES, isPdfFile } from '../utils/photoLoad'
import {
  WARNING_TEXT, addPiece, buildConfirmBody, cleanColumns, currentPeriod, genericColumns, isPeriod, missingColumns,
  newExtras, periodLabel, reviewSummary, rowWarnings, toVoucherRows, toggleColumn,
} from '../utils/vouchers'
import { useLang, useT } from '../i18n'

/**
 * «Para mi contador» · las fotos (notas 300 y 301, 23-dic-2026). El dueño fotografía sus facturas y boletas, o la
 * hoja donde las anota; Estoky devuelve una fila por comprobante y él las revisa antes de guardar.
 *
 *   photos  → hasta 10 fotos, reducidas aquí antes de subir (original y cuaderno se pueden mezclar)
 *   reading → Estoky lee (el servidor responde enseguida; aquí se pregunta cada 3 s)
 *   review  → tabla editable, una fila por comprobante, con su foto al lado; amarillo = vacío o dudoso
 *
 * Nada se guarda sin confirmar. Lo que no se leyó queda vacío: aquí no se calcula ni se completa.
 * ?lado=ventas = ventas anotadas a mano que no están en el sistema.
 */

async function prepare(file) {
  // El PDF de la factura electrónica va tal cual (24-dic-2026): no se puede reducir aquí.
  if (isPdfFile(file)) {
    if (file.size > MAX_PDF_BYTES) throw new Error('PDF_TOO_BIG')
    return file
  }
  for (const [maxPx, quality] of [[1700, 0.85], [1500, 0.75], [1300, 0.65], [1100, 0.55]]) {
    const out = await shrinkImage(file, { maxPx, quality })
    if (out.size <= MAX_PHOTO_BYTES) return out
  }
  throw new Error('La foto pesa demasiado')
}
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export default function VoucherPhotoPage() {
  const t = useT()
  const { lang } = useLang()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { user } = useAuth()
  const sales = params.get('lado') === 'ventas'
  const kind = sales ? 'VOUCHER_SALE' : 'VOUCHER'
  const period = isPeriod(params.get('mes')) ? params.get('mes') : currentPeriod()
  const back = `/comprobantes?mes=${period}`
  const rucDigits = !user?.countryCode || user.countryCode === 'PE' ? 11 : null

  const [stage, setStage] = useState('loading')
  const [status, setStatus] = useState(null)
  const [photos, setPhotos] = useState([]) // [{ id, file, url }]
  const [progress, setProgress] = useState(null)
  const [error, setError] = useState(null)
  const [loadId, setLoadId] = useState(null)
  const [loadKind, setLoadKind] = useState(kind)
  const [rows, setRows] = useState([])
  const [extraLabels, setExtraLabels] = useState([])
  const [settings, setSettings] = useState(null)
  const [shown, setShown] = useState(null) // key de la fila cuya foto se ve
  const [zoom, setZoom] = useState(null) // url de la foto ampliada (móvil)
  const [asking, setAsking] = useState(null) // columna vacía en todos por la que se pregunta
  const [answered, setAnswered] = useState([]) // columnas ya contestadas en esta carga
  const [focusKey, setFocusKey] = useState(null) // «La lleno yo»: campo a resaltar
  const [saving, setSaving] = useState(false)
  const alive = useRef(true)
  useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])

  const reviewingSales = loadKind === 'VOUCHER_SALE'
  const columns = useMemo(
    () => (reviewingSales ? settings?.saleColumns : settings?.purchaseColumns) ?? genericColumns(reviewingSales),
    [settings, reviewingSales])
  const fields = useMemo(() => reviewFields(columns, reviewingSales), [columns, reviewingSales])
  const options = useMemo(() => ({ rucDigits }), [rucDigits])

  const openReview = useCallback((load) => {
    setLoadId(load.id)
    setLoadKind(load.kind ?? kind)
    const list = toVoucherRows(load.vouchers?.vouchers ?? [])
    setRows(list)
    setExtraLabels(load.vouchers?.extraLabels ?? [])
    setShown(list[0]?.key ?? null)
    setAnswered([])
    setStage('review')
  }, [kind])

  const follow = useCallback(async (id) => {
    setLoadId(id)
    setStage('reading')
    for (let i = 0; i < 200 && alive.current; i += 1) {
      await wait(3000)
      let load
      try {
        load = (await photoLoadsApi.get(id)).data.data
      } catch {
        continue // un corte de red no cancela la lectura
      }
      if (!alive.current) return
      if (load.status === 'ANALYZED') { openReview(load); return }
      if (load.status === 'FAILED') {
        setError({ message: load.errorMessage || t('No pudimos leer las fotos. Inténtalo otra vez.'), notCounted: true })
        setStage('photos')
        return
      }
    }
  }, [openReview, t])

  useEffect(() => {
    let cancelled = false
    vouchersApi.settings().then((r) => { if (!cancelled) setSettings(r.data.data) }).catch(() => {})
    photoLoadsApi.status(kind).then((r) => {
      if (cancelled) return
      const s = r.data.data
      setStatus(s)
      if (s.pending?.status === 'ANALYZED') openReview(s.pending)
      else if (s.pending?.status === 'ANALYZING') follow(s.pending.id)
      else setStage('photos')
    }).catch((e) => {
      if (cancelled) return
      setError({ message: getErrorMessage(e) })
      setStage('photos')
    })
    return () => { cancelled = true }
    // sólo al entrar
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ── 1. Fotos ───────────────────────────────────────────────────────────────
  const maxPhotos = status?.maxPhotos ?? 10
  const remaining = status?.remaining ?? 0
  const canRead = status?.enabled === true && remaining > 0
  const addFiles = (fileList) => {
    const files = Array.from(fileList ?? []).filter((f) => f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name) || isPdfFile(f))
    if (files.length === 0) return
    setError(null)
    setPhotos((prev) => {
      const room = maxPhotos - prev.length
      if (files.length > room) toast.message(t('Máximo {n} fotos cada vez.', { n: maxPhotos }))
      return [...prev, ...files.slice(0, Math.max(0, room)).map((file) => ({
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, file, pdf: isPdfFile(file), url: isPdfFile(file) ? null : URL.createObjectURL(file),
      }))]
    })
  }
  const removePhoto = (id) => setPhotos((prev) => {
    const gone = prev.find((p) => p.id === id)
    if (gone?.url) URL.revokeObjectURL(gone.url)
    return prev.filter((p) => p.id !== id)
  })

  const send = async () => {
    if (photos.length === 0 || progress) return
    setError(null)
    setProgress({ sent: 0, total: photos.length })
    let id = null
    try {
      id = (await photoLoadsApi.create(kind)).data.data.id
      for (let i = 0; i < photos.length; i += 1) {
        const small = await prepare(photos[i].file)
        await photoLoadsApi.addPhoto(id, small)
        if (!alive.current) return
        setProgress({ sent: i + 1, total: photos.length })
      }
      await photoLoadsApi.analyze(id)
      setProgress(null)
      follow(id)
    } catch (e) {
      setProgress(null)
      if (id) photoLoadsApi.discard(id).catch(() => {})
      const code = getErrorCode(e)
      setError({
        message: e?.response ? getErrorMessage(e)
          : e?.message === 'PDF_TOO_BIG' ? t('Ese PDF pesa demasiado (máximo 5 MB). Sácale una foto a la factura.')
          : t('No se pudieron subir las fotos. Revisa tu conexión e inténtalo otra vez.'),
        limit: code === 'PHOTO_LOAD_LIMIT',
      })
    }
  }

  // ── 2. Revisión ────────────────────────────────────────────────────────────
  const setRow = (next) => setRows((prev) => prev.map((r) => (r.key === next.key ? next : r)))
  const summary = useMemo(() => reviewSummary(rows, options), [rows, options])
  const offered = useMemo(() => newExtras(extraLabels, columns, settings?.dismissedExtras), [extraLabels, columns, settings])
  const shownRow = rows.find((r) => r.key === shown) ?? null
  const photoOf = (row) => (row ? photos[row.photo - 1]?.url ?? null : null)

  const saveSettings = async (patch) => {
    const body = {
      purchaseColumns: cleanColumns(settings?.purchaseColumns ?? genericColumns(false), false),
      saleColumns: cleanColumns(settings?.saleColumns ?? genericColumns(true), true),
      accountantName: settings?.accountantName ?? null, accountantPhone: settings?.accountantPhone ?? null,
      accountantEmail: settings?.accountantEmail ?? null, salesTaxPercent: settings?.salesTaxPercent ?? null,
      dismissedExtras: settings?.dismissedExtras ?? [], ...patch,
    }
    const saved = (await vouchersApi.saveSettings(body)).data.data
    setSettings(saved)
    return saved
  }
  const columnsPatch = (next) => (reviewingSales ? { saleColumns: cleanColumns(next, true) } : { purchaseColumns: cleanColumns(next, false) })

  const answerExtra = async (label, yes) => {
    try {
      if (yes) {
        await saveSettings(columnsPatch(addPiece(columns, `EXTRA:${label}`, reviewingSales)))
        toast.success(t('Listo: «{name}» ya es una columna de tu Excel.', { name: label }))
      } else {
        await saveSettings({ dismissedExtras: [...(settings?.dismissedExtras ?? []), label] })
      }
    } catch (e) {
      toast.error(getErrorMessage(e))
    }
  }

  const persist = async () => {
    setSaving(true)
    try {
      const result = (await vouchersApi.confirm(loadId, buildConfirmBody(rows, period))).data.data
      photos.forEach((p) => { if (p.url) URL.revokeObjectURL(p.url) })
      const month = result.periods?.includes(period) || !result.periods?.length ? period : result.periods[result.periods.length - 1]
      navigate(`/comprobantes?mes=${month}&guardados=${result.saved}${result.skippedDuplicates ? `&repetidos=${result.skippedDuplicates}` : ''}`)
    } catch (e) {
      toast.error(getErrorMessage(e))
      setSaving(false)
    }
  }

  /** Antes de guardar: por cada columna encendida que quedó vacía en todos, se pregunta qué hacer. */
  const save = (skipKeys = answered) => {
    if (saving || summary.count === 0) return
    const pending = missingColumns(columns, rows).find((c) => !skipKeys.includes(c.key))
    if (pending) { setAsking(pending); return }
    persist()
  }
  const answerMissing = async (choice) => {
    const column = asking
    const done = [...answered, column.key]
    setAnswered(done)
    setAsking(null)
    if (choice === 'FILL') {
      const field = column.key === 'DOC' ? 'number' : fields.find((f) => f.field.toLowerCase() === `extra:${column.key.slice(6)}`.toLowerCase())?.field
        ?? { DATE: 'issueDate', TYPE: 'docType', TAX_ID: 'taxId', PARTY: 'partyName', TAXABLE: 'taxable', TAX: 'tax', TOTAL: 'total',
          CURRENCY: 'currency', EXCHANGE_RATE: 'exchangeRate', OTHER_CHARGES: 'otherCharges', PAYMENT_METHOD: 'paymentMethod', NOTES: 'notes' }[column.key]
      setFocusKey(field)
      setTimeout(() => {
        const el = Array.from(document.querySelectorAll(`[data-field="${field}"]`)).find((n) => n.offsetParent !== null)
        el?.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' })
        el?.focus({ preventScroll: true })
      }, 60)
      return
    }
    if (choice === 'REMOVE') {
      try {
        await saveSettings(columnsPatch(toggleColumn(columns, column.key)))
      } catch (e) {
        toast.error(getErrorMessage(e))
        return
      }
    }
    save(done)
  }

  const discard = async () => {
    if (!window.confirm(t('¿Descartar esta lectura? Las fotos ya se leyeron: no se recupera.'))) return
    try { await photoLoadsApi.discard(loadId) } catch { /* ya no está */ }
    navigate(back)
  }

  const step = stage === 'review' ? 2 : 1

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(back)}
            className="flex items-center gap-1.5 rounded-xl border border-gray-200 px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50">
            <ArrowLeft size={14} />
            <span className="hidden sm:inline">{t('Volver')}</span>
          </button>
          <div className="min-w-0">
            <h2 className="text-xl font-bold leading-tight text-gray-900 sm:text-2xl">
              {sales || reviewingSales ? t('Fotos de tus ventas a mano') : t('Fotos de tus compras')}
            </h2>
            <p className="flex items-center gap-1 text-xs font-medium text-blue-600"><Estoky size={16} animated={false} />{t('Con Estoky, la IA de Eazy Stock')}</p>
          </div>
        </div>
        <div className="xl:w-[600px]"><VoucherSteps current={step} /></div>
      </div>

      {stage === 'loading' && (
        <div className="flex items-center justify-center py-24 text-gray-400"><Loader2 className="animate-spin" size={28} /></div>
      )}

      {/* ── 1. Toma las fotos ── */}
      {stage === 'photos' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-4">
            {error && (error.limit ? <LimitBox t={t} message={error.message} /> : (
              <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-100">
                <p className="font-semibold">{error.message}</p>
                {error.notCounted && <p className="mt-0.5 text-xs">{t('Esta lectura no se descontó: puedes intentarlo otra vez.')}</p>}
              </div>
            ))}
            {status && !status.enabled && (
              <p className="rounded-xl bg-gray-100 px-4 py-3 text-sm text-gray-600">{t('La lectura de fotos no está disponible en este momento. Inténtalo más tarde.')}</p>
            )}
            {status?.enabled && remaining === 0 && !error?.limit && <LimitBox t={t} />}

            <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-bold text-gray-900">{t('Tus fotos')} <span className="font-medium text-gray-400">{photos.length} / {maxPhotos}</span></p>
                <div className="flex flex-wrap gap-2">
                  <label className={`flex cursor-pointer items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-bold text-blue-700 hover:bg-blue-100 ${photos.length >= maxPhotos || progress || !canRead ? 'pointer-events-none opacity-40' : ''}`}>
                    <Camera size={16} />{t('Tomar foto')}
                    <input type="file" accept="image/*" capture="environment" className="hidden" data-testid="voucher-photo-camera"
                      onChange={(e) => { addFiles(e.target.files); e.target.value = '' }} />
                  </label>
                  <label className={`flex cursor-pointer items-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-bold text-gray-700 hover:bg-gray-50 ${photos.length >= maxPhotos || progress || !canRead ? 'pointer-events-none opacity-40' : ''}`}>
                    <ImagePlus size={16} />{t('Elegir fotos o PDF')}
                    <input type="file" accept="image/*,application/pdf" multiple className="hidden" data-testid="voucher-photo-files"
                      onChange={(e) => { addFiles(e.target.files); e.target.value = '' }} />
                  </label>
                </div>
              </div>
              {photos.length === 0 ? (
                <div className="rounded-xl border-2 border-dashed border-gray-200 px-6 py-14 text-center text-sm text-gray-400">
                  {sales
                    ? t('Sácale una foto a tus boletas o a la hoja donde anotas lo que vendiste.')
                    : t('Sácale una foto a tus facturas y boletas, o a la hoja del cuaderno donde las anotas. Puedes mezclar.')}
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 xl:grid-cols-5">
                  {photos.map((p, i) => (
                    <div key={p.id} className="relative overflow-hidden rounded-xl bg-gray-100 ring-1 ring-gray-200">
                      {p.pdf ? (
                        <div className="flex aspect-[3/4] w-full flex-col items-center justify-center gap-2 px-2 text-center text-gray-500" data-testid="voucher-photo-pdf">
                          <FileText size={28} className="text-red-500" />
                          <span className="w-full truncate text-xs font-semibold">{p.file.name}</span>
                        </div>
                      ) : <img src={p.url} alt={t('Foto {n}', { n: i + 1 })} className="aspect-[3/4] w-full object-cover" />}
                      <span className="absolute left-1.5 top-1.5 rounded-md bg-black/60 px-1.5 py-0.5 text-[11px] font-bold text-white">{i + 1}</span>
                      {!progress && (
                        <button onClick={() => removePhoto(p.id)} aria-label={t('Quitar foto')}
                          className="absolute right-1.5 top-1.5 rounded-full bg-white/90 p-1 text-gray-700 shadow hover:bg-white"><X size={14} /></button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <button onClick={send} disabled={photos.length === 0 || !!progress || !canRead} data-testid="voucher-photo-read"
                className="flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/30 hover:bg-blue-700 disabled:opacity-40">
                {progress ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                {progress ? t('Subiendo foto {a} de {b}…', { a: Math.min(progress.sent + 1, progress.total), b: progress.total })
                  : t('Leer mis comprobantes')}
              </button>
              {canRead && !progress && (
                <span className="text-sm text-gray-500">
                  {remaining === 1 ? t('Te queda 1 lectura este mes.') : t('Te quedan {n} lecturas este mes.', { n: remaining })}
                </span>
              )}
            </div>
          </div>

          <aside className="flex flex-col gap-3 lg:pt-1">
            <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
              <p className="text-sm font-bold text-gray-900">{t('Cómo funciona')}</p>
              <ol className="mt-3 space-y-3 text-sm text-gray-600">
                {[
                  'Toma las fotos: tus facturas y boletas, o la hoja donde las anotas. Hasta 10 cada vez.',
                  'Revisa: Estoky te muestra una fila por comprobante, con su foto al lado. Lo dudoso va en amarillo.',
                  'Descarga tu Excel del mes o mándaselo a tu contador.',
                ].map((text, i) => (
                  <li key={text} className="flex gap-3">
                    <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-blue-700">{i + 1}</span>
                    <span>{t(text)}</span>
                  </li>
                ))}
              </ol>
              <p className="mt-4 rounded-xl bg-gray-50 px-3 py-2.5 text-xs text-gray-500">
                {t('Es una ayuda para pasar tus comprobantes en limpio: Estoky copia lo que ve y nunca completa un importe. No reemplaza a tu contador ni presenta nada ante la administración tributaria.')}
              </p>
            </div>
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <p className="flex items-center gap-2 font-bold"><AlertTriangle size={15} />{t('Para que lea bien')}</p>
              <ul className="mt-2 space-y-1">
                {['El comprobante entero, de frente y con buena luz', 'Sin dedos ni sombras encima de los números', 'Un comprobante por foto; del cuaderno, una hoja por foto', 'A mano también vale, con letra clara'].map((tip) => (
                  <li key={tip} className="flex items-start gap-2"><CheckCircle2 size={14} className="mt-0.5 flex-shrink-0 text-amber-600" />{t(tip)}</li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      )}

      {stage === 'reading' && (
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-gray-100 bg-white px-6 py-20 text-center shadow-sm">
          <Estoky size={96} mood="lee" />
          <p className="text-lg font-bold text-gray-900">{t('Estoky está leyendo tus comprobantes…')}</p>
          <p className="max-w-md text-sm text-gray-500">{t('Suele tardar menos de un minuto. Puedes dejar esta pantalla abierta o volver luego: la lectura te espera aquí.')}</p>
        </div>
      )}

      {/* ── 2. Revisa ── */}
      {stage === 'review' && (
        <div className="flex flex-col gap-4">
          {rows.length === 0 ? (
            <div className="rounded-2xl border border-gray-100 bg-white px-6 py-16 text-center shadow-sm">
              <p className="text-lg font-bold text-gray-900">{t('No encontramos comprobantes en esas fotos')}</p>
              <p className="mx-auto mt-1 max-w-md text-sm text-gray-500">{t('Prueba con fotos más de frente y con más luz. Esta lectura no se guarda.')}</p>
              <button onClick={async () => { try { await photoLoadsApi.discard(loadId) } catch { /* ya no está */ } setPhotos([]); setStage('photos'); photoLoadsApi.status(kind).then((r) => setStatus(r.data.data)).catch(() => {}) }}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700">
                <RotateCcw size={15} />{t('Tomar otras fotos')}
              </button>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-gray-900">
                    {rows.length === 1 ? t('Estoky encontró 1 comprobante.') : t('Estoky encontró {n} comprobantes.', { n: rows.length })}
                  </p>
                  <p className="text-sm text-gray-500">
                    {t('Corrige lo que haga falta. Lo que va en amarillo está vacío o Estoky no lo leyó seguro: nada se completa solo.')}
                  </p>
                </div>
                <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600">
                  {t('Los que no tengan fecha van a {month}', { month: periodLabel(period, lang) })}
                </span>
              </div>

              {offered.length > 0 && (
                <div className="flex flex-col gap-3 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 sm:flex-row sm:items-center" data-testid="voucher-extra-offer">
                  <p className="flex min-w-0 flex-1 items-center gap-3 text-sm text-blue-900">
                    <span className="flex-shrink-0"><Estoky size={36} mood="hola" animated={false} /></span>
                    <span>
                    <span className="font-bold">{t('Vi este dato en tus facturas: «{name}».', { name: offered[0] })}</span>{' '}
                    {t('¿Lo quieres como columna?')}
                    </span>
                  </p>
                  <div className="flex gap-2">
                    <button onClick={() => answerExtra(offered[0], true)} className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-bold text-white hover:bg-blue-700">{t('Sí, añádela')}</button>
                    <button onClick={() => answerExtra(offered[0], false)} className="rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-sm font-bold text-blue-700 hover:bg-blue-50">{t('No, gracias')}</button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
                {/* PC: la tabla */}
                <div className="hidden overflow-x-auto rounded-2xl border border-gray-100 bg-white shadow-sm lg:block">
                  <table className="w-full min-w-max text-sm" data-testid="voucher-review-table">
                    <thead>
                      <tr className="border-b border-gray-100 text-left text-[11px] font-bold uppercase tracking-wide text-gray-400">
                        <th className="px-2 py-2.5 pl-3">#</th>
                        {fields.map((f) => <th key={f.field} className={`px-1 py-2.5 ${f.money ? 'text-right' : ''}`}>{f.raw ? f.label : t(f.label)}</th>)}
                        <th className="px-2 py-2.5" />
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row, i) => {
                        const warnings = rowWarnings(row, rows, options)
                        return (
                          <tr key={row.key} onFocus={() => setShown(row.key)} onClick={() => setShown(row.key)}
                            className={`border-b border-gray-50 align-top ${shown === row.key ? 'bg-blue-50/40' : ''} ${row.skip ? 'opacity-50' : ''}`}>
                            <td className="px-2 py-2 pl-3">
                              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-100 text-xs font-bold text-gray-600">{i + 1}</span>
                            </td>
                            {fields.map((f) => (
                              <td key={f.field} className="px-1 py-2">
                                <div className={f.w}><VoucherInput row={row} f={f} onChange={setRow} compact focusMark={focusKey === f.field} /></div>
                                {f.field === 'partyName' && (
                                  <RowNotes t={t} row={row} warnings={warnings} sales={reviewingSales} />
                                )}
                              </td>
                            ))}
                            <td className="px-2 py-2">
                              <button onClick={() => setRow({ ...row, skip: !row.skip })} title={row.skip ? t('Guardarlo también') : t('No guardar este')}
                                aria-label={row.skip ? t('Guardarlo también') : t('No guardar este')}
                                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700">
                                {row.skip ? <RotateCcw size={15} /> : <Trash2 size={15} />}
                              </button>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Móvil: una tarjeta por comprobante */}
                <div className="flex flex-col gap-3 lg:hidden">
                  {rows.map((row, i) => {
                    const warnings = rowWarnings(row, rows, options)
                    return (
                      <div key={row.key} className={`rounded-2xl border border-gray-100 bg-white p-3.5 shadow-sm ${row.skip ? 'opacity-50' : ''}`} data-testid="voucher-review-card">
                        <div className="mb-2.5 flex items-center gap-2">
                          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gray-100 text-xs font-bold text-gray-600">{i + 1}</span>
                          <div className="min-w-0 flex-1"><RowNotes t={t} row={row} warnings={warnings} sales={reviewingSales} inline /></div>
                          {photoOf(row) && (
                            <button onClick={() => setZoom(photoOf(row))} className="flex items-center gap-1 rounded-lg border border-gray-200 px-2 py-1.5 text-xs font-bold text-gray-600">
                              <Eye size={13} />{t('Foto {n}', { n: row.photo })}
                            </button>
                          )}
                          <button onClick={() => setRow({ ...row, skip: !row.skip })} aria-label={row.skip ? t('Guardarlo también') : t('No guardar este')}
                            className="rounded-lg p-1.5 text-gray-400">{row.skip ? <RotateCcw size={15} /> : <Trash2 size={15} />}</button>
                        </div>
                        <div className="grid grid-cols-2 gap-x-2.5 gap-y-2">
                          {fields.map((f) => (
                            <label key={f.field} className={f.wide ? 'col-span-2' : ''}>
                              <span className="mb-0.5 block text-[11px] font-semibold text-gray-500">{f.raw ? f.label : t(f.label)}</span>
                              <VoucherInput row={row} f={f} onChange={setRow} focusMark={focusKey === f.field} />
                            </label>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* La foto al lado */}
                <aside className="hidden xl:block">
                  <div className="sticky top-4 rounded-2xl border border-gray-100 bg-white p-3 shadow-sm">
                    {photoOf(shownRow) ? (
                      <>
                        <p className="mb-2 px-1 text-xs font-bold text-gray-500">{t('Foto {n}', { n: shownRow.photo })}</p>
                        <button onClick={() => setZoom(photoOf(shownRow))} className="block w-full overflow-hidden rounded-xl bg-gray-100">
                          <img src={photoOf(shownRow)} alt={t('Foto {n}', { n: shownRow.photo })} className="max-h-[62vh] w-full object-contain" />
                        </button>
                        <p className="mt-2 px-1 text-xs text-gray-400">{t('Toca una fila para ver su foto. Toca la foto para agrandarla.')}</p>
                      </>
                    ) : (
                      <p className="px-2 py-8 text-center text-sm text-gray-400">
                        {shownRow && photos[shownRow.photo - 1]?.pdf
                          ? t('Este comprobante viene de un PDF: compáralo con el archivo.')
                          : t('Las fotos se borran después de leerlas. Si retomaste esta lectura, ya no están: revisa con el papel en la mano.')}
                      </p>
                    )}
                  </div>
                </aside>
              </div>
            </>
          )}

          {rows.length > 0 && (
            <div className="app-bottom-bar sticky -bottom-4 z-30 -mx-4 -mb-4 border-t border-gray-200 bg-white/95 px-4 pt-3 backdrop-blur md:-bottom-6 md:-mx-6 md:-mb-6">
              <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-x-5 gap-y-2">
                <div className="min-w-0 flex-1 text-sm">
                  <p className="font-bold text-gray-900">
                    {summary.count === 1 ? t('1 comprobante') : t('{n} comprobantes', { n: summary.count })}
                    <span className="ml-2 font-semibold text-gray-500">{formatPrice(summary.total)}</span>
                  </p>
                  <p className="text-xs text-gray-500">
                    {summary.withWarnings > 0
                      ? (summary.withWarnings === 1 ? t('1 con un aviso: míralo antes de guardar.') : t('{n} con avisos: míralos antes de guardar.', { n: summary.withWarnings }))
                      : t('Sin avisos.')}
                    {summary.skipped > 0 && ` ${summary.skipped === 1 ? t('1 no se guarda.') : t('{n} no se guardan.', { n: summary.skipped })}`}
                  </p>
                </div>
                <button onClick={discard} disabled={saving} className="text-sm font-semibold text-gray-500 hover:text-red-600">{t('Descartar')}</button>
                <button onClick={() => save()} disabled={saving || summary.count === 0} data-testid="voucher-save"
                  className="flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/30 hover:bg-blue-700 disabled:opacity-40">
                  {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                  {t('Guardar comprobantes')}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* «En estas fotos no encontré … ¿Qué hacemos?» */}
      {asking && (
        <div className="fixed inset-0 z-[70] flex h-[100dvh] items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-6" data-testid="voucher-missing-dialog">
          <div className="w-full max-w-2xl rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl">
            <div className="flex items-start gap-4">
              <Estoky size={64} mood="hola" animated={false} />
              <div className="min-w-0 flex-1">
                <p className="text-lg font-bold leading-snug text-gray-900">{t('En estas fotos no encontré «{name}».', { name: asking.title })}</p>
                <p className="mt-0.5 text-sm text-gray-500">{t('¿Qué hacemos?')}</p>
              </div>
            </div>
            <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <button onClick={() => answerMissing('REMOVE')} className="rounded-2xl border border-gray-200 px-4 py-3 text-left hover:border-blue-300 hover:bg-blue-50">
                <span className="block text-sm font-bold text-gray-900">{t('Quitarla de mi Excel')}</span>
                <span className="mt-0.5 block text-xs text-gray-500">{t('La columna deja de salir. La puedes volver a poner cuando quieras.')}</span>
              </button>
              <button onClick={() => answerMissing('EMPTY')} className="rounded-2xl border border-gray-200 px-4 py-3 text-left hover:border-blue-300 hover:bg-blue-50">
                <span className="block text-sm font-bold text-gray-900">{t('Dejarla vacía')}</span>
                <span className="mt-0.5 block text-xs text-gray-500">{t('La columna sale en el Excel, con las celdas en blanco.')}</span>
              </button>
              <button onClick={() => answerMissing('FILL')} className="rounded-2xl border border-gray-200 px-4 py-3 text-left hover:border-blue-300 hover:bg-blue-50">
                <span className="block text-sm font-bold text-gray-900">{t('La lleno yo')}</span>
                <span className="mt-0.5 block text-xs text-gray-500">{t('Vuelves a la lista y la escribes tú en cada comprobante.')}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {zoom && (
        <div className="fixed inset-0 z-[80] flex h-[100dvh] items-center justify-center bg-black/85 p-3" onClick={() => setZoom(null)}>
          <img src={zoom} alt="" className="max-h-full max-w-full rounded-lg object-contain" />
          <button aria-label={t('Cerrar')} className="absolute right-4 top-4 rounded-full bg-white/90 p-2 text-gray-800"><X size={18} /></button>
        </div>
      )}
    </div>
  )
}

/** Debajo del nombre: el proveedor reconocido, de dónde salió la fila y sus avisos. */
function RowNotes({ t, row, warnings, sales, inline = false }) {
  const chips = []
  if (row.source === 'NOTEBOOK') chips.push(<span key="nb" className="rounded-md bg-gray-100 px-1.5 py-0.5 text-[11px] font-semibold text-gray-600">{t('Del cuaderno')}</span>)
  if (!sales && row.supplierName) chips.push(<span key="sup" className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700">{t('Es tu proveedor {name}', { name: row.supplierName })}</span>)
  if (row.confidence === 'LOW') chips.push(<span key="low" className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold text-amber-800">{t('Se leía mal: revísalo')}</span>)
  warnings.forEach((w) => chips.push(
    <span key={w} data-warning={w} className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${w === 'SAVED' ? 'bg-gray-100 text-gray-600' : 'bg-red-50 text-red-700'}`}>{t(WARNING_TEXT[w])}</span>,
  ))
  if (chips.length === 0) return null
  return <div className={`flex flex-wrap gap-1 ${inline ? '' : 'mt-1 max-w-[14rem]'}`}>{chips}</div>
}

function LimitBox({ t, message }) {
  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      <p className="font-bold">{t('Ya usaste tus lecturas de este mes')}</p>
      <p className="mt-0.5 text-xs">{message ?? t('Con un plan superior tienes más lecturas al mes. Lo que ya guardaste lo puedes descargar igual.')}</p>
      <Link to="/settings#plan" className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:underline">
        {t('Ver planes y subir de plan')} →
      </Link>
    </div>
  )
}
