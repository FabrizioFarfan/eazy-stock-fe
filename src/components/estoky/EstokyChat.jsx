import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Loader2, Mic, Send, Square, X } from 'lucide-react'
import Estoky from '../ui/Estoky'
import { estokyApi } from '../../services/endpoints/estoky'
import { getErrorCode, getErrorMessage } from '../../utils/handleApiError'
import { formatPrice } from '../../utils/formatMoney'
import { useT } from '../../i18n'

/**
 * El chat con Estoky (Frank, 24-dic-2026): «¿cuánto tengo del F001?». Botón en la barra de arriba; se abre como
 * panel a la derecha en PC y a pantalla completa en el celular. Sólo pregunta: no cambia nada del inventario.
 * La conversación vive mientras la pestaña está abierta (no se guarda en el navegador).
 */
const speech = () => (typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition || null : null)
const qty = (n) => Number(n ?? 0).toLocaleString(undefined, { maximumFractionDigits: 3 })

export function EstokyChatButton() {
  const t = useT()
  const [status, setStatus] = useState(null)
  const [open, setOpen] = useState(false)
  const [turns, setTurns] = useState([]) // { role: 'user'|'estoky', text, products?, error? }

  useEffect(() => {
    let alive = true
    estokyApi.status().then((r) => { if (alive) setStatus(r.data.data) }).catch(() => {})
    return () => { alive = false }
  }, [])

  if (!status?.enabled) return null
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} data-testid="estoky-open" title={t('Pregúntale a Estoky')}
        className="flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 py-1 pl-1.5 pr-2.5 text-xs font-bold text-amber-900 transition-colors hover:bg-amber-100">
        <Estoky size={22} animated={false} />
        <span className="hidden sm:inline">{t('Pregúntale a Estoky')}</span>
      </button>
      {open && <EstokyChatPanel t={t} status={status} setStatus={setStatus} turns={turns} setTurns={setTurns} onClose={() => setOpen(false)} />}
    </>
  )
}

