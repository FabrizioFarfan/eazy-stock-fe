import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import {
  AlertTriangle, ArrowLeft, ArrowRight, Camera, CheckCircle2, Download, FileText, ImagePlus, ListChecks, Loader2,
  Package, PackageCheck, Play, Sparkles, Trash2, X,
} from 'lucide-react'
import { toast } from 'sonner'
import { photoLoadsApi } from '../services/endpoints/photoLoads'
import { useAuth } from '../context/AuthContext'
import { useSuppliers, useCreateSupplier } from '../hooks/useSuppliers'
import { PRODUCTS_KEY } from '../hooks/useProducts'
import EntityPicker from '../components/ui/EntityPicker'
import Estoky from '../components/ui/Estoky'
import { getErrorCode, getErrorMessage } from '../utils/handleApiError'
import { shrinkImage } from '../utils/productImage'
import { currencySymbol } from '../utils/formatMoney'
import {
  MAX_PHOTO_BYTES, PHOTO_UNITS, SUPPLIER_GENERAL, SUPPLIER_NEW, buildConfirmBody, keepFailed, parseNumber, reviewSummary, toRows,
} from '../utils/photoLoad'
import { useT } from '../i18n'

/**
 * «Carga tu inventario con fotos» (Frank, 21-nov-2026): la primera función con IA.
 *
 *   intro   → tres pasos y las dos fórmulas: la hoja o el cuaderno por bloques de proveedor (con la hoja para
 *             imprimir) o uno de cada producto juntos en la foto
 *   photos  → hasta 10 fotos, reducidas aquí a ~1500 px antes de subir
 *   reading → se suben de una en una y la IA las lee (el servidor responde enseguida; aquí se pregunta cada 3 s)
 *   review  → la lista editable (nombre, categoría, precio): qué se crea
 *   count   → «¿Cuántos tienes?» producto por producto (Fabrizio, 21-dic-2026: en la foto hay uno de muestra, la IA
 *             no puede contar 300 tornillos). NADA se crea hasta pulsar «Crear» al final
 *   done    → resumen y enlace a Productos
 *
 * La propuesta queda guardada en el servidor: si se cierra la pantalla, al volver se retoma en la revisión.
 */

const PROBLEM_TEXT = {
  NAME: 'Ponle un nombre',
  PRICE: 'Para actualizarlo hace falta un precio',
  NUMBER: 'Revisa el número',
  DUPLICATE: 'Está repetido en esta lista',
}

