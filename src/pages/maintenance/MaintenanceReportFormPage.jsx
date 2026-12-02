import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Wrench, Search, Send, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { useQueryClient } from '@tanstack/react-query'
import PartPicker from '../../components/maintenance/PartPicker'
import PhotoStrip from '../../components/maintenance/PhotoStrip'
import { StateChip, maintInput } from '../../components/maintenance/MaintKit'
import { useMaintenanceBoard, MAINT_KEY } from '../../hooks/useMaintenance'
import { maintenanceApi } from '../../services/endpoints/maintenance'
import { MAX_PHOTOS, uploadReportPhotos } from '../../utils/maintenancePhotos'
import { getErrorMessage } from '../../utils/handleApiError'
import { useT } from '../../i18n'

const Step = ({ n, title, children }) => (
  <section className="rounded-2xl bg-white p-4 shadow-sm sm:p-5">
    <h3 className="mb-3 flex items-center gap-2.5 text-base font-extrabold text-gray-900">
      <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-extrabold text-white">{n}</span>
      {title}
    </h3>
    {children}
  </section>
)

/**
 * REPORTAR FALLA O REVISIÓN (nota 260): lo llena el mecánico desde el teléfono, de pie junto a la unidad.
 * Botones grandes, la cámara a un toque y la respuesta de si la refacción está en almacén ahí mismo.
 * En PC va en dos columnas: qué pasó a la izquierda; fotos y refacción a la derecha.
 */
