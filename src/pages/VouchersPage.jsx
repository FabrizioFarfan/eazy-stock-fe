import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Camera, CheckCircle2, ChevronLeft, ChevronRight, Download, FileSpreadsheet, Loader2, Mail, MessageCircle, Pencil,
  Puzzle, Send, ShoppingBag, ShoppingCart, Trash2, X,
} from 'lucide-react'
import { toast } from 'sonner'
import { vouchersApi } from '../services/endpoints/vouchers'
import { useAuth } from '../context/AuthContext'
import Estoky from '../components/ui/Estoky'
import VoucherSteps from '../components/vouchers/VoucherSteps'
import ExcelBuilder from '../components/vouchers/ExcelBuilder'
import VoucherInput from '../components/vouchers/VoucherFields'
import { reviewFields } from '../utils/voucherFields'
import { getErrorMessage } from '../utils/handleApiError'
import { formatPrice } from '../utils/formatMoney'
import {
  WARNING_TEXT, PIECES, currentPeriod, docText, docTypeLabel, excelFileName, genericColumns, hasAccountant, isPeriod, mailLink,
  periodLabel, phoneDigits, rowWarnings, savedToRow, shiftPeriod, signedTotal, toItem, whatsappLink,
} from '../utils/vouchers'
import { useLang, useT } from '../i18n'

/**
 * «Para mi contador» (William; Frank, 23-dic-2026, notas 300 y 301). El mes de un vistazo: los comprobantes de compra
 * que el dueño pasó con fotos, sus ventas (las del sistema, más las que anotó a mano), «Tu Excel» y la descarga.
 * Tres pasos siempre a la vista: 1 Toma las fotos · 2 Revisa · 3 Descarga. Un botón principal por pantalla.
 */
const ALL_FIELD_COLUMNS = PIECES.map((p) => ({ key: p.key, on: true }))

function saveFile(blob, name) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

