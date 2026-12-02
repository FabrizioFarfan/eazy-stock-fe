import { Link } from 'react-router-dom'
import { Camera, PackageCheck, PackageX, Truck, Wrench, Search as SearchIcon } from 'lucide-react'
import { useT } from '../../i18n'
import { UNIT_STATES, REPORT_STATUS, partAvailability, qty } from '../../utils/maintenance'
import { imageSrc } from '../../utils/productImage'

/** Chip del estado de una unidad (o del paso de un reporte). */
export function StateChip({ state, className = '' }) {
  const t = useT()
  const cfg = UNIT_STATES[state] ?? UNIT_STATES.OPERATING
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ${cfg.chip} ${className}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {t(cfg.label)}
    </span>
  )
}

/** «Hay 3 en almacén» / «Solo hay 1» / «No hay en almacén»: lo que el mecánico necesita saber ahí mismo. */
export function StockNotice({ stock, wanted, unit }) {
  const t = useT()
  const kind = partAvailability(stock, wanted)
  const u = unit ? ` ${unit}` : ''
  if (kind === 'enough') {
    return (
      <p data-testid="maint-stock" className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2.5 text-sm font-semibold text-emerald-700">
        <PackageCheck size={17} className="flex-shrink-0" /> {t('Hay {n} en almacén', { n: `${qty(stock)}${u}` })}
      </p>
    )
  }
  return (
    <p data-testid="maint-stock" className="flex items-center gap-2 rounded-xl bg-rose-50 px-3 py-2.5 text-sm font-semibold text-rose-700">
      <PackageX size={17} className="flex-shrink-0" />
      {kind === 'short' ? t('Solo hay {n} en almacén: habrá que pedir', { n: `${qty(stock)}${u}` }) : t('No hay en almacén: habrá que pedirla')}
    </p>
  )
}

/** Tarjeta de un reporte en listas y tablero. */
export function ReportCard({ report }) {
  const t = useT()
  const partName = report.part?.name ?? report.partText
  const thumb = report.photos?.[0]
  return (
    <Link to={`/mantenimiento/reportes/${report.id}`} data-testid="maint-report-card"
      className="flex gap-3 rounded-2xl border border-gray-100 bg-white p-3.5 shadow-sm transition hover:border-blue-200 hover:shadow-md">
      {thumb ? (
        <img src={imageSrc(thumb.thumbUrl ?? thumb.url)} alt="" className="h-16 w-16 flex-shrink-0 rounded-xl object-cover" />
      ) : (
        <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-xl bg-gray-50 text-gray-300">
          {report.kind === 'REVIEW' ? <SearchIcon size={22} /> : <Wrench size={22} />}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className="truncate text-sm font-extrabold text-gray-900"><Truck size={13} className="mr-1 inline text-gray-400" />{report.unitName}</p>
          <span className="text-[11px] font-semibold text-gray-400">#{report.number}</span>
          {report.step
            ? <StateChip state={report.step} />
            : <span className="rounded-full bg-gray-100 px-2.5 py-1 text-[11px] font-bold text-gray-500">{t(REPORT_STATUS.CLOSED)}</span>}
        </div>
        <p className="mt-1 line-clamp-2 text-sm text-gray-600">{report.description}</p>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 text-[11px] text-gray-400">
          <span>{report.reporterName}</span>
          {partName && <span className="truncate font-semibold text-gray-500">{qty(report.quantity)} × {partName}</span>}
          {report.photos?.length > 0 && <span className="inline-flex items-center gap-1"><Camera size={11} /> {report.photos.length}</span>}
        </p>
      </div>
    </Link>
  )
}

export const maintInput =
  'w-full rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-base text-gray-900 outline-none transition placeholder:text-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20'