export default function MaintenanceReportFormPage() {
  const t = useT()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [params] = useSearchParams()
  const { data: board, isLoading } = useMaintenanceBoard()
  const units = board?.units ?? []

  const [unitId, setUnitId] = useState(params.get('unidad') ?? '')
  const [kind, setKind] = useState('FAILURE')
  const [description, setDescription] = useState('')
  const [part, setPart] = useState({ product: null, text: '', quantity: '1' })
  const [photos, setPhotos] = useState([]) // [{ key, file, url }]
  const [sending, setSending] = useState(null) // null | 'report' | número de foto
  const [error, setError] = useState(null)

  // Las vistas previas son URL de objeto: se sueltan al salir.
  useEffect(() => () => photos.forEach((p) => URL.revokeObjectURL(p.url)), []) // eslint-disable-line react-hooks/exhaustive-deps

  const addPhotos = (files) => setPhotos((prev) => [
    ...prev,
    ...files.slice(0, MAX_PHOTOS - prev.length).map((file) => ({ key: `${Date.now()}-${Math.random()}`, file, url: URL.createObjectURL(file) })),
  ])
  const removePhoto = (key) => setPhotos((prev) => prev.filter((p) => {
    if (p.key === key) URL.revokeObjectURL(p.url)
    return p.key !== key
  }))

  const ready = unitId && description.trim().length >= 3 && sending === null
  const busyLabel = useMemo(() => {
    if (sending === null) return null
    return sending === 'report' ? t('Enviando…') : t('Subiendo foto {a} de {b}…', { a: sending + 1, b: photos.length })
  }, [sending, photos.length, t])

  const submit = async (e) => {
    e.preventDefault()
    if (!ready) return
    setError(null)
    setSending('report')
    let report
    try {
      const hasPart = !!part.product || !!part.text.trim()
      const res = await maintenanceApi.createReport({
        unitId, kind, description: description.trim(),
        productId: part.product?.id ?? null,
        partText: part.product ? null : part.text.trim() || null,
        quantity: hasPart && Number(part.quantity) > 0 ? Number(part.quantity) : null,
      })
      report = res.data.data
    } catch (err) {
      setError(getErrorMessage(err))
      setSending(null)
      return
    }
    const failed = await uploadReportPhotos(report.id, photos.map((p) => p.file), setSending)
    qc.invalidateQueries({ queryKey: [MAINT_KEY] })
    if (failed > 0) toast.warning(t('El reporte se envió, pero {n} foto(s) no subieron. Añádelas desde el reporte.', { n: failed }))
    else toast.success(t('Reporte enviado al jefe de planta'))
    navigate(`/mantenimiento/reportes/${report.id}`, { replace: true })
  }

  if (!isLoading && board && !board.canReport) {
    return <p className="rounded-2xl bg-amber-50 p-5 text-sm font-semibold text-amber-800">{t('No tienes permiso para reportar fallas.')}</p>
  }

  return (
    <form onSubmit={submit} className="space-y-4 pb-24 lg:pb-0" data-testid="maint-report-form">
      <Link to="/mantenimiento" className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-600"><ArrowLeft size={15} /> {t('Mantenimiento')}</Link>
      <h2 className="text-2xl font-extrabold text-gray-900">{t('Reportar falla o revisión')}</h2>

      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <div className="space-y-4">
          <Step n={1} title={t('¿Qué unidad?')}>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {units.map((u) => (
                <button key={u.id} type="button" onClick={() => setUnitId(u.id)} data-testid="maint-pick-unit"
                  className={`rounded-xl border px-3 py-3 text-left transition ${unitId === u.id ? 'border-blue-600 bg-blue-600 text-white shadow-md shadow-blue-600/30' : 'border-gray-200 bg-white text-gray-900 hover:border-blue-300'}`}>
                  <span className="block truncate text-sm font-extrabold">{u.name}</span>
                  <span className={`block truncate text-[11px] ${unitId === u.id ? 'text-white/80' : 'text-gray-400'}`}>{u.plate || '—'}</span>
                </button>
              ))}
            </div>
            {unitId && units.find((u) => u.id === unitId)?.state !== 'OPERATING' && (
              <p className="mt-3 flex flex-wrap items-center gap-2 text-xs text-gray-500">
                {t('Esta unidad ya tiene un reporte abierto:')} <StateChip state={units.find((u) => u.id === unitId)?.state} />
              </p>
            )}
          </Step>

          <Step n={2} title={t('¿Qué pasa?')}>
            <div className="mb-3 grid grid-cols-2 gap-2">
              {[['FAILURE', t('Falla'), Wrench], ['REVIEW', t('Revisión'), Search]].map(([k, label, Icon]) => (
                <button key={k} type="button" onClick={() => setKind(k)}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-bold transition ${kind === k ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'}`}>
                  <Icon size={16} /> {label}
                </button>
              ))}
            </div>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} maxLength={4000}
              placeholder={t('Describe lo que viste: dónde, desde cuándo, qué ruido hace…')} data-testid="maint-description"
              className={`${maintInput} resize-none`} />
          </Step>
        </div>

        <div className="space-y-4">
          <Step n={3} title={t('Fotos')}>
            <PhotoStrip items={photos} max={MAX_PHOTOS} onAdd={addPhotos} onRemove={removePhoto} disabled={sending !== null} />
          </Step>

          <Step n={4} title={t('¿Qué refacción hace falta?')}>
            <PartPicker value={part} onChange={setPart} />
            <p className="mt-2 text-[11px] text-gray-400">{t('Si todavía no lo sabes, déjalo vacío.')}</p>
          </Step>
        </div>
      </div>

      {error && <p className="rounded-xl bg-red-50 px-3.5 py-3 text-sm font-semibold text-red-600">{error}</p>}

      {/* En el teléfono el botón queda fijo abajo, al alcance del pulgar. */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-gray-100 bg-white/95 p-3 backdrop-blur lg:static lg:flex lg:justify-end lg:border-0 lg:bg-transparent lg:p-0">
        <button type="submit" disabled={!ready} data-testid="maint-send"
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-6 py-4 text-base font-extrabold text-white shadow-lg shadow-blue-600/30 transition hover:bg-blue-700 disabled:opacity-40 lg:w-auto">
          {sending !== null ? <Loader2 size={19} className="animate-spin" /> : <Send size={19} />}
          {busyLabel ?? t('Enviar al jefe de planta')}
        </button>
      </div>
    </form>
  )
}
