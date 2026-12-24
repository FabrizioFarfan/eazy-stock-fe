import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { ArrowRight, HelpCircle, Loader2, Mic, PackagePlus, Send, ShoppingCart, X } from 'lucide-react'
import Estoky from '../ui/Estoky'
import TutorialModal from '../tutorial/TutorialModal'
import { ESTOKY_STEPS } from '../tutorial/guides'
import { useAuth } from '../../context/AuthContext'
import { estokyApi } from '../../services/endpoints/estoky'
import { productsApi } from '../../services/endpoints/products'
import { suppliersApi } from '../../services/endpoints/suppliers'
import { getErrorCode, getErrorMessage } from '../../utils/handleApiError'
import { formatPrice } from '../../utils/formatMoney'
import { useT, dateLocale } from '../../i18n'
import { micDevice, micSteps, micErrorKind, isHold, micModalFor } from '../../utils/micHelp'

const isBrave = () => typeof navigator !== 'undefined' && !!navigator.brave

const MIC_ASKED_KEY = 'eazystock_estoky_mic_asked'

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
  const [tutorial, setTutorial] = useState(false)
  const { user, seenTutorials, markTutorialSeen } = useAuth()
  const navigate = useNavigate()
  const [opening, setOpening] = useState(false)
  const tutorialRef = useRef(false)
  const tutorialOpen = useRef(false)
  tutorialOpen.current = tutorial
  const endRef = useRef(null)
  const inputRef = useRef(null)
  const recRef = useRef(null)
  const canListen = !!speech()
  const left = status?.remaining ?? 0

  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end' }) }, [turns, busy])
  useEffect(() => { inputRef.current?.focus() }, [])
  // La primera vez que alguien abre el chat, el tutorial sale solo (se recuerda por usuario).
  useEffect(() => {
    if (tutorialRef.current || !seenTutorials || seenTutorials.has('estoky-chat')) return
    tutorialRef.current = true
    setTutorial(true)
    markTutorialSeen('estoky-chat')
  }, [seenTutorials, markTutorialSeen])
  // Escape cierra el chat (no con el tutorial abierto). `onClose` llega nuevo en cada dibujo de la barra de arriba:
  // se lee por referencia para que este efecto NO se rehaga. Antes se rehacía y su limpieza cortaba la escucha del
  // micrófono a los pocos instantes («un clic y se deja», Frank, 24-dic-2026).
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' && !tutorialOpen.current) onCloseRef.current() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  // El micrófono solo se corta al cerrar el chat.
  useEffect(() => () => { discardRef.current = true; try { recRef.current?.abort() } catch { /* ya parado */ } }, [])

  const send = async (raw) => {
    const message = (raw ?? text).trim()
    if (!message || busy) return
    const history = turns.filter((x) => !x.error).slice(-6).map((x) => ({ role: x.role, text: x.text.slice(0, 1200) }))
    setTurns((prev) => [...prev, { role: 'user', text: message }])
    setText('')
    setBusy(true)
    try {
      const r = (await estokyApi.ask(message, history)).data.data
      setTurns((prev) => [...prev, { role: 'estoky', text: r.answer, products: r.products ?? [], action: r.action ?? null, listLink: r.listLink ?? null }])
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

  // Mensaje de voz (Frank, 24-dic-2026): tocas el micrófono, hablas y al terminar se envía solo, como una nota de
  // voz. Lo que se oye se va escribiendo en la caja. Tocar de nuevo = terminar y enviar; la X = descartar.
  const spokenRef = useRef('')
  const discardRef = useRef(false)
  const sendRef = useRef(null)
  sendRef.current = send
  // Permiso del micrófono: `micModal` = 'ask' (aviso nuestro antes de que pregunte el navegador, solo la primera
  // vez), 'blocked' o 'service' (pasos para permitirlo). El navegador es quien concede; nosotros lo explicamos.
  const [micModal, setMicModal] = useState(null)
  const listen = () => {
    const Rec = speech()
    if (!Rec) return
    if (listening) { try { recRef.current?.stop() } catch { /* ya parado */ } return }
    let asked = true
    try { asked = localStorage.getItem(MIC_ASKED_KEY) === '1' } catch { /* sin almacenamiento */ }
    if (!asked) { setMicModal('ask'); return }
    startListening()
  }
  // Dos formas de usarlo (Frank, 24-dic-2026, en PC): un toque enciende y otro toque envía; o mantener pulsado
  // mientras hablas y soltar para enviar, como una nota de voz.
  const pressRef = useRef({ at: 0, started: false })
  const micDown = (e) => {
    if (e.button != null && e.button !== 0) return
    pressRef.current = { at: Date.now(), started: !listening }
    listen()
  }
  const micUp = () => {
    const press = pressRef.current
    pressRef.current = { at: 0, started: false }
    if (press.started && press.at && isHold(press.at, Date.now())) { try { recRef.current?.stop() } catch { /* ya parado */ } }
  }
  const startListening = () => {
    const Rec = speech()
    if (!Rec) return
    try { localStorage.setItem(MIC_ASKED_KEY, '1') } catch { /* sin almacenamiento */ }
    setMicModal(null)
    const rec = new Rec()
    recRef.current = rec
    spokenRef.current = ''
    discardRef.current = false
    rec.lang = dateLocale() || navigator.language || 'es-PE'
    rec.interimResults = true
    rec.continuous = false
    rec.onresult = (e) => {
      let said = ''
      for (let i = 0; i < e.results.length; i++) said += e.results[i][0].transcript
      spokenRef.current = said.slice(0, 500)
      setText(spokenRef.current)
    }
    let failed = false
    rec.onerror = (e) => {
      const kind = micErrorKind(e?.error)
      const modal = micModalFor(kind, isBrave())
      if (modal) { failed = true; discardRef.current = true; setMicModal(modal) }
      else if (kind === 'silence') { failed = true; toast.info(t('No te escuché. Toca el micrófono y habla.')) }
    }
    rec.onend = () => {
      setListening(false)
      const said = spokenRef.current.trim()
      spokenRef.current = ''
      if (said && !discardRef.current) sendRef.current?.(said)
      // Se apagó sin oír nada y sin decir por qué: que no parezca que «no hace nada».
      else if (!said && !failed && !discardRef.current) toast.info(t('No te escuché. Toca el micrófono y habla.'))
    }
    try { rec.start(); setListening(true) } catch { setListening(false) }
  }
  const discardVoice = () => {
    discardRef.current = true
    try { recRef.current?.abort() } catch { /* ya parado */ }
    setListening(false)
    setText('')
  }

  // «Venta preparada»: los renglones viajan a «Nueva venta», que los mete en el carrito. Ahí se revisa y se cobra.
  const openSale = (action) => {
    navigate('/sales/new', { state: { estokyCart: action.lines.map((l) => ({ productId: l.productId, quantity: l.quantity, price: l.price })), estokyNonce: Date.now() } })
    onClose()
  }

  // «Compra preparada»: se deja como borrador de la recepción (el mismo que guarda la pantalla) y se abre. Si ya había
  // un borrador a medias, se le añaden los renglones nuevos en vez de pisarlo.
  const openPurchase = async (action) => {
    if (opening) return
    setOpening(true)
    try {
      const got = await Promise.allSettled(action.lines.map((l) => productsApi.getById(l.productId).then((r) => ({ product: r.data.data, line: l }))))
      const lines = got.filter((r) => r.status === 'fulfilled' && r.value.product).map((r) => r.value)
      if (lines.length === 0) { toast.error(t('No se pudo preparar la recepción. Inténtalo de nuevo.')); return }
      let supplier = null
      if (action.supplierName) {
        try {
          const found = (await suppliersApi.getAll({ search: action.supplierName, page: 0, size: 2 })).data.data?.content ?? []
          if (found.length === 1) supplier = found[0]
        } catch { /* sin proveedor: se elige en la recepción */ }
      }
      // Sin proveedor dicho: si todos los productos son del mismo proveedor, es ése (se puede cambiar en la recepción).
      if (!supplier) {
        const ids = [...new Set(lines.map(({ product }) => product.supplierId).filter(Boolean))]
        if (ids.length === 1 && lines.every(({ product }) => product.supplierId === ids[0])) {
          try { supplier = (await suppliersApi.getById(ids[0])).data.data } catch { /* se elige en la recepción */ }
        }
      }
      const simple = user?.role === 'EMPLOYEE'
      const key = `eazystock_receipt${simple ? '_simple' : ''}_draft_${user?.businessId ?? 'global'}`
      let draft = null
      try { draft = JSON.parse(localStorage.getItem(key)) } catch { draft = null }
      const items = Array.isArray(draft?.items) ? [...draft.items] : []
      const have = new Set(items.map((i) => i.product?.id))
      for (const { product, line } of lines) {
        if (have.has(product.id)) continue
        const unitCost = line.price != null && Number(line.price) > 0 ? Number(line.price) : Number(product.purchasePrice ?? 0)
        items.push({ product, quantity: Number(line.quantity) > 0 ? Number(line.quantity) : 1, unitCost, reads: [] })
      }
      localStorage.setItem(key, JSON.stringify({
        paymentMode: 'CASH', totalAmount: null, totalTouched: false, referenceDocument: '', notes: '',
        ...(draft ?? {}), supplier: draft?.supplier ?? supplier, items,
      }))
      navigate('/stock?receive=1')
      onClose()
    } finally {
      setOpening(false)
    }
  }

  const examples = [t('¿Cuál es mi mejor producto?'), t('¿Cuánto vendí hoy?'), t('¿Cuánto tengo del F001?'), t('¿Qué productos no se mueven?'), t('¿En qué producto gano más?'), t('¿Cómo voy contra el mes pasado?'), t('¿Qué está por vencer?'), t('¿Quién me debe?'), t('Véndeme 2 unidades del F001')]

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
          <button type="button" onClick={() => setTutorial(true)} data-testid="estoky-tutorial"
            className="flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100">
            <HelpCircle size={14} /> {t('Tutorial')}
          </button>
          <button type="button" onClick={onClose} className="rounded-xl p-2 text-gray-500 hover:bg-gray-100" aria-label={t('Cerrar')}><X size={18} /></button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-4 py-4" aria-live="polite">
          {turns.length === 0 && (
            <div className="flex flex-col gap-3">
              <p className="text-sm text-gray-700">{t('Pregúntame por un producto con su código o su nombre y te digo cuánto tienes. También te digo qué se está acabando o está en cero, y te dejo preparada una venta o una compra para que solo la confirmes.')}</p>
              <p className="text-xs text-gray-400">{t('Yo preparo y tú confirmas: nada se registra sin tu visto bueno.')}</p>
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
                {x.action && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3" data-testid="estoky-action">
                    <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-800">
                      {x.action.kind === 'SALE' ? <ShoppingCart size={14} /> : <PackagePlus size={14} />}
                      {x.action.kind === 'SALE' ? t('Venta preparada') : t('Compra preparada')}
                      {x.action.supplierName ? <span className="truncate font-semibold normal-case tracking-normal"> · {x.action.supplierName}</span> : null}
                    </p>
                    <ul className="mt-2 flex flex-col gap-1">
                      {x.action.lines.map((l) => (
                        <li key={l.productId} className="flex items-baseline justify-between gap-3 text-sm text-gray-900">
                          <span className="min-w-0 truncate"><b>{qty(l.quantity)}</b> × {l.name} <span className="text-xs text-gray-500">{l.sku}</span></span>
                          {x.action.kind === 'SALE'
                            ? <span className="shrink-0 text-xs text-gray-600">{formatPrice(Number(l.price ?? l.salePrice ?? 0) * Number(l.quantity))}</span>
                            : (l.price != null ? <span className="shrink-0 text-xs text-gray-600">{formatPrice(Number(l.price))}</span> : null)}
                        </li>
                      ))}
                    </ul>
                    {x.action.unresolved > 0 && <p className="mt-2 text-xs text-amber-800">{t('Falta aclarar {n} producto(s): contéstale a Estoky o añádelos tú en la pantalla.', { n: x.action.unresolved })}</p>}
                    <button type="button" disabled={opening} data-testid="estoky-action-open"
                      onClick={() => (x.action.kind === 'SALE' ? openSale(x.action) : openPurchase(x.action))}
                      className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50">
                      {x.action.kind === 'SALE' ? t('Abrir la venta para cobrar') : t('Abrir la recepción para registrar')} <ArrowRight size={15} />
                    </button>
                    <p className="mt-1.5 text-center text-[11px] text-emerald-900/70">{t('Todavía no está registrada: se confirma en la pantalla que se abre.')}</p>
                  </div>
                )}
                {x.listLink && (
                  <button type="button" data-testid="estoky-link" onClick={() => { navigate(x.listLink === 'REPORTS' ? '/reports' : `/stock?tab=inventory&${x.listLink === 'OUT' ? 'out' : 'low'}=1`); onClose() }}
                    className="flex items-center gap-1.5 self-start rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-gray-50">
                    {x.listLink === 'REPORTS' ? t('Ver más en Reportes') : t('Ver la lista completa en Stock')} <ArrowRight size={13} />
                  </button>
                )}
              </div>
            ))}
            {busy && <div className="flex items-center gap-2 self-start rounded-2xl bg-gray-100 px-3.5 py-2 text-sm text-gray-500"><Loader2 size={14} className="animate-spin" /> {t('Estoky está mirando…')}</div>}
            <div ref={endRef} />
          </div>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); send() }} className="estoky-chat-form flex items-end gap-2 border-t border-gray-100 px-3 pt-3">
          {canListen && (
            <button type="button" onPointerDown={micDown} onPointerUp={micUp} onPointerCancel={micUp} onContextMenu={(e) => e.preventDefault()}
              onClick={(e) => { if (e.detail === 0) listen() }} style={{ touchAction: 'none' }} aria-pressed={listening} disabled={busy || left === 0} data-testid="estoky-mic"
              title={listening ? t('Terminar y enviar') : t('Mensaje de voz: toca, o mantén pulsado mientras hablas')} aria-label={listening ? t('Terminar y enviar') : t('Mensaje de voz')}
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border disabled:opacity-40 ${listening ? 'animate-pulse border-red-300 bg-red-500 text-white' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
              {listening ? <Send size={17} /> : <Mic size={18} />}
            </button>
          )}
          {listening && (
            <button type="button" onClick={discardVoice} title={t('Descartar')} aria-label={t('Descartar')} data-testid="estoky-mic-discard"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gray-200 text-gray-500 hover:bg-gray-50">
              <X size={17} />
            </button>
          )}
          <input ref={inputRef} value={text} onChange={(e) => setText(e.target.value)} maxLength={500} disabled={left === 0}
            placeholder={left === 0 ? t('Mañana tienes más preguntas') : listening ? t('Te escucho… al terminar se envía solo') : t('Escribe o toca el micrófono')} data-testid="estoky-input"
            className="h-11 min-w-0 flex-1 rounded-xl border border-gray-200 px-3 text-sm outline-none focus:border-blue-500" />
          <button type="submit" disabled={!text.trim() || busy || left === 0} data-testid="estoky-send" aria-label={t('Enviar')}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40">
            <Send size={17} />
          </button>
        </form>
      </div>
      {micModal && <MicModal t={t} kind={micModal} onClose={() => setMicModal(null)} onGo={startListening} />}
      {tutorial && <TutorialModal steps={ESTOKY_STEPS} heading="Cómo usar el chat con Estoky" onClose={() => setTutorial(false)} />}
    </div>,
    document.body,
  )
}

