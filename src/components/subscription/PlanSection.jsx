import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { CreditCard, Clock, CalendarCheck, Lock, MessageCircle, Mail, Sparkles, Loader2, Tag, Store, CheckCircle2, ExternalLink, Receipt, Info, RefreshCw, AlertTriangle } from 'lucide-react'
import { toast } from 'sonner'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { billingApi } from '../../services/endpoints/billing'
import { getErrorMessage, getErrorCode } from '../../utils/handleApiError'
import { subscriptionApi } from '../../services/endpoints/subscription'
import { isDowngrade } from '../../utils/planKeep'
import { billingMode, planAction, billingPayload, trialRunning } from '../../utils/billingFlow'
import KeepSelectionModal from './KeepSelectionModal'
import { useAuth } from '../../context/AuthContext'
import { useSubscription, useBillingOptions, SUBSCRIPTION_KEY, BILLING_OPTIONS_KEY } from '../../hooks/useSubscription'
import PeriodCards from './PeriodCards'
import PaySummaryModal from './PaySummaryModal'
import { periodInfo, money2, optionOf, planOptions, listOptions, payButton, statusLine } from '../../utils/billingPeriods'
import { useMyBusiness, useMyBusinesses, MY_BUSINESSES_KEY, BUSINESSES_OVERVIEW_KEY, MY_BUSINESS_KEY } from '../../hooks/useMyBusinesses'
import { useT } from '../../i18n'
import { PlanCards, NewFeaturesNote } from '../../pages/landing/Pricing'
import { PLANS, periodOf, fmtMoney, currencyForCountry } from '../../pages/landing/plans'
import { Chip } from '../boss/BossKit'
import { readSetupPending, clearSetupPending } from '../../utils/setupPendingNotice'
import { taxIdTrialUsedMessage } from '../../utils/taxIdText'
import TaxIdModal from './TaxIdModal'
import { planKey, whatsappActivateLink, formatDay, longDay, STATUS_TONE, STATUS_LABEL, SUPPORT_EMAIL, SUPPORT_PHONE_DISPLAY } from './subscriptionUtils'

/**
 * Ajustes › Tu plan (M1 «Planes en serio», 15-oct-2026), solo OWNER: estado de la
 * suscripción, precio de lista (sin descuento de lanzamiento desde el 27-oct-2026), las tres tarjetas
 * de /planes con el actual marcado y cómo activar o pagar (manual por WhatsApp o
 * correo hasta que llegue la pasarela). Se llega con /settings#plan desde el banner.
 * Desde el 20-oct-2026 (task 1015): selector Mensual · Trimestral −10 % · Anual −20 %
 * y moneda del negocio (soles en Perú, dólares en el resto); el plan AI llega pronto.
 * Web 1.24.0 (API 1.17.0, STRIPE-SPEC.md): en prueba «Guardar tarjeta» (no cobra hasta que acaba,
 * con «Código promocional»); con tarjeta guardada o pagando, cambiar de plan/período es
 * POST /billing/change-plan (pagando: se cobra o abona la diferencia hoy); cupón de Stripe visible.
 * Web 1.53.0 (API 1.39.0, nota 274, William): PAGAR POR PERÍODO, QUE SE ENTIENDA SOLO. Línea de estado arriba;
 * las cuatro formas de pagar en tarjetas grandes (mes a mes, cada 3, cada 6, una vez al año) con lo que se paga
 * HOY, lo que sale por mes, el ahorro en dinero y el próximo cobro; todos los importes vienen de
 * GET /billing/options (precio especial o cupón ya aplicados: lo que se ve es lo que cobra Stripe); resumen de
 * una pantalla antes de ir a Stripe; al volver, «Listo, pago recibido» con el recibo; «Cambiar cómo pagas».
 */
