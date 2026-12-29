import { Link, Navigate, useParams } from 'react-router-dom'
import { ArrowRight, Check, Sparkles } from 'lucide-react'
import Estoky from '../components/ui/Estoky'
import { Navbar, Footer, CtaBanner } from './LandingPage'
import { PageHero, usePublicPage } from './landing/site'
import { INDUSTRY_BY_SLUG, INDUSTRY_PAGES, industryPath } from './landing/industries'

/** /sistema-para/:slug — una página por rubro para que nos encuentren en Google. */
export default function IndustryPage() {
  const { slug } = useParams()
  const page = INDUSTRY_BY_SLUG[slug]
  usePublicPage({
    title: page?.title ?? 'Eazy Stock',
    description: page?.description ?? '',
    path: industryPath(slug),
  })
  if (!page) return <Navigate to="/para-quien" replace />
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <Navbar />
      <PageHero kicker={page.name} title={page.heading} highlight={page.highlight} sub={page.sub}>
        <Link to="/registro" data-track={`industry_${page.slug}`}
          className="group inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-gray-900 hover:bg-slate-100">
          Crear mi cuenta gratis <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
        </Link>
      </PageHero>

      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
        <div className="grid gap-4 md:grid-cols-3">
          {page.pains.map(([title, text]) => (
            <div key={title} className="rounded-2xl border border-gray-100 bg-gray-50/60 p-6">
              <h2 className="text-lg font-bold text-gray-900">{title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-gray-600">{text}</p>
            </div>
          ))}
        </div>
        <div data-testid="industry-ai" className="mt-14 rounded-3xl border border-amber-100 bg-gradient-to-b from-amber-50/70 to-white p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-4">
            <Estoky size={64} />
            <div className="min-w-0">
              <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-blue-700">
                <Sparkles size={12} /> Nuevo · con inteligencia artificial
              </span>
              <h2 className="mt-2 text-2xl font-extrabold text-gray-900">Y además, Estoky trabaja contigo</h2>
            </div>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {page.ai.map(([title, text]) => (
              <div key={title} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                <h3 className="text-base font-extrabold text-gray-900">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">{text}</p>
              </div>
            ))}
          </div>
          <p className="mt-5 text-sm text-gray-500">
            Viene en todos los planes. Nunca registra nada solo: prepara, y tú confirmas.{' '}
            <Link to="/funciones#estoky" className="whitespace-nowrap font-semibold text-blue-700 hover:underline">Conoce a Estoky →</Link>
          </p>
        </div>
        <h2 className="mt-14 text-2xl font-extrabold text-gray-900">También tienes</h2>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {page.features.map((feature) => (
            <li key={feature} className="flex items-center gap-2.5 text-sm font-medium text-gray-700">
              <Check size={16} className="flex-shrink-0 text-emerald-500" /> {feature}
            </li>
          ))}
        </ul>
        <p className="mt-12 text-sm text-gray-500">
          Otros rubros:{' '}
          {INDUSTRY_PAGES.filter((p) => p.slug !== page.slug).map((p, i) => (
            <span key={p.slug}>{i > 0 && ' · '}<Link to={industryPath(p.slug)} className="font-semibold text-blue-600 hover:underline">{p.name}</Link></span>
          ))}
        </p>
      </section>
      <CtaBanner />
      <Footer />
    </div>
  )
}
