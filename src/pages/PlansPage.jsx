import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ChevronDown, Check, Store, Users, Sparkles } from 'lucide-react'
import { useT, dateLocale } from '../i18n'
import { Reveal, SectionHead, GridPattern, GlowOrbs, LandingStyles } from './landing/shared'
import { PlanCards, OffersGrid, CompareTable, NewFeaturesNote } from './landing/Pricing'
import { useAuth } from '../context/AuthContext'
import { useSubscription } from '../hooks/useSubscription'
import PeriodCards from '../components/subscription/PeriodCards'
import { listOptions } from '../utils/billingPeriods'
import { SHOWN_PLAN_FAQS, SHOWN_PLANS, SHOW_UPCOMING, siteCurrency, promoActive, promoVars, trialLine } from './landing/plans'
import { Navbar, Footer, CtaBanner } from './LandingPage'
import { useNoAppDarkMode } from './landing/useNoAppDarkMode'

const CTA = '/registro'

/**
 * /planes — página pública de PLANES Y OFERTAS (17-sep-2026, plan M1).
 * Misma piel que la landing (navbar transparente sobre cabecera oscura,
 * secciones claras alternadas, CTA final oscuro). Los números viven en
 * landing/plans.js: aquí solo se pintan.
 */
function useSeo() {
  const t = useT()
  useEffect(() => {
    const prevTitle = document.title
    const desc = document.querySelector('meta[name="description"]')
    const canon = document.querySelector('link[rel="canonical"]')
    const prevDesc = desc?.getAttribute('content')
    const prevCanon = canon?.getAttribute('href')
    document.title = t('Planes y precios — Eazy Stock')
    // 28-oct: la descripción para buscadores tampoco anuncia la IA mientras no exista (SHOW_UPCOMING).
    desc?.setAttribute('content', SHOW_UPCOMING
      ? (promoActive()
        ? t('Planes Basic, Pro y AI de Eazy Stock: desde 1 negocio y 5 trabajadores hasta negocios ilimitados con inteligencia artificial. Gratis hasta el {date} sin tarjeta.', promoVars(dateLocale()))
        : t('Planes Basic, Pro y AI de Eazy Stock: desde 1 negocio y 5 trabajadores hasta negocios ilimitados con inteligencia artificial. {trial} gratis sin tarjeta.', promoVars(dateLocale())))
      : (promoActive()
        ? t('Planes Basic y Pro de Eazy Stock: de 1 negocio y 5 trabajadores a 3 negocios y 20 trabajadores en una sola cuenta, con Estoky, el asistente con IA, en todos. Gratis hasta el {date} sin tarjeta.', promoVars(dateLocale()))
        : t('Planes Basic y Pro de Eazy Stock: de 1 negocio y 5 trabajadores a 3 negocios y 20 trabajadores en una sola cuenta, con Estoky, el asistente con IA, en todos. {trial} gratis sin tarjeta.', promoVars(dateLocale()))))
    canon?.setAttribute('href', 'https://eazy-stock.com/planes')
    return () => {
      document.title = prevTitle
      if (prevDesc) desc?.setAttribute('content', prevDesc)
      if (prevCanon) canon?.setAttribute('href', prevCanon)
    }
  }, [t])
}