export default function PlanSection() {
  const t = useT()
  const { user } = useAuth()
  const { data: sub, isLoading, isError } = useSubscription()
  const { data: biz } = useMyBusiness()
  // Moneda del negocio activo; el BE manda en `sub.currency`.
  const currency = sub?.currency ?? currencyForCountry(biz?.countryCode)
  // Forma de pagar: la que toque el dueño o, si ya paga / guardó la tarjeta, la de su suscripción.
  const [intervalPicked, setIntervalPicked] = useState(null)
  const interval = intervalPicked ?? (sub?.interval ? periodInfo(sub.interval).interval : 'MONTHLY')
  const per = periodOf(interval)
  // Lo que ESTA cuenta paga en cada plan y período (precio especial o cupón ya aplicados).
  const { data: options } = useBillingOptions()
  const ref = useRef(null)
  const { hash, search } = useLocation()
  const navigate = useNavigate()
  const qc = useQueryClient()
  // Vuelta de Stripe Checkout: /settings?checkout=success#plan | ?checkout=cancel.
  // Se lee una vez al montar; el efecto solo refresca la suscripción y limpia la URL.
  const [checkoutMsg] = useState(() => new URLSearchParams(search).get('checkout'))
  const [checkoutSession] = useState(() => new URLSearchParams(search).get('session_id'))
  // Qué pasó con ese pago, leído de Stripe; mientras el cobro no esté confirmado se vuelve a preguntar.
  const { data: payResult } = useQuery({
    queryKey: ['checkout-result', checkoutSession],
    queryFn: () => billingApi.checkoutResult(checkoutSession).then((r) => r.data?.data ?? r.data),
    enabled: checkoutMsg === 'success',
    refetchInterval: (q) => (q.state.data?.status === 'PENDING' && q.state.dataUpdateCount < 8 ? 3000 : false),
    retry: false,
  })
  const [paying, setPaying] = useState(null)
  const [promoCode, setPromoCode] = useState('')
  const [promoError, setPromoError] = useState('')
  useEffect(() => {
    if (!checkoutMsg) return
    navigate({ pathname: '/settings', search: '', hash: '#plan' }, { replace: true })
    if (checkoutMsg !== 'success') return
    // El webhook de Stripe puede llegar unos segundos después: se vuelve a pedir un par de veces.
    const refresh = () => { qc.invalidateQueries({ queryKey: [SUBSCRIPTION_KEY] }); qc.invalidateQueries({ queryKey: [BILLING_OPTIONS_KEY] }) }
    refresh()
    const timers = [3000, 8000].map((ms) => setTimeout(refresh, ms))
    return () => timers.forEach(clearTimeout)
  }, [checkoutMsg, qc, navigate])

  useEffect(() => {
    if (hash === '#plan' && ref.current) {
      const timer = setTimeout(() => ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 150)
      return () => clearTimeout(timer)
    }
  }, [hash, sub])

  // Registro con un documento que ya usó su prueba (API 1.15.0, setupPending): aviso
  // arriba hasta que el plan deje de estar en solo lectura.
  const setupPending = readSetupPending(user?.businessId)
  useEffect(() => {
    if (sub && !sub.readOnly && readSetupPending(user?.businessId)) clearSetupPending()
  }, [sub, user?.businessId])

  const current = planKey(sub?.plan)
  const currentPlan = PLANS.find((p) => p.key === current)
  // API 1.16.0: el plan de la cuenta (elegido al registrarse) viene preseleccionado; /planes puede
  // traer otro con ?plan=. Se puede cambiar; AI («llega pronto») no se elige.
  const [picked, setPicked] = useState(() => new URLSearchParams(search).get('plan'))
  const sellable = (k) => PLANS.some((p) => p.key === k && !p.comingSoon)
  // Precio especial (William): la cuenta solo puede elegir el plan en el que vale su precio.
  const onlyPlan = sellable(planKey(sub?.specialPlan)) ? planKey(sub?.specialPlan) : null
  const selected = onlyPlan ?? (sellable(picked) ? picked : sellable(current) ? current : 'pro')
  const selectedPlan = PLANS.find((p) => p.key === selected)
  const waLink = whatsappActivateLink({ businessName: user?.businessName, plan: selectedPlan?.name ?? currentPlan?.name ?? sub?.plan, t })
  const { data: myBusinesses } = useMyBusinesses()
  const lockedCount = (Array.isArray(myBusinesses) ? myBusinesses : []).filter((b) => b.planLocked).length
  // Modal «Elige qué queda activo»: { mode: 'checkout', plan, interval } antes de pagar un plan
  // más pequeño, o { mode: 'activeSet' } para corregirlo con el plan actual.
  const [keepFor, setKeepFor] = useState(null)
  const [keepError, setKeepError] = useState('')
  const stripe = !!sub?.stripeEnabled
  // Modo de pago (utils/billingFlow.js): 'subscription' | 'cardOnFile' | 'setup' | 'pay'
  const mode = billingMode(sub)
  const action = sub ? planAction(sub, selected, per.interval) : 'checkout'
  // Vuelta de Checkout en modo setup: la prueba sigue (o ya llegó cardOnFile) y no hay suscripción.
  const savedCardReturn = !sub?.stripeSubscriptionId && (sub?.cardOnFile || trialRunning(sub))

  const openKeepModal = async (target, mode, extra = {}) => {
    const r = await subscriptionApi.downgradePreview(target)
    const preview = r.data?.data ?? r.data
    setKeepError('')
    setKeepFor({ mode, plan: target, preview, ...extra })
    return preview
  }

  const refreshAfterPlanChange = () => {
    for (const key of [MY_BUSINESSES_KEY, BUSINESSES_OVERVIEW_KEY, MY_BUSINESS_KEY, SUBSCRIPTION_KEY, BILLING_OPTIONS_KEY, 'employees']) {
      qc.invalidateQueries({ queryKey: [key] })
    }
  }

  // 7-nov-2026: el documento fiscal se pide aquí, al ir a pagar; al guardarlo sigue el pago elegido.
  const [taxIdFor, setTaxIdFor] = useState(null)

  // act = 'checkout' (se va a Stripe) | 'changePlan' (se queda aquí). Devuelve true si se queda.
  const runPlan = async (act, plan, interval, keep) => {
    if (act === 'changePlan') {
      await billingApi.changePlan(billingPayload({ plan, interval, keep }))
      refreshAfterPlanChange()
      toast.success(t('Listo: ahora tienes {plan} y pagas {period}.', {
        plan: PLANS.find((p) => p.key === planKey(plan))?.name ?? plan,
        period: t(periodInfo(interval).every),
      }))
      return true
    }
    const r = await billingApi.checkout(billingPayload({ plan, interval, keep, promotionCode: mode === 'setup' ? promoCode : null }))
    const url = r.data?.data?.url ?? r.data?.url
    if (!url) throw new Error('no url')
    window.location.assign(url)
    return false
  }

  // Bajar de plan (API 1.16.0): antes de abrir Checkout o de cambiar el plan, si el plan nuevo no
  // da para todo, el dueño elige qué queda activo (el resto a solo lectura, nada se borra).
  const applyPlan = async (plan, interval) => {
    const act = planAction(sub, plan, interval)
    if (act === 'none') return
    setPaying(`${plan}-${interval}`)
    setPromoError('')
    try {
      if (isDowngrade(sub?.plan, plan)) {
        const r = await subscriptionApi.downgradePreview(plan)
        const preview = r.data?.data ?? r.data
        if (preview?.needsSelection) {
          setKeepError('')
          setKeepFor({ mode: act, plan, interval, preview })
          setPaying(null)
          return
        }
      }
      if (await runPlan(act, plan, interval)) setPaying(null)
    } catch (err) {
      const code = getErrorCode(err)
      if (code === 'TAX_ID_REQUIRED_TO_PAY') {
        setTaxIdFor({ plan, interval })
      } else if (code === 'KEEP_SELECTION_REQUIRED') {
        try { await openKeepModal(plan, act, { interval }) } catch (e2) { toast.error(getErrorMessage(e2)) }
      } else if (code === 'PROMO_CODE_INVALID') {
        setPromoError(getErrorMessage(err))
      } else if (code !== 'EMAIL_NOT_VERIFIED') { // ese lo resuelve la pantalla del código, a la que ya lleva api.js
        toast.error(getErrorMessage(err))
      }
      setPaying(null)
    }
  }

  const confirmKeep = async (keep) => {
    setPaying('keep')
    setKeepError('')
    try {
      if (keepFor.mode === 'checkout' || keepFor.mode === 'changePlan') {
        const stays = await runPlan(keepFor.mode, keepFor.plan, keepFor.interval, keep)
        if (!stays) return // se va a Stripe
        setKeepFor(null)
        setPaying(null)
        return
      }
      await subscriptionApi.setActiveSet(keep)
      refreshAfterPlanChange()
      toast.success(t('Listo: ya está activo lo que elegiste.'))
      setKeepFor(null)
      setPaying(null)
    } catch (err) {
      if (getErrorCode(err) === 'TAX_ID_REQUIRED_TO_PAY') {
        setTaxIdFor({ plan: keepFor.plan, interval: keepFor.interval })
        setKeepFor(null)
      } else if (getErrorCode(err) === 'PROMO_CODE_INVALID') {
        setKeepFor(null)
        setPromoError(getErrorMessage(err))
      } else {
        setKeepError(getErrorMessage(err))
      }
      setPaying(null)
    }
  }

  // ── Las cuatro formas de pagar del plan elegido, y el resumen antes de ir a Stripe ──
  const planOpts = planOptions(options, selected)
  // Sin respuesta del API todavía (o Stripe apagado): los precios de lista, solo para enseñar.
  const cards = planOpts?.options ?? listOptions(selectedPlan?.prices?.[currency] ?? selectedPlan?.prices?.USD)
  const chosen = cards.find((o) => o.interval === interval) ?? cards[0]
  const payKind = action === 'changePlan' ? 'change' : mode === 'setup' ? 'setup' : 'pay'
  // Precio especial: vale en UN plan. Si elige otro, se le dice antes de cambiar.
  const specialPlan = planKey(options?.specialPlan ?? sub?.specialPlan)
  const losesSpecial = !!specialPlan && selected !== specialPlan
  const specialPlanName = PLANS.find((p) => p.key === specialPlan)?.name
  // Precio al mes de cada plan para ESTA cuenta (las tarjetas de planes enseñan lo que de verdad paga).
  const quotes = Object.fromEntries(PLANS.map((p) => {
    const m = optionOf(options, p.key, 'MONTHLY')
    return [p.key, m ? { monthly: Number(m.total), list: Number(m.listTotal), special: !!m.special } : null]
  }))
  const [summary, setSummary] = useState(null)   // { plan, interval }
  const preview = useQuery({
    queryKey: ['change-preview', summary?.plan, summary?.interval],
    queryFn: () => billingApi.changePreview(summary.plan, summary.interval).then((r) => r.data?.data ?? r.data),
    enabled: !!summary && payKind === 'change',
    retry: false,
    staleTime: 0,
  })
  const confirmSummary = async () => {
    const next = summary
    await applyPlan(next.plan, next.interval)
    setSummary(null)
  }
  const status = statusLine(sub, currentPlan?.name, longDay)
  const payRef = useRef(null)
  const goToPay = () => payRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  const chooseActiveSet = async () => {
    setPaying('activeSet')
    try { await openKeepModal(sub.plan, 'activeSet') } catch (err) { toast.error(getErrorMessage(err)) }
    setPaying(null)
  }
  const openPortal = async () => {
    setPaying('portal')
    try {
      const r = await billingApi.portal()
      const url = r.data?.data?.url ?? r.data?.url
      if (!url) throw new Error('no url')
      window.location.assign(url)
    } catch (err) {
      toast.error(getErrorMessage(err))
      setPaying(null)
    }
  }

  return (
    <div ref={ref} id="plan" className="scroll-mt-4 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
      <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-5 py-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600"><CreditCard size={17} /></span>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-gray-900">{t('Tu plan')}</h3>
            <p className="truncate text-xs text-gray-400">{t('Prueba, plan, precio y cómo activarlo')}</p>
          </div>
        </div>
        {sub && <Chip tone={STATUS_TONE[sub.status] ?? 'gray'}>{t(STATUS_LABEL[sub.status] ?? sub.status)}</Chip>}
      </div>

      <div className="px-5 py-5">
        {isLoading && (
          <div className="flex items-center gap-2 py-4 text-sm text-gray-400"><Loader2 size={14} className="animate-spin" /> {t('Cargando...')}</div>
        )}
        {isError && !isLoading && (
          <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600 ring-1 ring-red-100">{t('No se pudo cargar tu plan. Intenta de nuevo en un momento.')}</p>
        )}

        {setupPending && sub?.readOnly && (
          <div className="mb-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" data-testid="setup-pending-notice">
            <Lock size={18} className="mt-0.5 flex-shrink-0 text-amber-600" />
            <div>
              <p className="font-bold">{taxIdTrialUsedMessage(setupPending.countryCode ?? biz?.countryCode)}</p>
              <p className="mt-0.5 text-xs">{t('Tu cuenta ya está creada y tus datos se guardan. Mientras no elijas un plan, la tienda está en solo lectura.')}</p>
            </div>
          </div>
        )}
        {lockedCount > 0 && sub && (
          <div className="mb-4 flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 sm:flex-row sm:items-center" data-testid="plan-locked-notice">
            <Lock size={18} className="flex-shrink-0 text-amber-600" />
            <p className="min-w-0 flex-1">
              <span className="font-bold">{t('{n} negocio(s) en solo lectura por el límite de tu plan.', { n: lockedCount })}</span>{' '}
              <span className="text-xs">{t('Nada se borró. Sube de plan o elige qué negocios y trabajadores quedan activos.')}</span>
            </p>
            <button type="button" onClick={chooseActiveSet} disabled={!!paying}
              className="inline-flex flex-shrink-0 items-center justify-center gap-1.5 rounded-lg bg-white px-3 py-2 text-xs font-bold text-amber-800 shadow-sm ring-1 ring-amber-200 hover:bg-amber-100 disabled:opacity-60">
              {paying === 'activeSet' && <Loader2 size={13} className="animate-spin" />} {t('Elegir qué queda activo')}
            </button>
          </div>
        )}
        {/* Dónde estás, en una línea (nota 274): plan, cómo pagas y qué falta. */}
        {sub && status && !checkoutMsg && (
          <div data-testid="plan-status-line"
            className={`mb-4 flex flex-col gap-3 rounded-xl border px-4 py-3 text-sm sm:flex-row sm:items-center ${STATUS_BOX[status.tone] ?? STATUS_BOX.blue}`}>
            <Info size={18} className="hidden flex-shrink-0 sm:block" />
            <p className="min-w-0 flex-1 font-semibold">{t(status.key, { ...status.vars, ...(status.vars.every && { every: t(status.vars.every) }) })}</p>
            {stripe && (
              <button type="button" onClick={goToPay} data-testid="status-pay-link"
                className="inline-flex flex-shrink-0 items-center justify-center gap-1.5 rounded-lg bg-white px-3 py-2 text-xs font-bold shadow-sm ring-1 ring-black/5 hover:bg-gray-50">
                {status.needsPayment ? t('Elegir cómo pagar') : t('Cambiar cómo pagas')}
              </button>
            )}
          </div>
        )}

        {/* Vuelta de Stripe: qué pasó, con el importe y el recibo. */}
        {checkoutMsg === 'success' && (
          <div className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-4 text-sm text-emerald-900" data-testid="checkout-success">
            <div className="flex items-start gap-3">
              <CheckCircle2 size={22} className="mt-0.5 flex-shrink-0 text-emerald-600" />
              {payResult?.status === 'PENDING' ? (
                <div>
                  <p className="text-base font-bold">{t('Estamos confirmando tu pago')}</p>
                  <p className="mt-0.5 text-xs">{t('Stripe tarda unos segundos en avisarnos. Esta pantalla se actualiza sola; no hace falta que pagues de nuevo.')}</p>
                </div>
              ) : (payResult?.status === 'CARD_SAVED' || (!payResult && savedCardReturn)) ? (
                <div>
                  <p className="text-base font-bold">{t('Listo, tarjeta guardada: hoy no se cobró nada')}</p>
                  <p className="mt-0.5 text-xs">{t('El primer cobro es el {date}. Hasta entonces sigues gratis.', { date: longDay(payResult?.nextChargeAt ?? sub?.firstChargeAt ?? sub?.trialEndsAt) ?? '—' })}</p>
                </div>
              ) : (
                <div className="min-w-0 flex-1">
                  <p className="text-base font-bold" data-testid="pay-done-title">
                    {payResult?.amount != null ? t('Listo, pago recibido: {amount}', { amount: money2(payResult.amount, payResult.currency ?? currency) }) : t('Listo, pago recibido')}
                  </p>
                  <p className="mt-0.5 text-xs">
                    {payResult?.interval
                      ? t('Tu plan {plan} está activo y pagas {period}.', { plan: PLANS.find((p) => p.key === planKey(payResult.plan))?.name ?? payResult.plan, period: t(periodInfo(payResult.interval).every) })
                      : t('Tu plan está activo.')}{' '}
                    {longDay(payResult?.nextChargeAt) && t('El siguiente cobro es el {date}.', { date: longDay(payResult.nextChargeAt) })}
                  </p>
                  {payResult?.receiptUrl && (
                    <a href={payResult.receiptUrl} target="_blank" rel="noreferrer" data-testid="pay-receipt"
                      className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-xs font-bold text-emerald-700 shadow-sm ring-1 ring-emerald-200 hover:bg-emerald-100">
                      <Receipt size={14} /> {t('Ver tu recibo')} <ExternalLink size={12} />
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
        {checkoutMsg === 'cancel' && (
          <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-4 text-sm text-amber-900 sm:flex-row sm:items-center" data-testid="checkout-cancel">
            <AlertTriangle size={20} className="flex-shrink-0 text-amber-600" />
            <div className="min-w-0 flex-1">
              <p className="font-bold">{t('El pago no se completó: no se cobró nada')}</p>
              <p className="mt-0.5 text-xs">{t('Saliste antes de terminar o el banco no aceptó la tarjeta. Puedes intentarlo otra vez, con la misma tarjeta o con otra.')}</p>
            </div>
            <button type="button" onClick={goToPay}
              className="inline-flex flex-shrink-0 items-center justify-center gap-1.5 rounded-lg bg-white px-3 py-2 text-xs font-bold text-amber-800 shadow-sm ring-1 ring-amber-200 hover:bg-amber-100">
              <RefreshCw size={13} /> {t('Intentar de nuevo')}
            </button>
          </div>
        )}

        {sub && (
          <>
            {/* Estado + precio */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Stat icon={Sparkles} label={t('Plan')} value={currentPlan?.name ?? sub.plan}
                sub={sub.maxEmployees != null ? t('Hasta {n} trabajadores', { n: sub.maxEmployees }) : t('Trabajadores ilimitados')} />
              {sub.status === 'TRIAL' && (
                <Stat icon={Clock} label={t('Gratis hasta')} value={formatDay(sub.trialEndsAt)}
                  sub={sub.daysLeft == null ? null : sub.daysLeft === 1 ? t('Queda 1 día') : t('Quedan {n} días', { n: Math.max(0, sub.daysLeft) })} tone={sub.daysLeft <= 3 ? 'amber' : 'blue'} />
              )}
              {sub.status === 'ACTIVE' && (
                <Stat icon={CalendarCheck} label={sub.paidUntil ? t('Pagado hasta') : t('Estado')}
                  value={sub.paidUntil ? formatDay(sub.paidUntil) : t('Activo')}
                  sub={sub.paidUntil ? (sub.daysLeft != null ? t('Quedan {n} días', { n: Math.max(0, sub.daysLeft) }) : null) : null} tone="emerald" />
              )}
              {sub.status === 'PAST_DUE' && (
                <Stat icon={CalendarCheck} label={t('Pago vencido el')} value={formatDay(sub.paidUntil)}
                  sub={sub.daysLeft != null ? t('{n} días de gracia', { n: Math.max(0, sub.daysLeft) }) : null} tone="amber" />
              )}
              {(sub.status === 'EXPIRED' || sub.status === 'CANCELED') && (
                <Stat icon={Lock} label={t('Estado')} value={t(STATUS_LABEL[sub.status])} sub={t('Solo lectura: tus datos siguen intactos')} tone="red" />
              )}
              {/* Sin descuento de lanzamiento (27-oct-2026): precio de lista; discountPercent, founder y
                  launchPriceLocked del API ya no se muestran. Un cupón se ve solo por couponName. */}
              {/* El precio que de verdad paga (precio especial incluido); el de lista, tachado al lado. */}
              <Stat icon={Tag} label={t('Precio al mes')} value={fmtMoney(sub.priceMonthly ?? sub.listPriceMonthly, currency)}
                sub={Number(sub.priceMonthly) < Number(sub.listPriceMonthly)
                  ? t('Tu precio especial · normal {amount}', { amount: fmtMoney(sub.listPriceMonthly, currency) }) : null}
                tone={Number(sub.priceMonthly) < Number(sub.listPriceMonthly) ? 'emerald' : undefined} />
            </div>

            {sub.couponName && (
              <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-100" data-testid="plan-coupon">
                <Tag size={12} /> {t('Descuento: {couponName}', { couponName: sub.couponName })}
              </p>
            )}

            {/* Varios negocios por dueño (15-oct-2026): cuántos tiene y cuántos admite el plan */}
            <Link to="/negocios" className="mt-4 flex items-center gap-3 rounded-2xl border border-gray-100 bg-gray-50/70 px-4 py-3 text-sm transition-colors hover:bg-gray-100">
              <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg bg-white text-blue-600 ring-1 ring-gray-100"><Store size={13} /></span>
              <span className="min-w-0 flex-1 text-gray-700">
                <span className="font-semibold text-gray-900">{t('Negocios')}:</span>{' '}
                {sub.maxBusinesses == null
                  ? t('{n} (ilimitados con {plan})', { n: sub.businessesCount ?? 1, plan: currentPlan?.name ?? sub.plan })
                  : t('{n} de {max} ({plan})', { n: sub.businessesCount ?? 1, max: sub.maxBusinesses, plan: currentPlan?.name ?? sub.plan })}
              </span>
              <span className="text-xs font-semibold text-blue-600">{t('Mis negocios')} →</span>
            </Link>

            {/* 1 · El plan (las tarjetas de /planes, compactas, con el precio que paga ESTA cuenta) */}
            <div className="mt-8">
              <p className="mb-5 text-xs font-bold uppercase tracking-widest text-gray-400">{t('1 · Tu plan')}</p>
              <NewFeaturesNote className="mb-6" />
              <PlanCards compact hidePeriods quotes={quotes} current={current} selected={selected} onSelect={setPicked} ctaTo={waLink} currency={currency} period="monthly" only={onlyPlan} />
              {onlyPlan && (
                <p className="mt-4 flex max-w-xl items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900" data-testid="special-only-note">
                  <Tag size={16} className="mt-0.5 flex-shrink-0 text-emerald-600" />
                  <span>
                    <span className="font-bold">{t('Tu cuenta tiene un precio especial en el plan {plan}.', { plan: specialPlanName })}</span>{' '}
                    {t('Por eso solo ves ese plan. Si quieres cambiar a otro, escríbenos.')}
                  </span>
                </p>
              )}
              {losesSpecial && (
                <p className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" data-testid="special-lost-note">
                  <AlertTriangle size={16} className="mt-0.5 flex-shrink-0 text-amber-600" />
                  <span>
                    <span className="font-bold">{t('Tu precio especial vale solo en el plan {plan}.', { plan: specialPlanName })}</span>{' '}
                    {t('En el plan {other} pagarías el precio normal: {amount} al mes.', { other: selectedPlan?.name, amount: money2(cards[0]?.total, currency) })}
                  </span>
                </p>
              )}
            </div>

            {/* 2 · Cómo pagar: las cuatro formas, todas a la vista */}
            <div ref={payRef} className="mt-8 scroll-mt-4" data-testid="pay-section">
              <p className="text-xs font-bold uppercase tracking-widest text-gray-400">
                {mode === 'subscription' || mode === 'cardOnFile' ? t('2 · Cambiar cómo pagas') : t('2 · Cómo quieres pagar')}
              </p>
              <p className="mb-4 mt-1 text-sm text-gray-600">
                {t('Plan {plan}: mientras más meses pagas de una vez, menos te sale cada mes. Toca una opción.', { plan: selectedPlan?.name })}
              </p>
              <PeriodCards options={cards} currency={currency} selected={interval} onSelect={setIntervalPicked}
                current={(mode === 'subscription' || mode === 'cardOnFile') && selected === current ? sub.interval : null}
                mode={mode === 'setup' || mode === 'cardOnFile' ? 'setup' : mode === 'subscription' ? 'info' : 'pay'} />

              {stripe && chosen && (
                <PayBox t={t} sub={sub} mode={mode} action={action} kind={payKind} paying={paying} chosen={chosen} currency={currency}
                  selectedPlan={selectedPlan} special={!!planOpts?.special}
                  promoCode={promoCode} onPromoCode={(v) => { setPromoCode(v); setPromoError('') }} promoError={promoError}
                  onPay={() => setSummary({ plan: selected.toUpperCase(), interval })} onPortal={openPortal} />
              )}
            </div>

            {summary && chosen && (
              <PaySummaryModal kind={payKind} planName={selectedPlan?.name} option={chosen} currency={currency}
                preview={preview.data} previewLoading={payKind === 'change' && preview.isLoading}
                busy={!!paying} onConfirm={confirmSummary} onClose={() => setSummary(null)} />
            )}

            {taxIdFor && (
              <TaxIdModal countryCode={biz?.countryCode} onClose={() => setTaxIdFor(null)}
                onSaved={() => { const next = taxIdFor; setTaxIdFor(null); applyPlan(next.plan, next.interval) }} />
            )}
            {keepFor && (
              <KeepSelectionModal
                preview={keepFor.preview}
                planName={PLANS.find((p) => p.key === planKey(keepFor.plan))?.name ?? keepFor.plan}
                confirmLabel={keepFor.mode === 'checkout' ? (mode === 'setup' ? t('Continuar a guardar la tarjeta') : t('Continuar al pago')) : keepFor.mode === 'changePlan' ? t('Cambiar de plan') : t('Guardar')}
                busy={paying === 'keep'} serverError={keepError}
                onConfirm={confirmKeep} onClose={() => { if (paying !== 'keep') setKeepFor(null) }} />
            )}

            {/* Cómo activar o pagar (manual; único camino si Stripe no está configurado) */}
            <div className="mt-8 rounded-2xl border border-blue-100 bg-blue-50/60 p-5">
              <p className="text-sm font-bold text-gray-900">
                {sub.readOnly ? t('Cómo activar tu plan') : sub.status === 'TRIAL' ? t('Cómo activar tu plan cuando termine la prueba') : t('Cómo pagar tu plan')}
              </p>
              <p className="mt-1 text-xs text-gray-600">
                {stripe ? t('¿Prefieres transferencia o billetera digital? Escríbenos y lo activamos el mismo día.') : t('Escríbenos y lo activamos el mismo día. Pagas por transferencia o billetera digital; el pago con tarjeta en línea llega pronto.')}
              </p>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <a href={waLink} target="_blank" rel="noreferrer"
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-sm shadow-emerald-600/30 transition-colors hover:bg-emerald-700">
                  <MessageCircle size={16} /> {t('WhatsApp')} · {SUPPORT_PHONE_DISPLAY}
                </a>
                <a href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(t('Activar plan de Eazy Stock'))}`}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-bold text-gray-800 transition-colors hover:bg-gray-50">
                  <Mail size={16} /> {SUPPORT_EMAIL}
                </a>
              </div>
              {sub.note && <p className="mt-3 text-xs text-gray-500">{t('Nota de Eazy Life')}: {sub.note}</p>}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

const STATUS_BOX = {
  blue:    'border-blue-200 bg-blue-50 text-blue-900',
  emerald: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  amber:   'border-amber-200 bg-amber-50 text-amber-900',
  red:     'border-red-200 bg-red-50 text-red-800',
}

/**
 * El botón de pagar, debajo de las cuatro tarjetas: dice EXACTAMENTE lo que se va a cobrar
 * («Pagar S/ 191.00 · una vez al año»). No va a Stripe: abre el resumen de una pantalla.
 */
function PayBox({ t, sub, mode, action, kind, paying, chosen, currency, selectedPlan, special, promoCode, onPromoCode, promoError, onPay, onPortal }) {
  const firstCharge = longDay(sub.firstChargeAt ?? sub.trialEndsAt)
  const btn = payButton(kind, chosen, currency, t)
  const info = periodInfo(chosen.interval)
  return (
    <div className="mt-5 rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4 sm:p-5" data-testid={`stripe-box-${mode}`}>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center" data-testid="pay-selected-plan">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-gray-900">
            {selectedPlan.name} · {t(info.name)}
          </p>
          <p className="mt-0.5 text-xs text-gray-600">
            {action === 'none' ? t('Así pagas hoy. Para cambiar, toca otra opción arriba.')
              : mode === 'cardOnFile' ? t('Tu tarjeta ya está guardada. Hoy no se cobra nada: el primer cobro, el {date}, será así.', { date: firstCharge })
              : mode === 'setup' ? t('Hoy solo guardas tu tarjeta: no se cobra nada mientras dure tu prueba. El primer cobro es el {date}.', { date: firstCharge })
              : mode === 'subscription' ? t('Antes de confirmar verás cuánto se cobra hoy y cuánto se descuenta de lo que ya pagaste.')
              : t('Pago seguro con Stripe. Se activa al instante y puedes cambiar o cancelar cuando quieras.')}
          </p>
        </div>
        {action !== 'none' && (
          <button type="button" onClick={onPay} disabled={!!paying} data-testid="pay-button"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3.5 text-base font-bold text-white shadow-sm shadow-emerald-600/30 transition-colors hover:bg-emerald-700 disabled:opacity-60 lg:w-auto">
            {paying ? <Loader2 size={16} className="animate-spin" /> : <CreditCard size={16} />} {t(btn.key, btn.vars)}
          </button>
        )}
      </div>

      {mode === 'setup' && !special && (
        <label className="mt-4 block max-w-xs">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">{t('Código promocional')} <span className="normal-case tracking-normal text-gray-300">({t('opcional')})</span></span>
          <input type="text" value={promoCode} onChange={(e) => onPromoCode(e.target.value)} disabled={!!paying}
            autoComplete="off" spellCheck={false} data-testid="promo-code"
            className={`mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:ring-2 ${promoError ? 'border-red-300 focus:border-red-500 focus:ring-red-500/20' : 'border-gray-200 focus:border-emerald-600 focus:ring-emerald-600/20'}`} />
          {promoError && <span className="mt-1 block text-xs text-red-600" data-testid="promo-error">{promoError}</span>}
        </label>
      )}

      {mode === 'subscription' && (
        <button type="button" onClick={onPortal} disabled={!!paying}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-3 text-sm font-bold text-emerald-700 shadow-sm transition-colors hover:bg-emerald-50 disabled:opacity-60 sm:w-auto">
          {paying === 'portal' ? <Loader2 size={16} className="animate-spin" /> : <Receipt size={16} />} {t('Cambiar tarjeta, ver recibos o cancelar')} <ExternalLink size={13} />
        </button>
      )}
    </div>
  )
}

const STAT_TONES = {
  blue:    'bg-blue-50 text-blue-700',
  amber:   'bg-amber-50 text-amber-700',
  emerald: 'bg-emerald-50 text-emerald-700',
  red:     'bg-red-50 text-red-600',
}

function Stat({ icon: Icon, label, value, sub, tone }) {
  return (
    <div className="rounded-2xl border border-gray-100 bg-gray-50/70 p-4">
      <div className="flex items-center gap-2">
        <span className={`flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg ${tone ? STAT_TONES[tone] : 'bg-white text-gray-400 ring-1 ring-gray-100'}`}><Icon size={13} /></span>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">{label}</p>
      </div>
      <div className="mt-2 text-xl font-extrabold tracking-tight text-gray-900">{value}</div>
      {sub && <p className={`mt-0.5 text-xs ${tone ? STAT_TONES[tone].split(' ')[1] : 'text-gray-500'}`}>{sub}</p>}
    </div>
  )
}
