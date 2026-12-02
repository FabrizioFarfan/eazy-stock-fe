import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Wrench, Truck, ClipboardList } from 'lucide-react'
import { ReportHeader } from '../../components/reports/ReportKit'
import { StateChip, ReportCard } from '../../components/maintenance/MaintKit'
import { useMaintenanceBoard, useMaintenanceReports } from '../../hooks/useMaintenance'
import { UNIT_STATES } from '../../utils/maintenance'
import { getErrorMessage } from '../../utils/handleApiError'
import { useT } from '../../i18n'

const COUNTERS = [
  ['OPERATING', 'operating'],
  ['WAITING_APPROVAL', 'waitingApproval'],
  ['IN_REVIEW', 'inReview'],
  ['WAITING_PART', 'waitingPart'],
  ['READY_TO_INSTALL', 'readyToInstall'],
]

/**
 * MANTENIMIENTO › tablero (nota 260): cómo está cada unidad y los reportes abiertos.
 * En PC, unidades a la izquierda y reportes a la derecha; en el teléfono, primero el botón de reportar.
 */
export default function MaintenanceBoardPage() {
  const t = useT()
  const { data: board, isLoading, error } = useMaintenanceBoard()
  const [tab, setTab] = useState('open')
  const closed = useMaintenanceReports({ status: 'CLOSED' }, { enabled: tab === 'closed' })

  if (error) {
    return <p className="rounded-2xl bg-red-50 p-5 text-sm font-semibold text-red-600">{getErrorMessage(error)}</p>
  }
  const units = board?.units ?? []
  const open = board?.open ?? []
  const mine = open.filter((r) => r.canDecide || r.canResubmit)

  return (
    <div className="space-y-5">
      <ReportHeader icon={Wrench} title={t('Mantenimiento')}
        subtitle={t('Cómo está cada unidad y qué reportes están abiertos')}
        right={board?.canReport && units.length > 0 && (
          <Link to="/mantenimiento/reportes/nuevo" data-testid="maint-new-report"
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 py-3.5 text-base font-bold text-white shadow-md shadow-blue-600/30 transition hover:bg-blue-700 sm:w-auto sm:py-3 sm:text-sm">
            <Plus size={18} /> {t('Reportar falla o revisión')}
          </Link>
        )} />

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
        {COUNTERS.map(([state, key]) => (
          <div key={state} data-testid={`maint-count-${state}`} className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-gray-400">
              <span className={`h-2 w-2 rounded-full ${UNIT_STATES[state].dot}`} /> {t(UNIT_STATES[state].label)}
            </p>
            <p className="mt-1 text-3xl font-extrabold text-gray-900">{isLoading ? '—' : board?.[key] ?? 0}</p>
          </div>
        ))}
      </div>

      {!isLoading && units.length === 0 && (
        <div className="rounded-2xl border-2 border-dashed border-gray-200 bg-white p-8">
          <Truck size={30} className="text-gray-300" />
          <p className="mt-3 text-lg font-extrabold text-gray-900">{t('Primero, da de alta tus unidades')}</p>
          <p className="mt-1 max-w-xl text-sm text-gray-500">{t('Cada camión o máquina que mantienes, con su número y su placa. Después el mecánico podrá reportar fallas desde su teléfono.')}</p>
          {board?.canApprove
            ? <Link to="/mantenimiento/unidades" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700"><Plus size={16} /> {t('Agregar unidades')}</Link>
            : <p className="mt-3 text-sm font-semibold text-gray-400">{t('Pídele al jefe de planta que las agregue.')}</p>}
        </div>
      )}

      {units.length > 0 && (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <section>
            <div className="mb-2.5 flex items-center justify-between">
              <h3 className="text-sm font-extrabold uppercase tracking-wide text-gray-500">{t('Unidades')}</h3>
              <Link to="/mantenimiento/unidades" className="text-xs font-bold text-blue-600 hover:underline">{t('Ver todas')}</Link>
            </div>
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              {units.map((u) => (
                <li key={u.id}>
                  <Link to={`/mantenimiento/unidades?unidad=${u.id}`} data-testid="maint-unit"
                    className="flex h-full flex-col gap-2 rounded-2xl border border-gray-100 bg-white px-3.5 py-3 shadow-sm transition hover:border-blue-200">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold text-gray-900">{u.name}</p>
                      <p className="truncate text-[11px] text-gray-400">{u.plate || '—'}</p>
                    </div>
                    <StateChip state={u.state} className="self-start" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <div className="mb-2.5 flex flex-wrap items-center gap-2">
              <h3 className="mr-auto text-sm font-extrabold uppercase tracking-wide text-gray-500">{t('Reportes')}</h3>
              {[['open', t('Abiertos')], ['closed', t('Cerrados')]].map(([k, label]) => (
                <button key={k} type="button" onClick={() => setTab(k)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${tab === k ? 'bg-gray-900 text-white' : 'bg-white text-gray-500 ring-1 ring-gray-200 hover:bg-gray-50'}`}>
                  {label}{k === 'open' && open.length > 0 ? ` · ${open.length}` : ''}
                </button>
              ))}
            </div>
            {tab === 'open' && mine.length > 0 && (
              <p data-testid="maint-todo" className="mb-2.5 rounded-xl bg-amber-50 px-3.5 py-2.5 text-sm font-semibold text-amber-800">
                {mine.length === 1 ? t('1 reporte espera por ti') : t('{n} reportes esperan por ti', { n: mine.length })}
              </p>
            )}
            <div className="space-y-2.5">
              {(tab === 'open' ? open : closed.data ?? []).map((r) => <ReportCard key={r.id} report={r} />)}
              {tab === 'open' && !isLoading && open.length === 0 && (
                <div className="rounded-2xl bg-white p-6 text-sm text-gray-500 shadow-sm">
                  <ClipboardList size={24} className="mb-2 text-emerald-500" />
                  {t('Sin reportes abiertos: todas las unidades están operando.')}
                </div>
              )}
              {tab === 'closed' && !closed.isLoading && (closed.data ?? []).length === 0 && (
                <p className="rounded-2xl bg-white p-6 text-sm text-gray-500 shadow-sm">{t('Todavía no hay reportes cerrados.')}</p>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
