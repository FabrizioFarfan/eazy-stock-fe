import { useEffect, useRef, useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import { useT } from '../../i18n'
import { formatNumericDate, localISODate } from '../../utils/formatDate'
import { formatQty } from '../../utils/quantity'
import { parseExpiry, addMonths, expiryWarning, expiryConflict } from '../../utils/expiryInput'

const SHORTCUTS = [
  { months: 6, label: '+6 meses' },
  { months: 12, label: '+1 año' },
  { months: 24, label: '+2 años' },
]

/**
 * «Vence» de una línea de recepción (William, 9-dic-2026): se teclea como viene impreso (dd/mm/aa o mm/aa), sin
 * calendario, o con un atajo. Vacío = no se toca nada. Tab y Enter saltan al «Vence» del producto siguiente.
 *
 *  - `value`  'YYYY-MM-DD' o '' / undefined.
 *  - `onChange(iso, invalid)`  iso '' si está vacío o no se entiende; `invalid` true si hay texto que no es fecha.
 *  - `choice` / `onChoice`  'old' | 'new' cuando el producto ya tenía otra fecha y queda stock viejo.
 *  - `product`  { expirationDate, currentStock, unit } para la referencia y la pregunta. Sin él, solo el campo.
 *  - `group`  nombre que comparten los campos de una misma lista, para saltar de uno al siguiente.
 */
export default function ExpiryField({ value, onChange, choice, onChoice, product = null, group = 'expiry', compact = false, testId = 'expiry-input' }) {
  const t = useT()
  const [text, setText] = useState(() => (value ? formatNumericDate(value, 'dd/MM/yyyy') : ''))
  const [touched, setTouched] = useState(false)
  const lastRef = useRef(value || '')
  const inputRef = useRef(null)

  // Cambio desde fuera (atajo, borrador restaurado, línea reiniciada).
  useEffect(() => {
    if ((value || '') === lastRef.current) return
    lastRef.current = value || ''
    setText(value ? formatNumericDate(value, 'dd/MM/yyyy') : '')
  }, [value])

  const parsed = parseExpiry(text)
  const invalid = parsed === null
  const today = localISODate()
  const warning = parsed ? expiryWarning(parsed, today) : null
  const conflict = parsed && product ? expiryConflict(product, parsed) : null
  const picked = conflict ? (choice ?? (conflict.earliest === conflict.old ? 'old' : 'new')) : null

  const emit = (raw) => {
    const p = parseExpiry(raw)
    lastRef.current = p || ''
    onChange(p || '', p === null)
  }
  const handleText = (e) => {
    // Solo dígitos y separadores: en el teléfono sale el teclado numérico y una letra suelta no estorba.
    const raw = e.target.value.replace(/[^\d/.\s-]/g, '').slice(0, 10)
    setText(raw)
    emit(raw)
  }
  const handleBlur = () => {
    setTouched(true)
    if (parsed) setText(formatNumericDate(parsed, 'dd/MM/yyyy'))
  }
  const applyShortcut = (months) => {
    const iso = addMonths(today, months)
    setText(formatNumericDate(iso, 'dd/MM/yyyy'))
    lastRef.current = iso
    onChange(iso, false)
    inputRef.current?.focus()
  }
  // Tab / Enter: al «Vence» del siguiente producto (30 líneas seguidas sin tocar el mouse).
  const handleKeyDown = (e) => {
    if (e.key !== 'Enter' && e.key !== 'Tab') return
    const all = Array.from(document.querySelectorAll(`input[data-expiry-group="${group}"]`))
    const next = all[all.indexOf(inputRef.current) + (e.shiftKey ? -1 : 1)]
    if (e.key === 'Enter') e.preventDefault()
    if (!next) return
    e.preventDefault()
    next.focus()
    next.select()
  }

  const chip = 'rounded-full border border-gray-200 bg-white px-2 py-1 text-[11px] font-semibold text-gray-600 hover:border-blue-300 hover:text-blue-700'
  return (
    <div data-testid="expiry-field">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
        <label className="flex items-center gap-2 text-xs font-semibold text-gray-600">
          {t('Vence')}
          <input
            ref={inputRef}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            data-expiry-group={group}
            data-testid={testId}
            value={text}
            onChange={handleText}
            onBlur={handleBlur}
            onFocus={(e) => e.target.select()}
            onKeyDown={handleKeyDown}
            placeholder={t('dd/mm/aa o mm/aa')}
            aria-invalid={invalid && touched}
            className={`w-36 rounded-lg border bg-white px-2.5 py-1.5 text-sm font-normal text-gray-900 outline-none focus:ring-2 ${
              invalid && touched ? 'border-red-300 focus:border-red-500 focus:ring-red-500/20' : 'border-gray-200 focus:border-blue-600 focus:ring-blue-600/20'}`}
          />
        </label>
        {SHORTCUTS.map((s) => (
          <button key={s.months} type="button" tabIndex={-1} onClick={() => applyShortcut(s.months)} className={chip}
            data-testid={`expiry-plus-${s.months}`}>
            {t(s.label)}
          </button>
        ))}
        {!compact && product?.expirationDate && (
          <span className="text-[11px] text-gray-400" data-testid="expiry-current">
            {t('Hoy: vence {date}', { date: formatNumericDate(product.expirationDate, 'MM/yyyy') })}
          </span>
        )}
      </div>
      {invalid && touched && (
        <p className="mt-1 text-xs font-medium text-red-600" data-testid="expiry-invalid">
          {t('No entiendo esa fecha. Escríbela como 31/03/27 o solo mes y año: 03/27.')}
        </p>
      )}
      {parsed && text && formatNumericDate(parsed, 'dd/MM/yyyy') !== text && (
        <p className="mt-1 text-[11px] text-gray-500">{t('Vence el {date}', { date: formatNumericDate(parsed, 'dd/MM/yyyy') })}</p>
      )}
      {warning && (
        <p className="mt-1 flex items-center gap-1 text-xs font-medium text-amber-700" data-testid="expiry-warning">
          <AlertTriangle size={11} className="flex-shrink-0" />
          {warning === 'past' ? t('Esta fecha ya pasó, ¿seguro?') : t('Vence en menos de 30 días, ¿seguro?')}
        </p>
      )}
      {conflict && (
        <div className="mt-1.5 rounded-lg bg-amber-50 p-2.5 text-xs text-gray-700" data-testid="expiry-conflict">
          <p>
            {t('Ya tienes {qty} de antes que vencen el {date}. Esta entrega queda anotada con su fecha; ¿con cuál te avisamos del producto?', {
              qty: formatQty(product.currentStock), date: formatNumericDate(conflict.old, 'dd/MM/yyyy'),
            })}
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {[['old', conflict.old, t('la de antes')], ['new', conflict.incoming, t('la nueva')]].map(([key, date, label]) => (
              <button key={key} type="button" tabIndex={-1} onClick={() => onChoice?.(key)} aria-pressed={picked === key}
                data-testid={`expiry-choice-${key}`}
                className={`rounded-full border px-2.5 py-1 font-semibold ${picked === key
                  ? 'border-amber-500 bg-amber-500 text-white' : 'border-gray-200 bg-white text-gray-600 hover:border-amber-300'}`}>
                {formatNumericDate(date, 'dd/MM/yyyy')} · {label}{conflict.earliest === date ? ` (${t('vence antes')})` : ''}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
