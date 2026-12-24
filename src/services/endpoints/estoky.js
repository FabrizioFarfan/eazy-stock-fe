import api from '../api'

/**
 * Chat con Estoky (API 1.49.0, 24-dic-2026). Sólo lee el inventario.
 *   status()             → { enabled, limitMax, used, remaining }   (preguntas del plan en las últimas 24 h)
 *   ask(message, history)→ { answer, products: [{ id, name, sku, unit, currentStock, minStock, lowStock, salePrice,
 *                            locationName, thumbUrl }], remaining, limitMax }
 *                          403 ESTOKY_CHAT_LIMIT · 503 AI_UNAVAILABLE
 */
export const estokyApi = {
  status: () => api.get('/estoky/status'),
  ask: (message, history) => api.post('/estoky/chat', { message, history }, { timeout: 90000 }),
}
