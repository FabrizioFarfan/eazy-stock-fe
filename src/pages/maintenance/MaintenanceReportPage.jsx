import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Check, Undo2, Send, Truck, CheckCircle2, Loader2, X } from 'lucide-react'
import { toast } from 'sonner'
import { useQueryClient } from '@tanstack/react-query'
import PartPicker from '../../components/maintenance/PartPicker'
import PhotoStrip from '../../components/maintenance/PhotoStrip'
import { StateChip, StockNotice, maintInput } from '../../components/maintenance/MaintKit'
import { useMaintenanceReport, useMaintenanceAction, MAINT_KEY } from '../../hooks/useMaintenance'
import { maintenanceApi } from '../../services/endpoints/maintenance'
import { MAX_PHOTOS, uploadReportPhotos } from '../../utils/maintenancePhotos'
import { EVENT_LABEL, REPORT_STATUS, qty } from '../../utils/maintenance'
import { imageSrc } from '../../utils/productImage'
import { getErrorMessage } from '../../utils/handleApiError'
import { useT, dateLocale } from '../../i18n'

const when = (iso) => iso ? new Intl.DateTimeFormat(dateLocale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso)) : ''

const Box = ({ title, children, className = '' }) => (
  <section className={`rounded-2xl bg-white p-4 shadow-sm sm:p-5 ${className}`}>
    {title && <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wide text-gray-400">{title}</h3>}
    {children}
  </section>
)

/** El jefe de planta: aprobar, o devolver escribiendo qué falta. */
function DecisionBox({ report }) {
  const t = useT()
  const [returning, setReturning] = useState(false)
  const [note, setNote] = useState('')
  const decide = useMaintenanceAction(({ approve, note: n }) => maintenanceApi.decide(report.id, approve, n))
  const run = (approve) => decide.mutate({ approve, note: note.trim() || null }, {
    onSuccess: () => toast.success(approve ? t('Reporte aprobado') : t('Devuelto al mecánico')),
  })
  return (
    <Box title={t('Tu decisión')} className="ring-2 ring-amber-300/60">
      {!returning ? (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button type="button" disabled={decide.isPending} onClick={() => run(true)} data-testid="maint-approve"
            className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-4 text-base font-extrabold text-white hover:bg-emerald-700 disabled:opacity-50">
            <Check size={19} /> {t('Aprobar')}
          </button>
          <button type="button" disabled={decide.isPending} onClick={() => setReturning(true)} data-testid="maint-return"
            className="flex items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white px-4 py-4 text-base font-extrabold text-gray-700 hover:bg-gray-50 disabled:opacity-50">
            <Undo2 size={19} /> {t('Faltan datos')}
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} autoFocus maxLength={2000} data-testid="maint-return-note"
            placeholder={t('Escribe qué falta: el mecánico lo completa y te lo reenvía')} className={`${maintInput} resize-none`} />
          <div className="flex gap-2">
            <button type="button" onClick={() => setReturning(false)} className="rounded-xl px-4 py-3 text-sm font-bold text-gray-500 hover:bg-gray-100">{t('Cancelar')}</button>
            <button type="button" disabled={!note.trim() || decide.isPending} onClick={() => run(false)} data-testid="maint-return-send"
              className="flex-1 rounded-xl bg-gray-900 px-4 py-3 text-sm font-extrabold text-white hover:bg-black disabled:opacity-40">{t('Devolver al mecánico')}</button>
          </div>
        </div>
      )}
      {decide.isError && <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-600">{getErrorMessage(decide.error)}</p>}
    </Box>
  )
}

/** El mecánico: completar lo que le pidieron y reenviar. */
function ResubmitBox({ report }) {
  const t = useT()
  const [description, setDescription] = useState(report.description)
  const [note, setNote] = useState('')
  const [part, setPart] = useState({
    product: report.part ? { id: report.part.productId, name: report.part.name, sku: report.part.sku, unit: report.part.unit, currentStock: report.part.inStock } : null,
    text: report.partText ?? '', quantity: report.quantity != null ? qty(report.quantity) : '1',
  })
  const resubmit = useMaintenanceAction((data) => maintenanceApi.resubmit(report.id, data))
  const send = () => {
    const hasPart = !!part.product || !!part.text.trim()
    resubmit.mutate({
      description: description.trim() || null,
      productId: part.product?.id ?? null,
      partText: part.product ? null : part.text.trim() || null,
      quantity: hasPart && Number(part.quantity) > 0 ? Number(part.quantity) : null,
      note: note.trim() || null,
    }, { onSuccess: () => toast.success(t('Reporte reenviado')) })
  }
  return (
    <Box title={t('Completa y reenvía')} className="ring-2 ring-sky-300/60">
      <p className="mb-3 rounded-xl bg-sky-50 px-3.5 py-3 text-sm font-semibold text-sky-900" data-testid="maint-asked">
        {report.decidedByName}: «{report.decisionNote}»
      </p>
      <div className="space-y-3">
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} maxLength={4000} data-testid="maint-resubmit-description" className={`${maintInput} resize-none`} />
        <PartPicker value={part} onChange={setPart} />
        <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000} placeholder={t('Respuesta para el jefe de planta (opcional)')} className={maintInput} />
        <button type="button" disabled={resubmit.isPending || !description.trim()} onClick={send} data-testid="maint-resubmit"
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-4 py-4 text-base font-extrabold text-white hover:bg-blue-700 disabled:opacity-50">
          <Send size={18} /> {t('Reenviar al jefe de planta')}
        </button>
      </div>
      {resubmit.isError && <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-600">{getErrorMessage(resubmit.error)}</p>}
    </Box>
  )
}