function EstokyChatPanel({ t, status, setStatus, turns, setTurns, onClose }) {
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [listening, setListening] = useState(false)
  const endRef = useRef(null)
  const inputRef = useRef(null)
  const recRef = useRef(null)
  const canListen = !!speech()
  const left = status?.remaining ?? 0

  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end' }) }, [turns, busy])
  useEffect(() => { inputRef.current?.focus() }, [])
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey); try { recRef.current?.abort() } catch { /* ya parado */ } }
  }, [onClose])

  const send = async (raw) => {
    const message = (raw ?? text).trim()
    if (!message || busy) return
    try { recRef.current?.stop() } catch { /* ya parado */ }
    const history = turns.filter((x) => !x.error).slice(-6).map((x) => ({ role: x.role, text: x.text.slice(0, 1200) }))
    setTurns((prev) => [...prev, { role: 'user', text: message }])
    setText('')
    setBusy(true)
    try {
      const r = (await estokyApi.ask(message, history)).data.data
      setTurns((prev) => [...prev, { role: 'estoky', text: r.answer, products: r.products ?? [] }])
      setStatus((s) => ({ ...s, remaining: r.remaining, limitMax: r.limitMax }))
    } catch (e) {
      const limit = getErrorCode(e) === 'ESTOKY_CHAT_LIMIT'
      if (limit) setStatus((s) => ({ ...s, remaining: 0 }))
      setTurns((prev) => [...prev, { role: 'estoky', error: true, text: getErrorMessage(e) }])
    } finally {
      setBusy(false)
      inputRef.current?.focus()
    }
  }

  const listen = () => {
    const Rec = speech()
    if (!Rec) return
    if (listening) { try { recRef.current?.stop() } catch { /* ya parado */ } setListening(false); return }
    const rec = new Rec()
    recRef.current = rec
    rec.lang = document.documentElement.lang || navigator.language || 'es-PE'
    rec.interimResults = true
    rec.onresult = (e) => { let s = ''; for (let i = 0; i < e.results.length; i++) s += e.results[i][0].transcript; setText(s.slice(0, 500)) }
    rec.onerror = () => setListening(false)
    rec.onend = () => setListening(false)
    try { rec.start(); setListening(true) } catch { setListening(false) }
  }

  const examples = [t('¿Cuánto tengo del F001?'), t('¿Me queda cinta teflón?'), t('¿Qué se está acabando?')]

  return createPortal(
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={t('Pregúntale a Estoky')}>
      <button type="button" className="absolute inset-0 hidden cursor-default bg-gray-900/30 sm:block" onClick={onClose} aria-label={t('Cerrar')} />
      <div className="estoky-chat-panel relative flex w-full flex-col bg-white shadow-2xl sm:w-[440px] sm:border-l sm:border-gray-200" data-testid="estoky-panel">
        <header className="flex items-center gap-3 border-b border-gray-100 px-4 py-3">
          <Estoky size={40} mood={busy ? 'lee' : 'hola'} />
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-bold text-gray-900">Estoky</h2>
            <p className="truncate text-xs text-gray-500">{t('Te quedan {n} preguntas hoy', { n: left })}</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-xl p-2 text-gray-500 hover:bg-gray-100" aria-label={t('Cerrar')}><X size={18} /></button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-4 py-4" aria-live="polite">
          {turns.length === 0 && (
            <div className="flex flex-col gap-3">
              <p className="text-sm text-gray-700">{t('Pregúntame por un producto con su código o su nombre y te digo cuánto tienes. También te digo qué se está acabando.')}</p>
              <p className="text-xs text-gray-400">{t('Solo miro tu inventario: no cambio nada.')}</p>
              <div className="flex flex-wrap gap-2">
                {examples.map((x) => (
                  <button key={x} type="button" onClick={() => send(x)} disabled={left === 0}
                    className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-40">{x}</button>
                ))}
              </div>
            </div>
          )}
          <div className="flex min-w-0 flex-col gap-3">
            {turns.map((x, i) => x.role === 'user' ? (
              <div key={i} className="ml-10 max-w-[85%] self-end break-words rounded-2xl rounded-br-md bg-blue-600 px-3.5 py-2 text-sm text-white">{x.text}</div>
            ) : (
              <div key={i} className="flex w-full min-w-0 flex-col gap-2">
                <div className={`mr-6 self-start whitespace-pre-line break-words rounded-2xl rounded-bl-md px-3.5 py-2 text-sm ${x.error ? 'bg-amber-50 text-amber-900 ring-1 ring-amber-200' : 'bg-gray-100 text-gray-900'}`}>{x.text}</div>
                {x.products?.length > 0 && (
                  <ul className="flex w-full min-w-0 flex-col gap-1.5">
                    {x.products.map((p) => (
                      <li key={p.id} className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 bg-white px-3 py-2 shadow-sm">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-gray-900">{p.name}</p>
                          <p className="truncate text-xs text-gray-500">{p.sku}{p.locationName ? ` · ${p.locationName}` : ''} · {formatPrice(p.salePrice ?? 0)}</p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className={`text-base font-bold ${p.lowStock ? 'text-amber-700' : 'text-gray-900'}`}>{qty(p.currentStock)}</p>
                          <p className="text-[11px] text-gray-400">{p.lowStock ? t('Queda poco') : t(p.unit ?? 'unidad')}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
            {busy && <div className="flex items-center gap-2 self-start rounded-2xl bg-gray-100 px-3.5 py-2 text-sm text-gray-500"><Loader2 size={14} className="animate-spin" /> {t('Estoky está mirando…')}</div>}
            <div ref={endRef} />
          </div>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); send() }} className="estoky-chat-form flex items-end gap-2 border-t border-gray-100 px-3 pt-3">
          {canListen && (
            <button type="button" onClick={listen} aria-pressed={listening} title={listening ? t('Parar') : t('Hablar')}
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${listening ? 'border-red-300 bg-red-50 text-red-600' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
              {listening ? <Square size={16} /> : <Mic size={18} />}
            </button>
          )}
          <input ref={inputRef} value={text} onChange={(e) => setText(e.target.value)} maxLength={500} disabled={left === 0}
            placeholder={left === 0 ? t('Mañana tienes más preguntas') : listening ? t('Te escucho…') : t('Escribe tu pregunta')} data-testid="estoky-input"
            className="h-11 min-w-0 flex-1 rounded-xl border border-gray-200 px-3 text-sm outline-none focus:border-blue-500" />
          <button type="submit" disabled={!text.trim() || busy || left === 0} data-testid="estoky-send" aria-label={t('Enviar')}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40">
            <Send size={17} />
          </button>
        </form>
      </div>
    </div>,
    document.body,
  )
}
