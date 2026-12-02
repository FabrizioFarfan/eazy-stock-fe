import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Plus, Truck, Pencil, Trash2, X, ArrowLeft } from 'lucide-react'
import { toast } from 'sonner'
import { ReportHeader } from '../../components/reports/ReportKit'
import { StateChip, ReportCard, maintInput } from '../../components/maintenance/MaintKit'
import { useMaintenanceBoard, useMaintenanceReports, useMaintenanceAction } from '../../hooks/useMaintenance'
import { maintenanceApi } from '../../services/endpoints/maintenance'
import { getErrorMessage } from '../../utils/handleApiError'
import { useT } from '../../i18n'

function UnitModal({ unit, onClose }) {
  const t = useT()
  const [form, setForm] = useState({ name: unit?.name ?? '', plate: unit?.plate ?? '', notes: unit?.notes ?? '' })
  const save = useMaintenanceAction((data) => unit ? maintenanceApi.updateUnit(unit.id, data) : maintenanceApi.createUnit(data))
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const submit = (e) => {
    e.preventDefault()
    if (!form.name.trim()) return
    save.mutate(form, {
      onSuccess: () => { toast.success(unit ? t('Unidad actualizada') : t('Unidad creada')); onClose() },
    })
  }
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 backdrop-blur-sm sm:items-center sm:p-6">
      <form onSubmit={submit} data-testid="maint-unit-form"
        className="w-full max-w-3xl rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-7">
        <div className="mb-5 flex items-center justify-between">
          <h3 className="text-lg font-extrabold text-gray-900">{unit ? t('Editar unidad') : t('Nueva unidad')}</h3>
          <button type="button" onClick={onClose} className="rounded-xl p-2 text-gray-400 hover:bg-gray-100"><X size={18} /></button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-gray-500">{t('Número o nombre')} *</span>
            <input value={form.name} onChange={set('name')} maxLength={80} autoFocus placeholder={t('Ej. Olla 07')} className={`${maintInput} font-semibold`} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-gray-500">{t('Placa')}</span>
            <input value={form.plate} onChange={set('plate')} maxLength={40} placeholder={t('Opcional')} className={maintInput} />
          </label>
          <label className="block sm:col-span-2">
            <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-gray-500">{t('Notas')}</span>
            <textarea value={form.notes} onChange={set('notes')} rows={2} maxLength={2000} placeholder={t('Marca, modelo, año… lo que ayude al mecánico')} className={`${maintInput} resize-none`} />
          </label>
        </div>
        {save.isError && <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-600">{getErrorMessage(save.error)}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-xl px-4 py-3 text-sm font-bold text-gray-500 hover:bg-gray-100">{t('Cancelar')}</button>
          <button type="submit" disabled={save.isPending || !form.name.trim()}
            className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50">
            {unit ? t('Guardar cambios') : t('Crear unidad')}
          </button>
        </div>
      </form>
    </div>
  )
}

