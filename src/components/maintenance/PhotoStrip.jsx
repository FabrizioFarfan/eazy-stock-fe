import { useRef } from 'react'
import { Camera, ImagePlus, X, Loader2 } from 'lucide-react'
import { useT } from '../../i18n'

/**
 * Fotos por tomar o ya elegidas (aún sin subir). Dos entradas ocultas: una abre la cámara trasera
 * del teléfono y otra la galería. items = [{ key, url, busy? }]
 */
export default function PhotoStrip({ items, max, onAdd, onRemove, disabled }) {
  const t = useT()
  const camera = useRef(null)
  const gallery = useRef(null)
  const pick = (e) => {
    const files = Array.from(e.target.files ?? [])
    e.target.value = ''
    if (files.length) onAdd(files)
  }
  const full = items.length >= max
  return (
    <div>
      <input ref={camera} type="file" accept="image/*" capture="environment" className="hidden" onChange={pick} data-testid="maint-photo-camera" />
      <input ref={gallery} type="file" accept="image/*" multiple className="hidden" onChange={pick} data-testid="maint-photo-gallery" />
      <div className="grid grid-cols-2 gap-2.5">
        <button type="button" disabled={disabled || full} onClick={() => camera.current?.click()}
          className="flex items-center justify-center gap-2 rounded-2xl bg-gray-900 px-4 py-4 text-base font-bold text-white transition hover:bg-black disabled:opacity-40">
          <Camera size={20} /> {t('Tomar foto')}
        </button>
        <button type="button" disabled={disabled || full} onClick={() => gallery.current?.click()}
          className="flex items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white px-4 py-4 text-base font-bold text-gray-700 transition hover:bg-gray-50 disabled:opacity-40">
          <ImagePlus size={20} /> {t('Galería')}
        </button>
      </div>
      {items.length > 0 && (
        <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-3 xl:grid-cols-6">
          {items.map((it) => (
            <li key={it.key} className="relative aspect-square overflow-hidden rounded-xl bg-gray-100" data-testid="maint-photo">
              <img src={it.url} alt="" className="h-full w-full object-cover" />
              {it.busy && <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-white"><Loader2 size={20} className="animate-spin" /></span>}
              {onRemove && !it.busy && (
                <button type="button" onClick={() => onRemove(it.key)} className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white" title={t('Quitar')}><X size={13} /></button>
              )}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-2 text-[11px] text-gray-400">{t('Hasta {n} fotos por reporte', { n: max })}</p>
    </div>
  )
}
