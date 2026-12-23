import { Check } from 'lucide-react'
import { useT } from '../../i18n'

const STEPS = [
  { n: 1, label: 'Toma las fotos' },
  { n: 2, label: 'Revisa' },
  { n: 3, label: 'Descarga' },
]

/** Los tres pasos, siempre a la vista (nota 301): 1 Toma las fotos · 2 Revisa · 3 Descarga. */
export default function VoucherSteps({ current }) {
  const t = useT()
  return (
    <ol className="flex items-stretch gap-1.5 sm:gap-3" data-testid="voucher-steps">
      {STEPS.map((s) => {
        const done = s.n < current
        const active = s.n === current
        return (
          <li key={s.n} aria-current={active ? 'step' : undefined}
            className={`flex min-w-0 flex-1 flex-col items-center gap-1 rounded-2xl border px-1.5 py-2 text-center sm:flex-row sm:gap-2 sm:px-4 sm:py-3 sm:text-left ${active
              ? 'border-blue-600 bg-blue-600 text-white shadow-md shadow-blue-600/25'
              : done ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-gray-200 bg-white text-gray-500'}`}>
            <span className={`flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-sm font-black ${active
              ? 'bg-white/20 text-white' : done ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-gray-500'}`}>
              {done ? <Check size={15} /> : s.n}
            </span>
            <span className="min-w-0 text-[11px] font-bold leading-tight sm:truncate sm:text-sm">{t(s.label)}</span>
          </li>
        )
      })}
    </ol>
  )
}