/** MANTENIMIENTO › Unidades: la lista a la izquierda y, al elegir una, sus reportes (su historial) a la derecha. */
export default function MaintenanceUnitsPage() {
  const t = useT()
  const [params, setParams] = useSearchParams()
  const selectedId = params.get('unidad')
  const { data: board, isLoading } = useMaintenanceBoard()
  const [modal, setModal] = useState(null) // null | 'new' | unit
  const remove = useMaintenanceAction((id) => maintenanceApi.removeUnit(id))
  const history = useMaintenanceReports({ unitId: selectedId }, { enabled: !!selectedId })

  const units = board?.units ?? []
  const selected = units.find((u) => u.id === selectedId)
  const canEdit = !!board?.canApprove

  const onRemove = (u) => {
    if (!window.confirm(t('¿Dar de baja «{name}»? Sus reportes se conservan.', { name: u.name }))) return
    remove.mutate(u.id, {
      onSuccess: () => { toast.success(t('Unidad dada de baja')); if (selectedId === u.id) setParams({}) },
      onError: (e) => toast.error(getErrorMessage(e)),
    })
  }

  return (
    <div className="space-y-5">
      <ReportHeader icon={Truck} title={t('Unidades')} subtitle={t('Los camiones y máquinas que mantienes')}
        right={canEdit && (
          <button type="button" onClick={() => setModal('new')} data-testid="maint-add-unit"
            className="inline-flex items-center gap-2 rounded-2xl bg-blue-600 px-4 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/30 hover:bg-blue-700">
            <Plus size={17} /> {t('Nueva unidad')}
          </button>
        )} />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <section className={selected ? 'hidden lg:block' : ''}>
          {!isLoading && units.length === 0 && (
            <p className="rounded-2xl border-2 border-dashed border-gray-200 bg-white p-6 text-sm text-gray-500">
              {canEdit ? t('Aún no hay unidades. Agrega la primera con «Nueva unidad».') : t('Aún no hay unidades. Pídele al jefe de planta que las agregue.')}
            </p>
          )}
          <ul className="space-y-2">
            {units.map((u) => (
              <li key={u.id} data-testid="maint-unit-row"
                className={`flex items-center gap-2 rounded-2xl border bg-white px-3.5 py-3 shadow-sm ${selectedId === u.id ? 'border-blue-400 ring-2 ring-blue-500/15' : 'border-gray-100'}`}>
                <button type="button" onClick={() => setParams({ unidad: u.id })} className="min-w-0 flex-1 text-left">
                  <p className="truncate text-sm font-extrabold text-gray-900">{u.name}</p>
                  <p className="truncate text-[11px] text-gray-400">{[u.plate, u.notes].filter(Boolean).join(' · ') || '—'}</p>
                </button>
                <StateChip state={u.state} className="flex-shrink-0" />
                {canEdit && (
                  <>
                    <button type="button" onClick={() => setModal(u)} title={t('Editar')} className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700"><Pencil size={15} /></button>
                    <button type="button" onClick={() => onRemove(u)} title={t('Dar de baja')} className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-600"><Trash2 size={15} /></button>
                  </>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section>
          {selected ? (
            <div className="space-y-3">
              <button type="button" onClick={() => setParams({})} className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-600 lg:hidden">
                <ArrowLeft size={15} /> {t('Unidades')}
              </button>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-sm">
                <div className="min-w-0">
                  <p className="text-xl font-extrabold text-gray-900">{selected.name}</p>
                  <p className="text-xs text-gray-400">{[selected.plate, selected.notes].filter(Boolean).join(' · ') || '—'}</p>
                </div>
                <StateChip state={selected.state} />
                {board?.canReport && (
                  <Link to={`/mantenimiento/reportes/nuevo?unidad=${selected.id}`}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white hover:bg-blue-700 sm:w-auto">
                    <Plus size={16} /> {t('Reportar falla o revisión')}
                  </Link>
                )}
              </div>
              <h3 className="pt-1 text-sm font-extrabold uppercase tracking-wide text-gray-500">{t('Historial de la unidad')}</h3>
              {(history.data ?? []).map((r) => <ReportCard key={r.id} report={r} />)}
              {!history.isLoading && (history.data ?? []).length === 0 && (
                <p className="rounded-2xl bg-white p-6 text-sm text-gray-500 shadow-sm">{t('Esta unidad no tiene reportes todavía.')}</p>
              )}
            </div>
          ) : units.length > 0 && (
            <p className="hidden rounded-2xl border-2 border-dashed border-gray-200 p-8 text-sm text-gray-400 lg:block">
              {t('Elige una unidad para ver su historial de reportes.')}
            </p>
          )}
        </section>
      </div>

      {modal && <UnitModal unit={modal === 'new' ? null : modal} onClose={() => setModal(null)} />}
    </div>
  )
}
