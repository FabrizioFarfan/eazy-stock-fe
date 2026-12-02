import { shrinkImage } from './productImage'
import { maintenanceApi } from '../services/endpoints/maintenance'

export const MAX_PHOTOS = 6

/**
 * Sube las fotos de un reporte DE UNA EN UNA (el servidor corta a 1 MB por petición), achicadas antes.
 * Devuelve cuántas no subieron: el reporte ya está creado, así que una foto caída no lo pierde.
 */
export async function uploadReportPhotos(reportId, files, onProgress) {
  let failed = 0
  for (let i = 0; i < files.length; i++) {
    onProgress?.(i)
    try {
      let small = await shrinkImage(files[i], { maxPx: 1600, quality: 0.8 })
      if (small.size > 900_000) small = await shrinkImage(files[i], { maxPx: 1280, quality: 0.6 })
      await maintenanceApi.addPhoto(reportId, small)
    } catch {
      failed++
    }
  }
  return failed
}