function FaqItem({ q, a, open, onToggle }) {
  return (
    <div className={`overflow-hidden rounded-2xl border bg-white transition-all ${open ? 'border-blue-200 shadow-lg shadow-blue-50' : 'border-gray-200'}`}>
      <button type="button" onClick={onToggle} className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left" aria-expanded={open}>
        <span className="text-sm font-bold text-gray-900 sm:text-base">{q}</span>
        <ChevronDown size={18} className={`flex-shrink-0 text-gray-400 transition-transform duration-300 ${open ? 'rotate-180 text-blue-600' : ''}`} />
      </button>
      <div className={`grid transition-all duration-300 ease-in-out ${open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
        <div className="overflow-hidden"><p className="px-6 pb-5 text-sm leading-relaxed text-gray-600">{a}</p></div>
      </div>
    </div>
  )
}

export default function PlansPage() {
  const t = useT()
  const [openIdx, setOpenIdx] = useState(0)
  useNoAppDarkMode()
  useSeo()
  useEffect(() => { window.scrollTo(0, 0) }, [])
  // Dueño con sesión (API 1.16.0): su plan preseleccionado y los botones van a Tu plan con el
  // plan elegido (se puede cambiar allí); precios en la moneda de su cuenta.
  const { user } = useAuth()
  const isOwner = user?.role === 'OWNER'
  const { data: sub } = useSubscription({ enabled: isOwner })
  const accountPlan = isOwner && sub?.plan ? String(sub.plan).toLowerCase() : null
  const payCurrency = (isOwner && sub?.currency) || siteCurrency()

  const steps = [
    [Users,    'Elige tu plan',            SHOW_UPCOMING
      ? 'Basic para una tienda, Pro para varias, AI si quieres que la inteligencia artificial trabaje contigo.'
      : 'Basic para una tienda, Pro para varias tiendas o un equipo grande.'],
    [Store,    'Pruébalo gratis hasta el {date}', 'Sin tarjeta. Sube tu Excel, vende, cierra la caja: la prueba es con tu negocio real.'],
    [Sparkles, 'Cambia cuando quieras',    'Subes o bajas de plan desde Ajustes. Tus datos no se tocan nunca.'],
  ]

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <LandingStyles />
      <Navbar />

      {/* Cabecera oscura con las tarjetas */}
      <section className="relative overflow-hidden bg-[#0a0e1a] pb-24 pt-28 sm:pt-36">
        <GlowOrbs />
        <GridPattern />
        <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
          <Reveal className="mb-12 text-center">
            <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-semibold text-slate-200 backdrop-blur">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              {trialLine(t, dateLocale())}
            </span>
            <h1 className="text-4xl font-extrabold leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-6xl">
              {t('Planes y precios')}<br />
              <span className="text-slate-400">{t('claros como tu caja.')}</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-base text-slate-400 sm:text-lg">
              {SHOW_UPCOMING
                ? t('Pagas por el tamaño de tu negocio, no por funciones escondidas. Todo lo que hace Eazy Stock está en todos los planes; lo que cambia es cuántas tiendas, cuánta gente y si la IA trabaja contigo.')
                : t('Pagas por el tamaño de tu negocio, no por funciones escondidas. Todo lo que hace Eazy Stock está en todos los planes, también Estoky y la lectura con fotos; lo que cambia es cuántas tiendas, cuánta gente y cuánto usas la IA.')}
            </p>
          </Reveal>
          <NewFeaturesNote dark className="mx-auto mb-10 max-w-3xl" />
          <PlanCards dark hidePeriods selected={accountPlan} currency={isOwner ? sub?.currency : undefined}
            ctaTo={isOwner ? (p) => `/settings?plan=${p.key}#plan` : CTA} />

          {/* Las cuatro formas de pagar, todas a la vista (nota 274): sin interruptor ni pestañas. */}
          <div className="mt-16 text-left" data-testid="plans-periods">
            <h2 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">{t('Cuatro formas de pagar. Tú eliges.')}</h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-400">{t('Mientras más meses pagas de una vez, menos te sale cada mes. Puedes cambiar cuando quieras.')}</p>
            {SHOWN_PLANS.map((p) => (
              <div key={p.key} className="mt-8">
                <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-blue-300">{t('Plan {plan}', { plan: p.name })}</p>
                <PeriodCards dark mode="info" currency={payCurrency} options={listOptions(p.prices[payCurrency] ?? p.prices.USD)} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Comparativa */}
      <section id="comparar" className="bg-white py-24">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <Reveal>
            <SectionHead kicker={t('Compara')} title={t('Lo que incluye cada plan')} sub={t('Sin letra chica: la misma app para todos, con límites distintos.')} />
          </Reveal>
          <Reveal delay={100}><CompareTable /></Reveal>
        </div>
      </section>

      {/* Ofertas */}
      <section id="ofertas" className="bg-gray-50 py-24">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <Reveal>
            <SectionHead kicker={t('Ofertas vigentes')} title={t('Entrar temprano tiene premio')} kickerColor="text-amber-600" />
          </Reveal>
          <OffersGrid />
        </div>
      </section>

      {/* Cómo funciona el plan */}
      <section className="bg-white py-24">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <Reveal><SectionHead kicker={t('Cómo funciona')} title={t('Tres pasos y listo')} /></Reveal>
          <div className="relative grid gap-10 md:grid-cols-3">
            <div className="absolute left-0 right-0 top-12 hidden h-0.5 bg-gradient-to-r from-transparent via-blue-300 to-transparent md:block" />
            {steps.map(([Icon, title, desc], i) => (
              <Reveal key={title} delay={i * 130} className="relative flex flex-col items-center text-center">
                <div className="relative mb-5 flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br from-blue-600 to-indigo-600 shadow-xl shadow-blue-200">
                  <Icon size={34} className="text-white" />
                  <span className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-[#0a0e1a] text-xs font-extrabold text-blue-300 ring-4 ring-white">{String(i + 1).padStart(2, '0')}</span>
                </div>
                <h3 className="mb-2 text-lg font-bold text-gray-900">{t(title, promoVars(dateLocale()))}</h3>
                <p className="text-sm leading-relaxed text-gray-500">{t(desc)}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ de planes */}
      <section id="faq-planes" className="bg-gray-50 py-24">
        <div className="mx-auto max-w-3xl px-5 sm:px-8">
          <Reveal><SectionHead kicker={t('Preguntas sobre los planes')} title={t('Antes de elegir')} /></Reveal>
          <Reveal delay={100}>
            <div className="space-y-3">
              {SHOWN_PLAN_FAQS.map(([q, a], i) => (
                <FaqItem key={q} q={t(q, promoVars(dateLocale()))} a={t(a, promoVars(dateLocale()))} open={openIdx === i} onToggle={() => setOpenIdx(openIdx === i ? -1 : i)} />
              ))}
            </div>
          </Reveal>
          <Reveal delay={150} className="mt-10 text-center">
            <Link to={CTA} className="group inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-200 transition-all hover:scale-[1.02]">
              {t('Probar gratis')} <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
            </Link>
            <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-gray-500"><Check size={12} className="text-emerald-500" /> {t('Sin tarjeta, sin instalar nada')}</p>
          </Reveal>
        </div>
      </section>

      <CtaBanner />
      <Footer />
    </div>
  )
}