/** DETALLE DE UN REPORTE: en PC, el reporte a la izquierda y la acción + historial a la derecha. */
export default function MaintenanceReportPage() {
  const t = useT()
  const { id } = useParams()
  const qc = useQueryClient()
  const { data: r, isLoading, error } = useMaintenanceReport(id)
  const [zoom, setZoom] = useState(null)
  const [uploading, setUploading] = useState(false)
  const close = useMaintenanceAction((note) => maintenanceApi.close(id, note))

  if (isLoading) return <div className="flex justify-center py-20 text-gray-300"><Loader2 className="animate-spin" /></div>
  if (error || !r) {
    return (
      <div className="space-y-3">
        <Link to="/mantenimiento" className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-600"><ArrowLeft size={15} /> {t('Mantenimiento')}</Link>
        <p className="rounded-2xl bg-red-50 p-5 text-sm font-semibold text-red-600">{error ? getErrorMessage(error) : t('Reporte no encontrado')}</p>
      </div>
    )
  }

  const addPhotos = async (files) => {
    const room = MAX_PHOTOS - (r.photos?.length ?? 0)
    setUploading(true)
    const failed = await uploadReportPhotos(r.id, files.slice(0, room))
    setUploading(false)
    qc.invalidateQueries({ queryKey: [MAINT_KEY] })
    if (failed > 0) toast.error(t('{n} foto(s) no subieron. Inténtalo otra vez.', { n: failed }))
  }
  const onClose = () => {
    const note = window.prompt(t('¿Cerrar el reporte? Puedes dejar una nota (opcional):'), '')
    if (note === null) return
    close.mutate(note.trim() || null, {
      onSuccess: () => toast.success(t('Reporte cerrado')),
      onError: (e) => toast.error(getErrorMessage(e)),
    })
  }
  const partName = r.part?.name ?? r.partText

  return (
    <div className="space-y-4" data-testid="maint-report">
      <Link to="/mantenimiento" className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-600"><ArrowLeft size={15} /> {t('Mantenimiento')}</Link>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h2 className="text-2xl font-extrabold text-gray-900"><Truck size={22} className="mr-2 inline text-gray-400" />{r.unitName}</h2>
        <span className="text-sm font-bold text-gray-400">{t('Reporte #{n}', { n: r.number })}</span>
        {r.step ? <StateChip state={r.step} /> : <span className="rounded-full bg-gray-100 px-2.5 py-1 text-[11px] font-bold text-gray-500">{t(REPORT_STATUS.CLOSED)}</span>}
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
        <div className="space-y-4">
          <Box title={r.kind === 'REVIEW' ? t('Revisión') : t('Falla')}>
            <p className="whitespace-pre-wrap text-base text-gray-800" data-testid="maint-report-description">{r.description}</p>
            <p className="mt-3 text-xs text-gray-400">{r.reporterName} · {when(r.createdAt)}{r.unitPlate ? ` · ${r.unitPlate}` : ''}</p>
          </Box>

          <Box title={t('Fotos')}>
            {(r.photos ?? []).length > 0 ? (
              <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {r.photos.map((p) => (
                  <li key={p.id}>
                    <button type="button" onClick={() => setZoom(p)} className="block aspect-square w-full overflow-hidden rounded-xl bg-gray-100" data-testid="maint-report-photo">
                      <img src={imageSrc(p.thumbUrl ?? p.url)} alt="" className="h-full w-full object-cover" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-gray-400">{t('Sin fotos.')}</p>}
            {r.canAddPhoto && (r.photos?.length ?? 0) < MAX_PHOTOS && (
              <div className="mt-3">
                <PhotoStrip items={[]} max={MAX_PHOTOS} onAdd={addPhotos} disabled={uploading} />
                {uploading && <p className="mt-1 flex items-center gap-2 text-xs font-semibold text-gray-500"><Loader2 size={13} className="animate-spin" /> {t('Subiendo…')}</p>}
              </div>
            )}
          </Box>

          <Box title={t('Refacción')}>
            {partName ? (
              <div className="space-y-2.5">
                <p className="text-base font-extrabold text-gray-900">{qty(r.quantity)} × {partName}</p>
                {r.part
                  ? <StockNotice stock={r.part.inStock} wanted={r.part.requested} unit={r.part.unit} />
                  : <p className="rounded-xl bg-gray-50 px-3 py-2.5 text-sm text-gray-500">{t('Escrita a mano: no está en el catálogo.')}</p>}
              </div>
            ) : <p className="text-sm text-gray-400">{t('No se pidió refacción.')}</p>}
          </Box>
        </div>

        {/* En el teléfono, lo que toca hacer va primero. */}
        <div className="order-first space-y-4 lg:order-none">
          {r.canDecide && <DecisionBox report={r} />}
          {r.canResubmit && <ResubmitBox key={r.status + r.decidedAt} report={r} />}
          {r.status === 'NEEDS_INFO' && !r.canResubmit && (
            <Box><p className="text-sm font-semibold text-sky-900">{t('Devuelto al mecánico:')} «{r.decisionNote}»</p></Box>
          )}
          {r.status === 'PENDING' && !r.canDecide && (
            <Box><p className="text-sm font-semibold text-amber-800">{t('Enviado. Espera la aprobación del jefe de planta: te avisaremos.')}</p></Box>
          )}
          {r.status === 'APPROVED' && (
            <Box className="ring-2 ring-emerald-300/60">
              <p className="flex items-start gap-2 text-sm font-semibold text-emerald-800" data-testid="maint-approved">
                <CheckCircle2 size={18} className="mt-0.5 flex-shrink-0" />
                <span>
                  {t('Aprobado por {name}.', { name: r.decidedByName ?? '—' })}{' '}
                  {r.partInStock === false ? t('La refacción no está en almacén: queda esperando refacción.')
                    : r.partInStock === true ? t('La refacción está en almacén: ya se puede instalar.')
                    : t('Ya se puede trabajar en la unidad.')}
                </span>
              </p>
              {r.decisionNote && <p className="mt-2 text-sm text-gray-600">«{r.decisionNote}»</p>}
            </Box>
          )}
          {r.canClose && r.status !== 'PENDING' && (
            <button type="button" onClick={onClose} disabled={close.isPending} data-testid="maint-close"
              className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3.5 text-sm font-bold text-gray-700 hover:bg-gray-50 disabled:opacity-50">
              {t('Cerrar reporte (trabajo terminado)')}
            </button>
          )}

          <Box title={t('Historial')}>
            <ol className="space-y-3">
              {(r.events ?? []).map((e, i) => (
                <li key={i} className="flex gap-3" data-testid="maint-event">
                  <span className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full bg-blue-500" />
                  <div className="min-w-0">
                    <p className="text-sm text-gray-800"><b>{e.actorName}</b> · {t(EVENT_LABEL[e.action] ?? e.action)}</p>
                    {e.note && <p className="text-sm text-gray-500">«{e.note}»</p>}
                    <p className="text-[11px] text-gray-400">{when(e.at)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Box>
        </div>
      </div>

      {zoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4" onClick={() => setZoom(null)}>
          <button type="button" className="absolute right-4 top-4 rounded-full bg-white/15 p-2 text-white"><X size={20} /></button>
          <img src={imageSrc(zoom.url)} alt="" className="max-h-full max-w-full rounded-xl object-contain" />
        </div>
      )}
    </div>
  )
}
