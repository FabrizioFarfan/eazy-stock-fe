import { useT } from '../../i18n'
import { DOC_TYPES, cellDoubt } from '../../utils/vouchers'
import { applyField, fieldValue } from '../../utils/voucherFields'

/** Una celda editable. En amarillo si está vacía o si Estoky la leyó con dudas. */
export default function VoucherInput({ row, f, onChange, focusMark, compact = false }) {
  const t = useT()
  const value = fieldValue(row, f)
  const doubt = cellDoubt(row, f.field, value)
  const base = `w-full rounded-lg border px-2 ${compact ? 'py-1.5 text-sm' : 'py-2 text-sm'} text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 ${doubt
    ? 'border-amber-300 bg-amber-50' : 'border-gray-200 bg-white'} ${focusMark ? 'ring-2 ring-blue-500/40' : ''}`
  const label = f.raw ? f.label : t(f.label)
  if (f.kind === 'type') {
    return (
      <select value={value} aria-label={label} data-field={f.field} onChange={(e) => onChange(applyField(row, f, e.target.value))} className={base}>
        <option value="">—</option>
        {DOC_TYPES.map((d) => <option key={d.value} value={d.value}>{t(d.label)}</option>)}
      </select>
    )
  }
  return (
    <input type={f.kind === 'date' ? 'date' : 'text'} value={value} aria-label={label} data-field={f.field}
      inputMode={f.money ? 'decimal' : f.numeric ? 'numeric' : undefined}
      onChange={(e) => onChange(applyField(row, f, e.target.value))}
      className={`${base} ${f.money ? 'text-right tabular-nums' : ''}`} />
  )
}