/** A ~1500 px de lado; si aun así pesa más de lo que deja pasar el servidor, se aprieta un poco más. */
async function prepare(file) {
  for (const [maxPx, quality] of [[1500, 0.82], [1500, 0.65], [1200, 0.6], [1000, 0.5]]) {
    const out = await shrinkImage(file, { maxPx, quality })
    if (out.size <= MAX_PHOTO_BYTES) return out
  }
  throw new Error('La foto pesa demasiado')
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/** Cómo se dice la cantidad según la unidad del producto. */
const UNIT_PLURAL = { unidad: 'unidades', metro: 'metros', kilo: 'kilos', litro: 'litros' }

export default function ProductPhotoLoadPage() {
  const t = useT()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { user, can } = useAuth()
  const allowed = user?.role === 'OWNER' || can('canManageProducts')

  const [stage, setStage] = useState('loading')
  const [video, setVideo] = useState(false) // el tutorial en vídeo (reel «Tu cuaderno»)
  const [status, setStatus] = useState(null)
  const [photos, setPhotos] = useState([]) // [{ id, file, url }]
  const [progress, setProgress] = useState(null) // { sent, total } mientras suben
  const [error, setError] = useState(null) // { message, limit }
  const [loadId, setLoadId] = useState(null)
  const [rows, setRows] = useState([])
  const [supplierId, setSupplierId] = useState(null)
  const [saving, setSaving] = useState(false)
  const [result, setResult] = useState(null)
  const [countIndex, setCountIndex] = useState(0)
  const alive = useRef(true)
  // se vuelve a poner en true al montar: en desarrollo React monta, desmonta y monta otra vez
  useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])

  const { data: suppliersData } = useSuppliers({ size: 200 }, { enabled: allowed })
  const createSupplier = useCreateSupplier()
  const suppliers = suppliersData?.content ?? []

  const openReview = useCallback((load) => {
    setLoadId(load.id)
    setRows(toRows(load.items ?? []))
    setStage('review')
  }, [])

  /** Pregunta cada 3 s hasta que la lectura termine. */
  const follow = useCallback(async (id) => {
    setLoadId(id)
    setStage('reading')
    for (let i = 0; i < 200 && alive.current; i += 1) {
      await wait(3000)
      let load
      try {
        load = (await photoLoadsApi.get(id)).data.data
      } catch {
        continue // un corte de red no cancela la lectura: se vuelve a preguntar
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
    if (!allowed) { navigate('/products', { replace: true }); return }
    let cancelled = false
    photoLoadsApi.status().then((r) => {
      if (cancelled) return
      const s = r.data.data
      setStatus(s)
      if (s.pending?.status === 'ANALYZED') openReview(s.pending)
      else if (s.pending?.status === 'ANALYZING') follow(s.pending.id)
      else setStage('intro')
    }).catch((e) => {
      if (cancelled) return
      setError({ message: getErrorMessage(e) })
      setStage('intro')
    })
    return () => { cancelled = true }
    // sólo al entrar
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ── Fotos ──────────────────────────────────────────────────────────────────
  const maxPhotos = status?.maxPhotos ?? 10
  const addFiles = (fileList) => {
    const files = Array.from(fileList ?? []).filter((f) => f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name))
    if (files.length === 0) return
    setError(null)
    setPhotos((prev) => {
      const room = maxPhotos - prev.length
      if (files.length > room) toast.message(status?.limitUnit === 'PHOTOS'
        ? t('Este mes te quedan {n} fotos.', { n: maxPhotos })
        : t('Máximo {n} fotos por carga.', { n: maxPhotos }))
      return [...prev, ...files.slice(0, Math.max(0, room)).map((file) => ({
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, file, url: URL.createObjectURL(file),
      }))]
    })
  }
  const removePhoto = (id) => setPhotos((prev) => {
    const gone = prev.find((p) => p.id === id)
    if (gone) URL.revokeObjectURL(gone.url)
    return prev.filter((p) => p.id !== id)
  })

  const send = async () => {
    if (photos.length === 0 || progress) return
    setError(null)
    setProgress({ sent: 0, total: photos.length })
    let id = null
    try {
      id = (await photoLoadsApi.create()).data.data.id
      for (let i = 0; i < photos.length; i += 1) {
        const small = await prepare(photos[i].file)
        await photoLoadsApi.addPhoto(id, small)
        if (!alive.current) return
        setProgress({ sent: i + 1, total: photos.length })
      }
      await photoLoadsApi.analyze(id)
      qc.invalidateQueries({ queryKey: ['photo-load-status'] })
      setProgress(null)
      follow(id)
    } catch (e) {
      // Nada llegó a la IA: la carga no se descuenta. Se tira lo subido a medias.
      if (id) photoLoadsApi.discard(id).catch(() => {})
      setProgress(null)
      setError({
        message: e?.response ? getErrorMessage(e) : t('No se pudieron subir las fotos. Revisa tu conexión e inténtalo otra vez.'),
        limit: getErrorCode(e) === 'PHOTO_LOAD_LIMIT',
      })
    }
  }

  // ── Revisión ───────────────────────────────────────────────────────────────
  const summary = useMemo(() => reviewSummary(rows), [rows])
  const patch = (key, changes) => setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...changes } : r)))
  const allNew = rows.filter((r) => !r.existing)
  const allChecked = allNew.length > 0 && allNew.every((r) => r.checked)
  const toggleAll = () => setRows((prev) => prev.map((r) => (r.existing ? r : { ...r, checked: !allChecked })))

  /** Los productos nuevos marcados: a cada uno se le pregunta cuántos tiene. */
  const toCount = useMemo(() => rows.filter((r) => r.checked && !r.existing), [rows])
  const goCount = () => {
    if (summary.needsGeneral && !supplierId) { toast.error(t('Elige el proveedor de estos productos.')); return }
    if (!summary.ok) return
    setCountIndex(0)
    setStage('count')
    window.scrollTo({ top: 0 })
  }

  const confirm = async () => {
    if (summary.needsGeneral && !supplierId) { toast.error(t('Elige el proveedor de estos productos.')); return }
    if (!summary.ok || saving) return
    setSaving(true)
    try {
      const res = (await photoLoadsApi.confirm(loadId, buildConfirmBody(rows, supplierId))).data.data
      qc.invalidateQueries({ queryKey: [PRODUCTS_KEY] })
      qc.invalidateQueries({ queryKey: ['photo-load-status'] })
      setResult((prev) => ({
        created: (prev?.created ?? 0) + res.created,
        updated: (prev?.updated ?? 0) + res.updated,
        failed: res.failed ?? [],
      }))
      setRows((prev) => keepFailed(prev, res.failed))
      setStage('done')
    } catch (e) {
      toast.error(getErrorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  const discard = async () => {
    if (!window.confirm(t('¿Descartar esta propuesta? Las fotos ya se leyeron: la carga no se recupera.'))) return
    try { await photoLoadsApi.discard(loadId) } catch { /* ya no está */ }
    qc.invalidateQueries({ queryKey: ['photo-load-status'] })
    navigate('/products')
  }

  const handleCreateSupplier = async (name, extra) => {
    const created = await createSupplier.mutateAsync({
      name, contact: extra.contact || undefined, phone: extra.phone || undefined,
    })
    setSupplierId(created.id)
  }

  const remaining = status?.remaining ?? 0
  // Negocio nuevo: 10 cargas al día para montar el inventario. Después: 10 fotos al mes (se cuentan fotos).
  const monthly = status?.limitUnit === 'PHOTOS'
  const symbol = currencySymbol()
  const photoUrl = (n) => photos[n - 1]?.url ?? null

  useEffect(() => {
    if (!video) return
    const onKey = (e) => { if (e.key === 'Escape') setVideo(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [video])

  return (
    <div className="flex flex-col gap-5">
      {/* Tutorial en vídeo: el reel «Tu cuaderno ya es tu inventario» (Fabrizio, 21-dic-2026) */}
      {video && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={() => setVideo(false)}>
          <div className="relative" onClick={(e) => e.stopPropagation()}>
            <video src="/tutoriales/tu-cuaderno.mp4" poster="/tutoriales/tu-cuaderno.jpg" controls autoPlay playsInline
              className="max-h-[88vh] w-auto max-w-[92vw] rounded-2xl bg-black shadow-2xl" style={{ aspectRatio: '9 / 16' }} />
            <button onClick={() => setVideo(false)} aria-label={t('Cerrar')}
              className="absolute -right-3 -top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white text-gray-800 shadow-lg hover:bg-gray-100">
              <X size={18} />
            </button>
          </div>
        </div>
      )}
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/products')}
          className="flex items-center gap-1.5 rounded-xl border border-gray-200 px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50">
          <ArrowLeft size={14} />
          <span className="hidden sm:inline">{t('Volver')}</span>
        </button>
        <div className="min-w-0">
          <h2 className="text-xl font-bold leading-tight text-gray-900 sm:text-2xl">{t('Carga tu inventario con fotos')}</h2>
          <p className="flex items-center gap-1 text-xs font-medium text-blue-600"><Estoky size={16} animated={false} />{t('Con Estoky, la IA de Eazy Stock')}</p>
        </div>
        {/* Fuera de la presentación (p. ej. al volver con una lista a medio revisar) el tutorial sigue a mano (Frank, 21-dic-2026) */}
        {stage !== 'intro' && stage !== 'loading' && (
          <button onClick={() => setVideo(true)}
            className="ml-auto inline-flex flex-shrink-0 items-center gap-2 rounded-xl border border-blue-200 px-3 py-2 text-sm font-bold text-blue-700 hover:bg-blue-50">
            <Play size={14} fill="currentColor" /><span className="hidden sm:inline">{t('Mira cómo funciona')}</span>
          </button>
        )}
      </div>

      {stage === 'loading' && (
        <div className="flex items-center justify-center py-24 text-gray-400"><Loader2 className="animate-spin" size={28} /></div>
      )}

      {/* ── 1. Tres pasos y el aviso ── */}
      {stage === 'intro' && (
        <div className="flex flex-col gap-5">
          {/* Estoky se presenta (Fabrizio, 21-dic-2026) */}
          <div className="flex items-center gap-4 rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 to-white p-4 sm:p-5">
            <Estoky size={72} />
            <div className="min-w-0">
              <p className="text-lg font-bold text-gray-900">{t('Hola, soy Estoky')}</p>
              <p className="mt-0.5 text-sm leading-relaxed text-gray-600">{t('Leo tu cuaderno o tus productos y te armo el inventario. Tú solo revisas y confirmas.')}</p>
              <button onClick={() => setVideo(true)}
                className="mt-2.5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-blue-700">
                <Play size={15} fill="currentColor" />{t('Mira cómo funciona')}<span className="font-medium text-blue-100">· 40 s</span>
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {[
              { icon: Camera, title: 'Toma las fotos', desc: 'De tu cuaderno u hoja de inventario, o de tus productos. Hasta {n} fotos.' },
              { icon: Sparkles, title: 'Estoky lee y reconoce', desc: 'Arma la lista con el nombre y la categoría de cada producto y lo que esté escrito: proveedor, cantidad, costo y precio.' },
              { icon: ListChecks, title: 'Te pregunta cuántos tienes', desc: 'Revisas la lista y respondes cuántos tienes de cada producto. Nada se guarda sin tu visto bueno.' },
            ].map((s, i) => (
              <div key={s.title} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                <div className="mb-3 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600"><s.icon size={19} /></div>
                  <span className="text-xs font-bold uppercase tracking-widest text-gray-400">{t('Paso {n}', { n: i + 1 })}</span>
                </div>
                <p className="text-base font-bold text-gray-900">{t(s.title)}</p>
                <p className="mt-1 text-sm leading-relaxed text-gray-500">{t(s.desc, { n: maxPhotos })}</p>
              </div>
            ))}
          </div>

          {/* Las dos fórmulas (Fabrizio, 21-dic-2026) */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-2xl border-2 border-blue-200 bg-white p-5 shadow-sm">
              <div className="mb-2 flex items-center gap-2">
                <FileText size={18} className="text-blue-600" />
                <p className="text-base font-bold text-gray-900">{t('Tu cuaderno u hoja')}</p>
                <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-700">{t('Estoky lo lee mejor')}</span>
              </div>
              <p className="text-sm leading-relaxed text-gray-600">{t('Escribe lo que tienes por proveedor: el nombre del proveedor como título y debajo sus productos con cantidad, costo y precio. Una foto por hoja.')}</p>
              <pre className="mt-3 overflow-x-auto rounded-xl bg-gray-50 px-3 py-2.5 font-mono text-[11px] leading-relaxed text-gray-700 ring-1 ring-gray-100">{t('PROVEEDOR: Ferrexa\nPRODUCTO          CANT.  COSTO  PRECIO\nMartillo 16 oz      12  18.00   25.00\nClavo 2" (kilo)     30   6.50    9.00')}</pre>
              <a href="/hoja-inventario.pdf" download="hoja-inventario-eazy-stock.pdf"
                className="mt-3 inline-flex items-center gap-2 rounded-xl border border-blue-200 px-4 py-2.5 text-sm font-bold text-blue-700 hover:bg-blue-50">
                <Download size={15} />{t('Descargar la hoja para imprimir')}
              </a>
            </div>
            <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
              <div className="mb-2 flex items-center gap-2">
                <Package size={18} className="text-blue-600" />
                <p className="text-base font-bold text-gray-900">{t('Tus productos')}</p>
              </div>
              <p className="text-sm leading-relaxed text-gray-600">{t('Junta uno de cada producto sobre una mesa (un taladro, un martillo, un kit de clavos…), separados y sin taparse. Unos 30 por foto. Cuántos tienes te lo preguntamos después.')}</p>
            </div>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-amber-900">
            <p className="flex items-center gap-2 text-base font-bold"><AlertTriangle size={18} />{monthly ? t('Para los productos nuevos que te lleguen') : t('Aprovecha ahora que tu negocio es nuevo')}</p>
            <p className="mt-1 text-sm">{monthly
              ? t('Tienes 10 fotos al mes. Lo demás lo cargas a mano o desde Excel. No repitas productos en varias fotos.')
              : t('Durante tu primer mes puedes hacer hasta 10 cargas al día: monta todo tu inventario, una zona de tu negocio por carga. Después tendrás 10 fotos al mes para los productos nuevos. No repitas productos en varias fotos.')}</p>
            <ul className="mt-3 grid grid-cols-1 gap-1.5 text-sm sm:grid-cols-2">
              {['Con buena luz, desde arriba o de frente', 'Que se lea bien: letra clara, etiquetas y medidas', 'Una hoja o una mesa por foto', 'Máximo {n} fotos por carga'].map((tip) => (
                <li key={tip} className="flex items-start gap-2"><CheckCircle2 size={15} className="mt-0.5 flex-shrink-0 text-amber-600" />{t(tip, { n: maxPhotos })}</li>
              ))}
            </ul>
          </div>

          {status && !status.enabled && (
            <p className="rounded-xl bg-gray-100 px-4 py-3 text-sm text-gray-600">{t('La carga con fotos no está disponible en este momento.')}</p>
          )}
          {error && !status && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600 ring-1 ring-red-100">{error.message}</p>}
          {status?.enabled && remaining === 0 && <LimitBox t={t} status={status} />}

          {status?.enabled && remaining > 0 && (
            <div className="flex flex-wrap items-center gap-4">
              <button onClick={() => setStage('photos')}
                className="flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/30 hover:bg-blue-700">
                {t('Empezar')} <ArrowRight size={16} />
              </button>
              <span className="text-sm text-gray-500">
                {monthly
                  ? (remaining === 1 ? t('Te queda 1 foto este mes.') : t('Te quedan {n} fotos este mes.', { n: remaining }))
                  : remaining === 1 ? t('Te queda 1 carga hoy.') : t('Te quedan {n} cargas hoy.', { n: remaining })}
              </span>
            </div>
          )}
        </div>
      )}

      {/* ── 2. Las fotos ── */}
      {stage === 'photos' && (
        <div className="flex flex-col gap-4">
          {error && (error.limit ? <LimitBox t={t} status={status} message={error.message} /> : (
            <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-100">
              <p className="font-semibold">{error.message}</p>
              {error.notCounted && <p className="mt-0.5 text-xs">{t('Esta carga no se descontó: puedes intentarlo otra vez.')}</p>}
            </div>
          ))}

          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-bold text-gray-900">{t('Tus fotos')} <span className="font-medium text-gray-400">{photos.length} / {maxPhotos}</span></p>
              <div className="flex flex-wrap gap-2">
                <label className={`flex cursor-pointer items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700 ${photos.length >= maxPhotos || progress ? 'pointer-events-none opacity-40' : ''}`}>
                  <Camera size={16} />{t('Tomar foto')}
                  <input type="file" accept="image/*" capture="environment" className="hidden"
                    onChange={(e) => { addFiles(e.target.files); e.target.value = '' }} />
                </label>
                <label className={`flex cursor-pointer items-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-bold text-gray-700 hover:bg-gray-50 ${photos.length >= maxPhotos || progress ? 'pointer-events-none opacity-40' : ''}`}>
                  <ImagePlus size={16} />{t('Elegir fotos')}
                  <input type="file" accept="image/*" multiple className="hidden"
                    onChange={(e) => { addFiles(e.target.files); e.target.value = '' }} />
                </label>
              </div>
            </div>

            {photos.length === 0 ? (
              <div className="rounded-xl border-2 border-dashed border-gray-200 px-6 py-14 text-center text-sm text-gray-400">
                {t('Todavía no hay fotos. Toma una o elígelas de tu galería.')}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
                {photos.map((p, i) => (
                  <div key={p.id} className="relative overflow-hidden rounded-xl bg-gray-100 ring-1 ring-gray-200">
                    <img src={p.url} alt={t('Foto {n}', { n: i + 1 })} className="aspect-square w-full object-cover" />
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
            <button onClick={send} disabled={photos.length === 0 || !!progress}
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/30 hover:bg-blue-700 disabled:opacity-40">
              {progress ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
              {progress ? t('Subiendo foto {a} de {b}…', { a: Math.min(progress.sent + 1, progress.total), b: progress.total })
                : photos.length === 1 ? t('Leer mi foto') : t('Leer mis {n} fotos', { n: photos.length })}
            </button>
            {!progress && <span className="text-sm text-gray-500">{t('Al leerlas se usa tu carga. Revisa que estén todas.')}</span>}
          </div>
        </div>
      )}

      {/* ── 3. Leyendo ── */}
      {stage === 'reading' && (
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-gray-100 bg-white px-6 py-20 text-center shadow-sm">
          <Estoky size={96} mood="lee" />
          <p className="text-lg font-bold text-gray-900">{t('Estoky está leyendo tus fotos…')}</p>
          <p className="max-w-md text-sm text-gray-500">{t('Suele tardar entre uno y tres minutos. Puedes dejar esta pantalla abierta o volver luego: tu lista te espera aquí.')}</p>
        </div>
      )}

      {/* ── 4. Revisión ── */}
      {stage === 'review' && (
        <div className="flex flex-col gap-4">
          {rows.length === 0 ? (
            <div className="rounded-2xl border border-gray-100 bg-white px-6 py-16 text-center shadow-sm">
              <p className="text-lg font-bold text-gray-900">{t('No encontramos productos en esas fotos')}</p>
              <p className="mx-auto mt-1 max-w-md text-sm text-gray-500">{t('Prueba con fotos más cerca, con buena luz y donde se lean las etiquetas.')}</p>
              <button onClick={discard} className="mt-5 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-bold text-gray-700 hover:bg-gray-50">{t('Volver a Productos')}</button>
            </div>
          ) : (
            <>
              <div className="rounded-2xl border border-blue-100 bg-blue-50 px-5 py-4 text-sm text-blue-900">
                <p className="font-bold">{t('Revisa la lista antes de crear nada')}</p>
                <p className="mt-0.5">{t('Corrige nombres y precios y desmarca lo que no quieras. Después te preguntamos cuántos tienes de cada uno.')}</p>
              </div>

              <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                <EntityPicker
                  label={<>{t('Proveedor para los que no tienen uno')} {summary.needsGeneral && <span className="text-red-500">*</span>}</>}
                  helperText={t('Si en la hoja estaba escrito el proveedor, cada producto ya lleva el suyo. Puedes cambiarlo en cada fila.')}
                  items={suppliers}
                  value={supplierId}
                  onChange={setSupplierId}
                  onCreate={handleCreateSupplier}
                  extraFields={[
                    { name: 'contact', placeholder: t('Contacto (opcional)') },
                    { name: 'phone', placeholder: t('Teléfono (opcional)') },
                  ]}
                  placeholder={t('Buscar proveedor...')}
                  createLabel={t('Nuevo proveedor')}
                  isCreating={createSupplier.isPending}
                />
              </div>

              <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
                <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-4 py-3">
                  <label className="flex cursor-pointer items-center gap-2 text-sm font-bold text-gray-700">
                    <input type="checkbox" className="h-4 w-4 accent-blue-600" checked={allChecked} onChange={toggleAll} />
                    {t('Marcar todos los nuevos')}
                  </label>
                  <span className="text-xs text-gray-400">{rows.length === 1 ? t('1 producto encontrado') : t('{n} productos encontrados', { n: rows.length })}</span>
                </div>
                {/* cabecera, sólo en PC */}
                <div className="hidden grid-cols-[28px_minmax(0,2.2fr)_minmax(0,1.2fr)_110px_130px_56px] gap-3 border-b border-gray-100 bg-gray-50 px-4 py-2 text-[11px] font-bold uppercase tracking-wide text-gray-400 lg:grid">
                  <span /><span>{t('Producto')}</span><span>{t('Categoría')}</span><span>{t('Unidad')}</span>
                  <span>{t('Precio de venta')}</span><span>{t('Foto')}</span>
                </div>
                <ul className="divide-y divide-gray-100">
                  {rows.map((r) => {
                    const problem = summary.problems[r.key]
                    const url = photoUrl(r.photo)
                    return (
                      <li key={r.key} className={`px-4 py-3 ${r.checked ? '' : 'bg-gray-50/60'}`}>
                        <div className="grid grid-cols-[28px_minmax(0,1fr)] gap-3 lg:grid-cols-[28px_minmax(0,2.2fr)_minmax(0,1.2fr)_110px_130px_56px] lg:items-start">
                          <input type="checkbox" className="mt-2.5 h-4 w-4 accent-blue-600" checked={r.checked}
                            aria-label={r.existing ? t('Actualizar su precio') : t('Crear este producto')}
                            onChange={(e) => patch(r.key, { checked: e.target.checked })} />
                          <div className="min-w-0">
                            {r.existing ? (
                              <>
                                <p className="truncate py-2 text-sm font-semibold text-gray-900">{r.existing.name}</p>
                                <p className="text-xs font-semibold text-amber-700">
                                  {t('Ya lo tienes')} · {r.checked ? t('se actualizará su precio') : t('se salta')}
                                </p>
                              </>
                            ) : (
                              <input value={r.name} onChange={(e) => patch(r.key, { name: e.target.value })} disabled={!r.checked}
                                aria-label={t('Nombre')} maxLength={150}
                                className={`w-full rounded-lg border px-3 py-2 text-sm font-semibold text-gray-900 outline-none focus:border-blue-400 disabled:bg-transparent disabled:text-gray-400 ${problem === 'NAME' || problem === 'DUPLICATE' ? 'border-red-300' : 'border-gray-200'}`} />
                            )}
                            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs">
                              {r.confidence === 'LOW' && !r.existing && <span className="font-semibold text-amber-600">{t('No se veía claro: revísalo')}</span>}
                              {r.brand && !r.existing && <span className="text-gray-400">{t('Marca')}: {r.brand}</span>}
                              {problem && r.checked && <span className="font-semibold text-red-600">{t(PROBLEM_TEXT[problem])}</span>}
                              {!r.existing && (
                                <label className="flex items-center gap-1.5 text-gray-500">
                                  {t('Proveedor')}:
                                  <select value={r.supplierChoice} onChange={(e) => patch(r.key, { supplierChoice: e.target.value })} disabled={!r.checked}
                                    className="max-w-[14rem] rounded-md border border-gray-200 bg-white px-1.5 py-0.5 text-xs font-semibold text-gray-700 outline-none focus:border-blue-400 disabled:text-gray-400">
                                    <option value={SUPPLIER_GENERAL}>{t('El de toda la carga')}</option>
                                    {r.writtenSupplier && !r.matchedSupplier && <option value={SUPPLIER_NEW}>{t('Nuevo: {name}', { name: r.writtenSupplier })}</option>}
                                    {r.matchedSupplier && !suppliers.some((x) => x.id === r.matchedSupplier.id) && <option value={r.matchedSupplier.id}>{r.matchedSupplier.name}</option>}
                                    {suppliers.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                                  </select>
                                </label>
                              )}
                              {r.failure && <span className="font-semibold text-red-600">{r.failure}</span>}
                            </div>
                          </div>
                          {/* en el móvil, los demás campos bajan a una segunda línea */}
                          <div className="col-span-2 grid grid-cols-2 gap-3 lg:col-span-4 lg:grid-cols-[minmax(0,1.2fr)_110px_130px_56px]">
                            {r.existing ? (
                              <>
                                <p className="hidden py-2 text-sm text-gray-400 lg:block">—</p>
                                <p className="hidden py-2 text-sm text-gray-400 lg:block">—</p>
                              </>
                            ) : (
                              <>
                                <label className="min-w-0">
                                  <span className="mb-0.5 block text-[11px] font-bold uppercase tracking-wide text-gray-400 lg:hidden">{t('Categoría')}</span>
                                  <input value={r.category} onChange={(e) => patch(r.key, { category: e.target.value })} disabled={!r.checked} maxLength={60}
                                    placeholder={t('Sin categoría')}
                                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-blue-400 disabled:bg-transparent disabled:text-gray-400" />
                                </label>
                                <label>
                                  <span className="mb-0.5 block text-[11px] font-bold uppercase tracking-wide text-gray-400 lg:hidden">{t('Unidad')}</span>
                                  <select value={r.unit} onChange={(e) => patch(r.key, { unit: e.target.value })} disabled={!r.checked}
                                    className="w-full rounded-lg border border-gray-200 bg-white px-2 py-2 text-sm outline-none focus:border-blue-400 disabled:text-gray-400">
                                    {PHOTO_UNITS.map((u) => <option key={u} value={u}>{t(u)}</option>)}
                                  </select>
                                </label>
                              </>
                            )}
                            <label>
                              <span className="mb-0.5 block text-[11px] font-bold uppercase tracking-wide text-gray-400 lg:hidden">{t('Precio de venta')}</span>
                              <div className={`flex items-center rounded-lg border bg-white px-2 ${problem === 'PRICE' || problem === 'NUMBER' ? 'border-red-300' : 'border-gray-200'}`}>
                                <span className="text-xs text-gray-400">{symbol}</span>
                                <input value={r.price} onChange={(e) => patch(r.key, { price: e.target.value })} disabled={!r.checked}
                                  inputMode="decimal" placeholder={r.existing ? '' : t('Variable')}
                                  className="w-full min-w-0 bg-transparent px-1.5 py-2 text-sm outline-none disabled:text-gray-400" />
                              </div>
                              {r.existing && !r.existing.priceIsVariable && (
                                <span className="mt-0.5 block text-[11px] text-gray-400">{t('Hoy')}: {symbol} {r.existing.salePrice}</span>
                              )}
                            </label>
                            <div className="hidden lg:block">
                              {url
                                ? <img src={url} alt={t('Foto {n}', { n: r.photo })} className="h-10 w-10 rounded-lg object-cover ring-1 ring-gray-200" />
                                : <span className="inline-block rounded-md bg-gray-100 px-2 py-1 text-[11px] font-bold text-gray-500">{t('Foto {n}', { n: r.photo })}</span>}
                            </div>
                          </div>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </div>
            </>
          )}

          {/* botones siempre a la vista */}
          {rows.length > 0 && (
            <div className="app-bottom-bar sticky -bottom-4 z-30 -mx-4 -mb-4 border-t border-gray-200 bg-white/95 px-4 pt-3 backdrop-blur md:-bottom-6 md:-mx-6 md:-mb-6">
              <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
                <button onClick={discard} className="flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-medium text-gray-500 hover:bg-gray-100">
                  <Trash2 size={14} />{t('Descartar')}
                </button>
                <div className="flex items-center gap-3">
                  {summary.needsGeneral && !supplierId && summary.create + summary.update > 0 && <span className="hidden text-xs font-semibold text-amber-700 sm:inline">{t('Falta elegir el proveedor')}</span>}
                  {toCount.length > 0 ? (
                    <button onClick={goCount} disabled={!summary.ok}
                      className="flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/30 hover:bg-blue-700 disabled:opacity-40">
                      {t('Siguiente: ¿cuántos tienes?')} <ArrowRight size={16} />
                    </button>
                  ) : (
                    <button onClick={confirm} disabled={!summary.ok || saving}
                      className="flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/30 hover:bg-blue-700 disabled:opacity-40">
                      {saving ? <Loader2 size={16} className="animate-spin" /> : <PackageCheck size={16} />}
                      {confirmLabel(t, summary)}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── 5. ¿Cuántos tienes? ── */}
      {stage === 'count' && toCount.length > 0 && (
        <CountStep
          t={t}
          rows={toCount}
          index={Math.min(countIndex, toCount.length - 1)}
          setIndex={setCountIndex}
          patch={patch}
          photoUrl={photoUrl}
          symbol={symbol}
          supplierLabel={(r) => (r.supplierChoice === SUPPLIER_NEW ? t('Nuevo: {name}', { name: r.writtenSupplier })
            : r.supplierChoice === SUPPLIER_GENERAL ? suppliers.find((x) => x.id === supplierId)?.name
              : suppliers.find((x) => x.id === r.supplierChoice)?.name ?? r.matchedSupplier?.name)}
          saving={saving}
          finishLabel={confirmLabel(t, summary)}
          onBackToList={() => setStage('review')}
          onFinish={confirm}
        />
      )}

      {/* ── 6. Resumen ── */}
      {stage === 'done' && result && (
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-gray-100 bg-white px-6 py-14 text-center shadow-sm">
          <Estoky size={88} mood="feliz" />
          <p className="text-xl font-bold text-gray-900">
            {result.created === 1 ? t('Listo: 1 producto creado') : t('Listo: {n} productos creados', { n: result.created })}
          </p>
          {result.updated > 0 && (
            <p className="text-sm text-gray-500">{result.updated === 1 ? t('y 1 precio actualizado') : t('y {n} precios actualizados', { n: result.updated })}</p>
          )}
          {result.failed.length > 0 && (
            <div className="w-full max-w-lg rounded-xl bg-amber-50 px-4 py-3 text-left text-sm text-amber-900">
              <p className="font-bold">{result.failed.length === 1 ? t('1 no se pudo crear:') : t('{n} no se pudieron crear:', { n: result.failed.length })}</p>
              <ul className="mt-1 list-disc pl-5">
                {result.failed.map((f) => <li key={f.name}><span className="font-semibold">{f.name}</span>: {f.reason}</li>)}
              </ul>
            </div>
          )}
          <div className="mt-2 flex flex-wrap justify-center gap-3">
            {result.failed.length > 0 && rows.length > 0 && (
              <button onClick={() => setStage('review')} className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-bold text-gray-700 hover:bg-gray-50">{t('Corregir los que faltan')}</button>
            )}
            <Link to="/products" className="flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white hover:bg-blue-700">
              {t('Ver mis productos')} <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}

/**
 * Una pregunta por producto: «¿Cuántos tienes?» (y el precio, que se puede dejar vacío). Enter = siguiente.
 * Vacío = stock 0. En el último, el botón crea los productos.
 */
function CountStep({ t, rows, index, setIndex, patch, photoUrl, symbol, supplierLabel, saving, finishLabel, onBackToList, onFinish }) {
  const row = rows[index]
  const last = index === rows.length - 1
  const stockBad = row.stock.trim() !== '' && parseNumber(row.stock) == null
  const priceBad = row.price.trim() !== '' && parseNumber(row.price) == null
  const costBad = (row.cost ?? '').trim() !== '' && parseNumber(row.cost) == null
  const supplierText = supplierLabel(row)
  const url = photoUrl(row.photo)
  const unitWord = t(UNIT_PLURAL[row.unit] ?? 'unidades')

  const step = (delta) => {
    const n = parseNumber(row.stock) ?? 0
    patch(row.key, { stock: String(Math.max(0, Math.round((n + delta) * 1000) / 1000)) })
  }
  const next = () => {
    if (stockBad || priceBad || costBad) return
    if (last) onFinish()
    else { setIndex(index + 1); window.scrollTo({ top: 0 }) }
  }
  const onKey = (e) => { if (e.key === 'Enter') { e.preventDefault(); next() } }

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4 pb-4">
      <div>
        <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-gray-500">
          <span>{t('Producto {a} de {b}', { a: index + 1, b: rows.length })}</span>
          <button onClick={onBackToList} className="text-blue-700 hover:underline">{t('Volver a la lista')}</button>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-gray-100">
          <div className="h-full rounded-full bg-blue-600 transition-all" style={{ width: `${((index + 1) / rows.length) * 100}%` }} />
        </div>
      </div>

      <div key={row.key} className="flex flex-col gap-5 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
        <div className="flex items-start gap-4">
          {url
            ? <img src={url} alt={t('Foto {n}', { n: row.photo })} className="h-24 w-24 flex-shrink-0 rounded-xl object-cover ring-1 ring-gray-200" />
            : <span className="flex h-24 w-24 flex-shrink-0 items-center justify-center rounded-xl bg-gray-100 text-xs font-bold text-gray-500">{t('Foto {n}', { n: row.photo })}</span>}
          <div className="min-w-0">
            <p className="text-lg font-bold leading-snug text-gray-900">{row.name}</p>
            <p className="mt-0.5 text-sm text-gray-500">{[row.category, row.brand].filter(Boolean).join(' · ') || t('Sin categoría')}</p>
            {supplierText && <p className="mt-0.5 text-xs font-semibold text-gray-400">{t('Proveedor')}: {supplierText}</p>}
          </div>
        </div>

        <label className="flex flex-col gap-2">
          <span className="text-base font-bold text-gray-900">{t('¿Cuántos tienes?')}</span>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => step(-1)} aria-label={t('Uno menos')}
              className="h-12 w-12 flex-shrink-0 rounded-xl border border-gray-200 text-xl font-bold text-gray-700 hover:bg-gray-50">−</button>
            <input autoFocus value={row.stock} onChange={(e) => patch(row.key, { stock: e.target.value })} onKeyDown={onKey}
              inputMode="decimal" placeholder="0" aria-label={t('¿Cuántos tienes?')}
              className={`h-12 w-full min-w-0 rounded-xl border px-4 text-center text-2xl font-bold text-gray-900 outline-none focus:border-blue-400 ${stockBad ? 'border-red-300' : 'border-gray-200'}`} />
            <button type="button" onClick={() => step(1)} aria-label={t('Uno más')}
              className="h-12 w-12 flex-shrink-0 rounded-xl border border-gray-200 text-xl font-bold text-gray-700 hover:bg-gray-50">+</button>
            <span className="w-20 flex-shrink-0 text-sm text-gray-500">{unitWord}</span>
          </div>
          {stockBad
            ? <span className="text-xs font-semibold text-red-600">{t('Revisa el número')}</span>
            : <span className="text-xs text-gray-400">{t('Si lo dejas vacío, queda con stock 0.')}</span>}
        </label>

        <label className="flex flex-col gap-2">
          <span className="text-sm font-bold text-gray-700">{t('¿A cuánto lo vendes?')}</span>
          <div className={`flex items-center rounded-xl border bg-white px-3 ${priceBad ? 'border-red-300' : 'border-gray-200'}`}>
            <span className="text-sm text-gray-400">{symbol}</span>
            <input value={row.price} onChange={(e) => patch(row.key, { price: e.target.value })} onKeyDown={onKey}
              inputMode="decimal" placeholder={t('Variable')}
              className="h-11 w-full min-w-0 bg-transparent px-2 text-base outline-none" />
          </div>
          {priceBad
            ? <span className="text-xs font-semibold text-red-600">{t('Revisa el número')}</span>
            : <span className="text-xs text-gray-400">{t('Opcional. Sin precio queda con «Precio variable».')}</span>}
        </label>

        <label className="flex flex-col gap-2">
          <span className="text-sm font-bold text-gray-700">{t('¿Cuánto te cuesta?')}</span>
          <div className={`flex items-center rounded-xl border bg-white px-3 ${costBad ? 'border-red-300' : 'border-gray-200'}`}>
            <span className="text-sm text-gray-400">{symbol}</span>
            <input value={row.cost ?? ''} onChange={(e) => patch(row.key, { cost: e.target.value })} onKeyDown={onKey}
              inputMode="decimal" placeholder="0"
              className="h-11 w-full min-w-0 bg-transparent px-2 text-base outline-none" />
          </div>
          {costBad
            ? <span className="text-xs font-semibold text-red-600">{t('Revisa el número')}</span>
            : <span className="text-xs text-gray-400">{t('Opcional. Lo que pagas al proveedor por cada uno.')}</span>}
        </label>
      </div>

      <div className="app-bottom-bar sticky -bottom-4 z-30 -mx-4 -mb-4 border-t border-gray-200 bg-white/95 px-4 pt-3 backdrop-blur md:-bottom-6 md:-mx-6 md:-mb-6">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
          <button onClick={() => (index === 0 ? onBackToList() : setIndex(index - 1))}
            className="flex items-center gap-1.5 rounded-xl border border-gray-200 px-4 py-3 text-sm font-bold text-gray-700 hover:bg-gray-50">
            <ArrowLeft size={14} />{t('Atrás')}
          </button>
          <button onClick={next} disabled={stockBad || priceBad || costBad || saving}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/30 hover:bg-blue-700 disabled:opacity-40">
            {last
              ? <>{saving ? <Loader2 size={16} className="animate-spin" /> : <PackageCheck size={16} />}{finishLabel}</>
              : <>{t('Siguiente')} <ArrowRight size={16} /></>}
          </button>
        </div>
      </div>
    </div>
  )
}

function confirmLabel(t, { create, update }) {
  if (create > 0 && update > 0) return t('Crear {n} y actualizar {m}', { n: create, m: update })
  if (update > 0) return update === 1 ? t('Actualizar 1 precio') : t('Actualizar {n} precios', { n: update })
  return create === 1 ? t('Crear 1 producto') : t('Crear {n} productos', { n: create })
}

/** Sin cargas: se acabaron las de hoy (negocio nuevo) o las fotos del mes. */
function LimitBox({ t, status, message }) {
  const monthly = status?.limitUnit === 'PHOTOS'
  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      <p className="font-bold">{monthly ? t('Ya usaste tus fotos de este mes') : t('Ya hiciste tus cargas con fotos de hoy')}</p>
      <p className="mt-0.5 text-xs">{message ?? (monthly
        ? t('Cada foto vuelve a estar disponible a los 30 días de usarla. Mientras tanto puedes cargar productos a mano o desde Excel.')
        : t('Mañana tienes más. Mientras tanto puedes cargar productos a mano o desde Excel.'))}</p>
    </div>
  )
}
