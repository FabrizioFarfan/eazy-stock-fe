import api from '../api'

export const receiptsApi = {
  getAll:  (params) => api.get('/receipts', { params }),
  getById: (id)     => api.get(`/receipts/${id}`),
  // «Para etiquetar» (23-dic-2026): la recepción sin costos, la lista de recientes y marcarla etiquetada.
  labels:       (id)          => api.get(`/receipts/${id}/labels`),
  labelsRecent: ()            => api.get('/receipts/labels/recent'),
  setLabeled:   (id, labeled) => api.put(`/receipts/${id}/labeled`, { labeled }),
  // Factura / guía unívoca por proveedor (pedido de William)
  checkReference:  (params)              => api.get('/receipts/check-reference', { params }),
  updateReference: (id, referenceDocument) => api.patch(`/receipts/${id}/reference`, { referenceDocument }),
  annulPreview:    (id)                  => api.get(`/receipts/${id}/annul-preview`),
  annul:           (id)                  => api.delete(`/receipts/${id}`),
  // Devolver al proveedor parte de lo recibido. body: { items: [{ productId, quantity }], notes }
  // Parámetros de los productos de la factura (William, 7-nov-2026). body: { items: [{ productId, values: { nombre: valor } }] }
  parameters:       (id)                  => api.get(`/receipts/${id}/parameters`),
  updateParameters: (id, items)           => api.put(`/receipts/${id}/parameters`, { items }),
  // Lo que entró en esta factura pasa a un lote (parameters vacío lo quita)
  markLot:          (id, data)            => api.put(`/receipts/${id}/lots`, data),
  // Vencimiento de las líneas. body: { items: [{ productId, expirationDate|null, updateProduct }] }
  updateExpiry:     (id, items)           => api.put(`/receipts/${id}/expiry`, { items }),
  // Marcar o desmarcar una recepción ya registrada como «con factura» (API 1.38.0)
  setInvoice:      (id, withInvoice)     => api.put(`/receipts/${id}/invoice`, { withInvoice }),
  returnItems:     (id, data)            => api.post(`/receipts/${id}/returns`, data),
  // Entrada simple del vendedor (sin precios). body: { supplierId, items: [{ productId, quantity }], referenceDocument, notes }
  createSimple:    (data)                => api.post('/receipts/simple', data),
  // El dueño completa el costo. body: { items: [{ productId, unitCost, salePrice }], totalAmount, paymentMode, referenceDocument, notes }
  completeCost:    (id, data)            => api.post(`/receipts/${id}/cost`, data),
}