export default function VouchersPage() {
  const t = useT()
  const { lang } = useLang()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const period = isPeriod(params.get('mes')) ? params.get('mes') : currentPeriod()
  const justSaved = params.get('guardados')
  const justSkipped = params.get('repetidos')
  const rucDigits = !user?.countryCode || user.countryCode === 'PE' ? 11 : null

  const [settings, setSettings] = useState(null)
  const [month, setMonth] = useState(null)
  const [months, setMonths] = useState([])
  const [loading, setLoading] = useState(true)
  const [builder, setBuilder] = useState(null) // 'purchases' | 'sales'
  const [editing, setEditing] = useState(null) // { row, direction }
  const [busy, setBusy] = useState(null) // 'ALL' | 'PURCHASES' | 'SALES' | 'SEND'
  const [contact, setContact] = useState(false) // pedir el contacto del contador
  const [sent, setSent] = useState(null) // tras descargar para enviar: { name }

  const [version, setVersion] = useState(0)
  const load = useCallback(() => setVersion((v) => v + 1), [])
  useEffect(() => {
    let cancelled = false
    Promise.all([vouchersApi.month(period), vouchersApi.months()])
      .then(([m, all]) => { if (!cancelled) { setMonth(m.data.data); setMonths(all.data.data ?? []) } })
      .catch((e) => { if (!cancelled) toast.error(getErrorMessage(e)) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [period, version])
  useEffect(() => {
    vouchersApi.settings().then((r) => setSettings(r.data.data)).catch(() => {})
  }, [])

  const goMonth = (p) => { setLoading(true); setParams({ mes: p }) }
  const purchases = month?.purchases ?? []
  const manualSales = month?.manualSales ?? []
  const systemSales = month?.systemSales ?? 0
  const hasAnything = purchases.length > 0 || manualSales.length > 0 || systemSales > 0
  const sum = (list) => list.reduce((s, v) => s + signedTotal(v), 0)
  const monthName = periodLabel(period, lang)
  const purchaseColumns = settings?.purchaseColumns ?? genericColumns(false)
  const saleColumns = settings?.saleColumns ?? genericColumns(true)
  const step = justSaved != null || purchases.length > 0 ? 3 : 1

  const saveSettings = async (patch) => {
    try {
      const saved = (await vouchersApi.saveSettings({
        purchaseColumns, saleColumns,
        accountantName: settings?.accountantName ?? null, accountantPhone: settings?.accountantPhone ?? null,
        accountantEmail: settings?.accountantEmail ?? null, salesTaxPercent: settings?.salesTaxPercent ?? null,
        dismissedExtras: settings?.dismissedExtras ?? [], ...patch,
      })).data.data
      setSettings(saved)
      return saved
    } catch (e) {
      toast.error(getErrorMessage(e))
      throw e
    }
  }

  const fetchExcel = async (scope) => new Blob([(await vouchersApi.excel(period, scope)).data],
    { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })

  const download = async (scope) => {
    if (busy) return
    setBusy(scope)
    try {
      saveFile(await fetchExcel(scope), excelFileName(period, scope))
      toast.success(t('Tu Excel de {month} se descargó.', { month: monthName }))
    } catch (e) {
      toast.error(getErrorMessage(e))
    } finally {
      setBusy(null)
    }
  }

  const shareText = (who) => t('Hola{name}, te envío mis compras y ventas de {month}.', { name: who?.accountantName ? ` ${who.accountantName}` : '', month: monthName })

  /** «Enviar a mi contador»: en el teléfono se comparte el archivo; en la PC se descarga y se abre el chat o el correo. */
  const send = async (who = settings) => {
    if (busy) return
    if (!hasAccountant(who)) { setContact(true); return }
    setBusy('SEND')
    try {
      const name = excelFileName(period, 'ALL')
      const blob = await fetchExcel('ALL')
      const file = new File([blob], name, { type: blob.type })
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: name, text: shareText(who) })
          return
        } catch (e) {
          if (e?.name === 'AbortError') return
        }
      }
      saveFile(blob, name)
      setSent({ name })
    } catch (e) {
      toast.error(getErrorMessage(e))
    } finally {
      setBusy(null)
    }
  }

  const remove = async (v) => {
    if (!window.confirm(t('¿Quitar este comprobante de tu lista? No toca tu stock ni tus compras.'))) return
    try {
      await vouchersApi.remove(v.id)
      load()
    } catch (e) {
      toast.error(getErrorMessage(e))
    }
  }

  const primary = purchases.length === 0 && justSaved == null ? 'PHOTOS' : 'DOWNLOAD'
  const mainButton = 'flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/30 hover:bg-blue-700 disabled:opacity-40'
  const softButton = 'flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-bold text-gray-700 hover:bg-gray-50 disabled:opacity-40'

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex items-center gap-3">
          <Estoky size={52} mood={justSaved != null ? 'feliz' : 'hola'} animated={false} />
          <div className="min-w-0">
            <h2 className="text-xl font-bold leading-tight text-gray-900 sm:text-2xl">{t('Para mi contador')}</h2>
            <p className="text-sm text-gray-500">{t('Fotos de tus facturas → tu Excel del mes, con compras y ventas.')}</p>
          </div>
        </div>
        <div className="xl:w-[600px]"><VoucherSteps current={step} /></div>
      </div>

      {justSaved != null && (
        <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900" data-testid="voucher-saved-banner">
          <CheckCircle2 size={18} className="mt-0.5 flex-shrink-0 text-emerald-600" />
          <div className="min-w-0 flex-1">
            <p className="font-bold">
              {Number(justSaved) === 1 ? t('Se guardó 1 comprobante.') : t('Se guardaron {n} comprobantes.', { n: justSaved })}
              {justSkipped ? ` ${Number(justSkipped) === 1 ? t('1 ya lo tenías: no se repitió.') : t('{n} ya los tenías: no se repitieron.', { n: justSkipped })}` : ''}
            </p>
            <p className="text-xs">{t('Paso 3: descarga tu Excel o mándaselo a tu contador.')}</p>
          </div>
          <button onClick={() => setParams({ mes: period })} aria-label={t('Cerrar')} className="rounded-full p-1 text-emerald-700 hover:bg-emerald-100"><X size={15} /></button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        {/* ── El mes ── */}
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center rounded-xl border border-gray-200 bg-white">
              <button onClick={() => goMonth(shiftPeriod(period, -1))} aria-label={t('Mes anterior')} className="rounded-l-xl p-2.5 text-gray-500 hover:bg-gray-50"><ChevronLeft size={17} /></button>
              <span className="min-w-[10.5rem] px-2 text-center text-sm font-bold text-gray-900" data-testid="voucher-month">{monthName}</span>
              <button onClick={() => goMonth(shiftPeriod(period, 1))} disabled={period >= currentPeriod()} aria-label={t('Mes siguiente')}
                className="rounded-r-xl p-2.5 text-gray-500 hover:bg-gray-50 disabled:opacity-30"><ChevronRight size={17} /></button>
            </div>
            {months.filter((m) => m.period !== period).slice(0, 4).map((m) => (
              <button key={m.period} onClick={() => goMonth(m.period)}
                className="rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-bold text-gray-600 hover:border-blue-300 hover:bg-blue-50">
                {periodLabel(m.period, lang)} · {m.purchases + m.sales}
              </button>
            ))}
            {loading && <Loader2 size={16} className="animate-spin text-gray-400" />}
          </div>

          {/* Compras */}
          <section className="rounded-2xl border border-gray-100 bg-white shadow-sm" data-testid="voucher-purchases">
            <div className="flex flex-wrap items-center gap-3 border-b border-gray-100 px-4 py-3.5 sm:px-5">
              <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><ShoppingBag size={17} /></span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-gray-900">{t('Compras')}</p>
                <p className="text-xs text-gray-500">
                  {purchases.length === 0 ? t('Aún no has pasado comprobantes de este mes.')
                    : `${purchases.length === 1 ? t('1 comprobante') : t('{n} comprobantes', { n: purchases.length })} · ${formatPrice(sum(purchases))}`}
                </p>
              </div>
              <button onClick={() => navigate(`/comprobantes/fotos?mes=${period}`)} data-testid="voucher-take-photos"
                className={primary === 'PHOTOS' ? mainButton : softButton}>
                <Camera size={16} />{purchases.length === 0 ? t('Tomar fotos') : t('Más fotos')}
              </button>
            </div>
            {purchases.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-gray-400">
                {t('Sácale una foto a tus facturas y boletas, o a la hoja donde las anotas. Estoky las pasa en limpio y tú las revisas.')}
              </p>
            ) : (
              <SavedList t={t} list={purchases} rucDigits={rucDigits}
                onEdit={(v) => setEditing({ row: savedToRow(v), direction: 'PURCHASE' })} onRemove={remove} />
            )}
          </section>

          {/* Ventas */}
          <section className="rounded-2xl border border-gray-100 bg-white shadow-sm" data-testid="voucher-sales">
            <div className="flex flex-wrap items-center gap-3 border-b border-gray-100 px-4 py-3.5 sm:px-5">
              <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><ShoppingCart size={17} /></span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-gray-900">{t('Ventas')}</p>
                <p className="text-xs text-gray-500">
                  {systemSales === 0 ? t('No hay ventas registradas en Eazy Stock este mes.')
                    : `${systemSales === 1 ? t('1 venta registrada en Eazy Stock') : t('{n} ventas registradas en Eazy Stock', { n: systemSales })} · ${formatPrice(Number(month?.systemSalesTotal) || 0)}`}
                </p>
              </div>
              <button onClick={() => download('SALES')} disabled={!!busy || (systemSales === 0 && manualSales.length === 0)} className={softButton} data-testid="voucher-download-sales">
                {busy === 'SALES' ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}{t('Descargar ventas del mes')}
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-5">
              <p className="min-w-0 flex-1 text-xs text-gray-500">
                {manualSales.length === 0
                  ? t('Tus ventas ya están en Eazy Stock: salen tal como las registraste. ¿Vendiste algo que anotaste a mano y no está en el sistema? Pásalo con fotos.')
                  : (manualSales.length === 1 ? t('Además, 1 venta anotada a mano que pasaste con fotos.') : t('Además, {n} ventas anotadas a mano que pasaste con fotos.', { n: manualSales.length }))}
              </p>
              <button onClick={() => navigate(`/comprobantes/fotos?mes=${period}&lado=ventas`)} className="text-xs font-bold text-blue-700 hover:underline">
                {t('Fotos de ventas a mano')} →
              </button>
            </div>
            {manualSales.length > 0 && (
              <SavedList t={t} list={manualSales} rucDigits={rucDigits} sales
                onEdit={(v) => setEditing({ row: savedToRow(v), direction: 'SALE' })} onRemove={remove} />
            )}
          </section>
        </div>

        {/* ── Tu Excel y la descarga ── */}
        <aside className="flex flex-col gap-4">
          <section className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5" data-testid="voucher-excel-card">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><FileSpreadsheet size={17} /></span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-gray-900">{t('Tu Excel de {month}', { month: monthName })}</p>
                <p className="text-xs text-gray-500">{t('Un archivo con dos hojas: Compras y Ventas.')}</p>
              </div>
            </div>
            <button onClick={() => download('ALL')} disabled={!!busy || !hasAnything} data-testid="voucher-download-all"
              className={`mt-4 w-full ${primary === 'DOWNLOAD' ? mainButton : softButton}`}>
              {busy === 'ALL' ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}{t('Descargar todo el mes')}
            </button>
            <button onClick={() => download('PURCHASES')} disabled={!!busy || purchases.length === 0} className={`mt-2 w-full ${softButton}`}>
              {busy === 'PURCHASES' ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}{t('Solo las compras')}
            </button>
            <button onClick={() => send()} disabled={!!busy || !hasAnything} className={`mt-2 w-full ${softButton}`} data-testid="voucher-send">
              {busy === 'SEND' ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}{t('Enviar a mi contador')}
            </button>
            {hasAccountant(settings) && (
              <p className="mt-2 text-center text-xs text-gray-500">
                {settings.accountantName || settings.accountantPhone || settings.accountantEmail}{' · '}
                <button onClick={() => setContact(true)} className="font-bold text-blue-700 hover:underline">{t('Cambiar')}</button>
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><Puzzle size={17} /></span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-gray-900">{t('Tu Excel')}</p>
                <p className="text-xs text-gray-500">{t('Las columnas que pide tu contador, en su orden.')}</p>
              </div>
            </div>
            {[['purchases', 'Compras', purchaseColumns], ['sales', 'Ventas', saleColumns]].map(([key, label, cols]) => (
              <div key={key} className="mt-3">
                <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-gray-400">{t(label)}</p>
                <div className="flex flex-wrap gap-1">
                  {cols.filter((c) => c.on).map((c) => (
                    <span key={c.key} className="rounded-md bg-gray-100 px-2 py-1 text-[11px] font-semibold text-gray-700">{c.title}</span>
                  ))}
                </div>
              </div>
            ))}
            <button onClick={() => setBuilder('purchases')} className={`mt-4 w-full ${softButton}`} data-testid="voucher-open-builder">
              <Puzzle size={15} />{t('Armar mi Excel')}
            </button>
          </section>

          <p className="px-1 text-xs text-gray-400">
            {t('Es una ayuda para pasar tus comprobantes en limpio. No mueve tu stock, no crea recepciones y no es facturación electrónica. Las fotos se borran después de leerlas.')}
          </p>
        </aside>
      </div>

      {builder && (
        <ExcelBuilder settings={settings} initialSide={builder} onClose={() => setBuilder(null)}
          onSave={async (patch) => { await saveSettings(patch); toast.success(t('Tu Excel quedó guardado.')) }} />
      )}

      {editing && (
        <EditDialog t={t} editing={editing} rucDigits={rucDigits} period={period}
          onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load() }} />
      )}

      {contact && (
        <ContactDialog t={t} settings={settings} onClose={() => setContact(false)}
          onSave={async (patch) => { const saved = await saveSettings(patch); setContact(false); if (hasAnything) send(saved) }} />
      )}

      {sent && (
        <div className="fixed inset-0 z-[70] flex h-[100dvh] items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-6" data-testid="voucher-sent-dialog">
          <div className="w-full max-w-xl rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl">
            <div className="flex items-start gap-3">
              <Estoky size={56} mood="feliz" animated={false} />
              <div className="min-w-0 flex-1">
                <p className="text-lg font-bold text-gray-900">{t('Tu Excel ya está en tus descargas')}</p>
                <p className="mt-0.5 text-sm text-gray-500">{t('Se llama «{name}». Abre el chat o el correo de tu contador y adjúntalo ahí.', { name: sent.name })}</p>
              </div>
              <button onClick={() => setSent(null)} aria-label={t('Cerrar')} className="rounded-full p-2 text-gray-400 hover:bg-gray-100"><X size={18} /></button>
            </div>
            <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {phoneDigits(settings?.accountantPhone).length >= 8 && (
                <a href={whatsappLink(settings.accountantPhone, shareText(settings))} target="_blank" rel="noreferrer" className={mainButton} onClick={() => setSent(null)}>
                  <MessageCircle size={16} />{t('Abrir WhatsApp')}
                </a>
              )}
              {settings?.accountantEmail && (
                <a href={mailLink(settings.accountantEmail, t('Compras y ventas de {month}', { month: monthName }), shareText(settings))} className={softButton} onClick={() => setSent(null)}>
                  <Mail size={16} />{t('Abrir el correo')}
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/** Los comprobantes guardados de un mes: tabla en PC, tarjetas en el móvil. */
function SavedList({ t, list, rucDigits, sales = false, onEdit, onRemove }) {
  const rows = useMemo(() => list.map((v) => ({ v, row: savedToRow(v) })), [list])
  const all = rows.map((r) => r.row)
  const amount = (n, v) => (n == null ? '' : `${v?.docType === 'NOTA_CREDITO' ? '− ' : ''}${formatPrice(Number(n))}`)
  const date = (iso) => (iso ? iso.split('-').reverse().join('/') : '')
  const notes = (row) => rowWarnings(row, all, { rucDigits }).filter((w) => w !== 'EMPTY')
  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 text-left text-[11px] font-bold uppercase tracking-wide text-gray-400">
              <th className="px-5 py-2.5">{t('Fecha')}</th>
              <th className="px-2 py-2.5">{t('Comprobante')}</th>
              <th className="px-2 py-2.5">{sales ? t('Cliente') : t('Proveedor')}</th>
              <th className="px-2 py-2.5 text-right">{t('Base')}</th>
              <th className="px-2 py-2.5 text-right">{t('IGV')}</th>
              <th className="px-2 py-2.5 text-right">{t('Total')}</th>
              <th className="px-3 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {rows.map(({ v, row }) => (
              <tr key={v.id} className="border-b border-gray-50 last:border-b-0 hover:bg-gray-50">
                <td className="whitespace-nowrap px-5 py-2.5 text-gray-600">{date(v.issueDate) || <Empty t={t} />}</td>
                <td className="px-2 py-2.5">
                  <p className="font-semibold text-gray-900">{docText(v) || <Empty t={t} />}</p>
                  <p className="text-xs text-gray-400">{t(docTypeLabel(v.docType) || 'Sin tipo')}</p>
                </td>
                <td className="px-2 py-2.5">
                  <p className="text-gray-800">{v.partyName || <Empty t={t} />}</p>
                  <p className="text-xs text-gray-400">{v.taxId}</p>
                  {notes(row).map((w) => <span key={w} className="mr-1 mt-0.5 inline-block rounded-md bg-red-50 px-1.5 py-0.5 text-[11px] font-semibold text-red-700">{t(WARNING_TEXT[w])}</span>)}
                </td>
                <td className="whitespace-nowrap px-2 py-2.5 text-right tabular-nums text-gray-600">{amount(v.taxable, v)}</td>
                <td className="whitespace-nowrap px-2 py-2.5 text-right tabular-nums text-gray-600">{amount(v.tax, v)}</td>
                <td className="whitespace-nowrap px-2 py-2.5 text-right font-bold tabular-nums text-gray-900">{v.total == null ? <Empty t={t} /> : amount(v.total, v)}</td>
                <td className="whitespace-nowrap px-3 py-2.5 text-right">
                  <button onClick={() => onEdit(v)} aria-label={t('Corregir')} title={t('Corregir')} className="rounded-lg p-1.5 text-gray-400 hover:bg-blue-50 hover:text-blue-700"><Pencil size={15} /></button>
                  <button onClick={() => onRemove(v)} aria-label={t('Quitar')} title={t('Quitar')} className="rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600"><Trash2 size={15} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="divide-y divide-gray-100 md:hidden">
        {rows.map(({ v, row }) => (
          <li key={v.id} className="flex items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-gray-900">{v.partyName || docText(v) || t('Sin nombre')}</p>
              <p className="truncate text-xs text-gray-500">{[date(v.issueDate), t(docTypeLabel(v.docType) || 'Sin tipo'), docText(v)].filter(Boolean).join(' · ')}</p>
              {notes(row).map((w) => <span key={w} className="mr-1 mt-0.5 inline-block rounded-md bg-red-50 px-1.5 py-0.5 text-[11px] font-semibold text-red-700">{t(WARNING_TEXT[w])}</span>)}
            </div>
            <p className="whitespace-nowrap text-sm font-bold tabular-nums text-gray-900">{v.total == null ? '' : amount(v.total, v)}</p>
            <button onClick={() => onEdit(v)} aria-label={t('Corregir')} className="rounded-lg p-1.5 text-gray-400"><Pencil size={16} /></button>
            <button onClick={() => onRemove(v)} aria-label={t('Quitar')} className="rounded-lg p-1.5 text-gray-400"><Trash2 size={16} /></button>
          </li>
        ))}
      </ul>
    </>
  )
}

const Empty = ({ t }) => <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-semibold text-amber-700">{t('vacío')}</span>

/** Corregir un comprobante guardado: todos sus campos, en columnas en la PC. */
function EditDialog({ t, editing, rucDigits, period, onClose, onSaved }) {
  const sales = editing.direction === 'SALE'
  const [row, setRow] = useState({ ...editing.row, confidence: 'HIGH' })
  const [saving, setSaving] = useState(false)
  const fields = useMemo(() => {
    const extras = Object.keys(editing.row.extras ?? {}).map((k) => ({ key: `EXTRA:${k}`, title: k, on: true }))
    return reviewFields([...ALL_FIELD_COLUMNS, ...extras], sales)
  }, [editing, sales])
  const warnings = rowWarnings(row, [row], { rucDigits })
  const save = async () => {
    setSaving(true)
    try {
      await vouchersApi.update(row.id, toItem(row))
      toast.success(t('Comprobante corregido.'))
      onSaved()
    } catch (e) {
      toast.error(getErrorMessage(e))
      setSaving(false)
    }
  }
  return (
    <div className="fixed inset-0 z-[70] flex h-[100dvh] items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-6" data-testid="voucher-edit-dialog">
      <div className="flex max-h-[94dvh] w-full max-w-4xl flex-col rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        <div className="flex items-center gap-3 border-b border-gray-100 px-5 py-4">
          <h3 className="min-w-0 flex-1 text-lg font-bold text-gray-900">{t('Corregir comprobante')}</h3>
          <button onClick={onClose} aria-label={t('Cerrar')} className="rounded-full p-2 text-gray-400 hover:bg-gray-100"><X size={18} /></button>
        </div>
        <div className="overflow-y-auto px-5 py-4">
          <div className="grid grid-cols-2 gap-x-3 gap-y-3 md:grid-cols-4">
            {fields.map((f) => (
              <label key={f.field} className={f.wide ? 'col-span-2' : ''}>
                <span className="mb-1 block text-xs font-semibold text-gray-500">{f.raw ? f.label : t(f.label)}</span>
                <VoucherInput row={row} f={f} onChange={setRow} />
              </label>
            ))}
          </div>
          {warnings.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {warnings.map((w) => <span key={w} className="rounded-md bg-red-50 px-2 py-1 text-xs font-semibold text-red-700">{t(WARNING_TEXT[w])}</span>)}
            </div>
          )}
          <p className="mt-3 text-xs text-gray-400">{t('Si cambias la fecha, el comprobante pasa al mes de esa fecha.')}</p>
        </div>
        <div className="flex items-center justify-end gap-3 border-t border-gray-100 px-5 py-3.5">
          <button onClick={onClose} className="text-sm font-semibold text-gray-500 hover:text-gray-800">{t('Cancelar')}</button>
          <button onClick={save} disabled={saving} data-period={period}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-600/30 hover:bg-blue-700 disabled:opacity-40">
            {saving && <Loader2 size={15} className="animate-spin" />}{t('Guardar')}
          </button>
        </div>
      </div>
    </div>
  )
}

/** El contacto del contador: se pide la primera vez y queda guardado. */
function ContactDialog({ t, settings, onSave, onClose }) {
  const [name, setName] = useState(settings?.accountantName ?? '')
  const [phone, setPhone] = useState(settings?.accountantPhone ?? '')
  const [email, setEmail] = useState(settings?.accountantEmail ?? '')
  const [saving, setSaving] = useState(false)
  const ok = hasAccountant({ accountantPhone: phone, accountantEmail: email })
  const input = 'w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20'
  const save = async (e) => {
    e.preventDefault()
    if (!ok || saving) return
    setSaving(true)
    try {
      await onSave({ accountantName: name.trim() || null, accountantPhone: phone.trim() || null, accountantEmail: email.trim() || null })
    } catch {
      setSaving(false)
    }
  }
  return (
    <div className="fixed inset-0 z-[70] flex h-[100dvh] items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-6" data-testid="voucher-contact-dialog">
      <form onSubmit={save} className="w-full max-w-2xl rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="text-lg font-bold text-gray-900">{t('¿A quién se lo mandamos?')}</h3>
            <p className="mt-0.5 text-sm text-gray-500">{t('Guarda el contacto de tu contador una sola vez. Basta con su WhatsApp o su correo.')}</p>
          </div>
          <button type="button" onClick={onClose} aria-label={t('Cerrar')} className="rounded-full p-2 text-gray-400 hover:bg-gray-100"><X size={18} /></button>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label>
            <span className="mb-1 block text-xs font-semibold text-gray-500">{t('Nombre')}</span>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className={input} data-testid="accountant-name" />
          </label>
          <label>
            <span className="mb-1 block text-xs font-semibold text-gray-500">{t('WhatsApp (con código de país)')}</span>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={30} inputMode="tel" placeholder="+51 999 999 999" className={input} data-testid="accountant-phone" />
          </label>
          <label>
            <span className="mb-1 block text-xs font-semibold text-gray-500">{t('Correo')}</span>
            <input value={email} onChange={(e) => setEmail(e.target.value)} maxLength={120} type="email" className={input} data-testid="accountant-email" />
          </label>
        </div>
        <div className="mt-5 flex items-center justify-end gap-3">
          <button type="button" onClick={onClose} className="text-sm font-semibold text-gray-500 hover:text-gray-800">{t('Cancelar')}</button>
          <button type="submit" disabled={!ok || saving} data-testid="accountant-save"
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-600/30 hover:bg-blue-700 disabled:opacity-40">
            {saving && <Loader2 size={15} className="animate-spin" />}{t('Guardar y enviar')}
          </button>
        </div>
      </form>
    </div>
  )
}