/**
 * Permiso del micrófono. 'ask': antes de la pregunta del navegador, para que no pille por sorpresa (y no se toque
 * «No permitir» sin querer). 'blocked' / 'service': el permiso está negado; pasos para el equipo de la persona.
 * En PC es un modal ancho en dos columnas; en el celular, una hoja a todo el ancho.
 */
function MicModal({ t, kind, onClose, onGo }) {
  const device = micDevice(navigator.userAgent, navigator.maxTouchPoints)
  const ask = kind === 'ask'
  const steps = ask || kind === 'unsupported' ? [] : micSteps(device, kind)
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-6" role="dialog" aria-modal="true" data-testid="mic-modal">
      <div className={`w-full rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl ${ask ? 'sm:max-w-xl' : 'sm:max-w-3xl'}`}>
        <div className="flex flex-col gap-5 p-5 sm:flex-row sm:gap-6 sm:p-6">
          <div className="flex shrink-0 items-center gap-3 sm:w-52 sm:flex-col sm:items-start">
            <Estoky size={64} mood={ask ? 'hola' : 'lee'} />
            <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${ask ? 'bg-blue-600' : 'bg-amber-500'} text-white`}><Mic size={20} /></span>
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-lg font-bold text-gray-900">
              {ask ? t('Estoky necesita tu micrófono') : kind === 'unsupported' ? t('Este navegador no puede oírte') : kind === 'service' && device === 'ios' ? t('El dictado de tu equipo está apagado') : t('El micrófono está bloqueado')}
            </h3>
            {ask ? (
              <>
                <p className="mt-2 text-sm text-gray-700">{t('Ahora tu navegador te va a preguntar si dejas usar el micrófono. Toca «Permitir» para poder hablarle a Estoky.')}</p>
                <p className="mt-2 text-xs text-gray-500">{t('Solo se usa mientras el micrófono del chat está encendido. No se guarda ninguna grabación.')}</p>
              </>
            ) : kind === 'unsupported' ? (
              <>
                <p className="mt-2 text-sm text-gray-700">{isBrave() ? t('Brave trae apagado el servicio que convierte tu voz en texto, así que aquí el micrófono no puede funcionar. No es un problema de permisos.') : t('Este navegador tiene el micrófono, pero no el servicio que convierte tu voz en texto. Pasa en algunos navegadores, como Brave, Opera o Firefox.')}</p>
                <p className="mt-2 text-sm font-semibold text-gray-900">{t('Abre Eazy Stock en Chrome, Edge o Safari y el micrófono funciona.')}</p>
                <p className="mt-3 text-xs text-gray-500">{t('Mientras tanto puedes escribirle a Estoky igual.')}</p>
              </>
            ) : (
              <>
                <p className="mt-2 text-sm text-gray-700">{t('Tu navegador no deja usar el micrófono en esta página. Solo tú puedes permitirlo; se hace así:')}</p>
                <ol className="mt-3 flex flex-col gap-2">
                  {steps.map((step, i) => (
                    <li key={step} className="flex gap-2.5 text-sm text-gray-800">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gray-900 text-xs font-bold text-white">{i + 1}</span>
                      <span>{t(step)}</span>
                    </li>
                  ))}
                </ol>
                <p className="mt-3 text-xs text-gray-500">{t('Mientras tanto puedes escribirle a Estoky igual.')}</p>
              </>
            )}
          </div>
        </div>
        <div className="estoky-chat-form flex flex-col-reverse gap-2 border-t border-gray-100 px-5 pt-4 sm:flex-row sm:justify-end sm:px-6">
          <button type="button" onClick={onClose} className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50">
            {ask ? t('Ahora no') : t('Cerrar')}
          </button>
          <button type="button" onClick={onGo} data-testid="mic-modal-go" className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700">
            {ask ? t('Continuar') : t('Probar de nuevo')}
          </button>
        </div>
      </div>
    </div>
  )
}
