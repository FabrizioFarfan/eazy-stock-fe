import api from '../api'

export const salesApi = {
  // params: { page, size, from?, to?, productIds?: UUID[], supplierId?, businessId? }
  // productIds array is serialized as repeated params: productIds=id1&productIds=id2
  getAll: (params) => api.get('/sales', {
    params,
    paramsSerializer: { indexes: null },  // productIds=v1&productIds=v2 (no brackets)
  }),

  getById: (id) => api.get(`/sales/${id}`),

  create: (data) => api.post('/sales', data),
  // data: { items: [{ productId, quantity }], notes?, customerId? (opcional al contado) }

  // Asociar (customerId) o quitar (null) el cliente de una venta ya hecha — no aplica al fiado
  assignCustomer: (saleId, customerId) => api.patch(`/sales/${saleId}/customer`, { customerId }),

  // Devoluciones (total o parcial): data = { items: [{ saleItemId, quantity }], notes? }
  createReturn: (saleId, data) => api.post(`/sales/${saleId}/returns`, data),
  getReturns:   (saleId)       => api.get(`/sales/${saleId}/returns`),

  // Comisión socio (API 1.33.0): lo vendido con un Sí/No «de cada venta» en un período, y marcar/desmarcar una línea después.
  // params: { from?, to?, employeeId?, businessId? } → { salesCount, linesCount, grossAmount, discountAmount, returnedAmount, netAmount, products: [...] }
  markSummary: (parameterId, params) => api.get(`/sales/marks/${parameterId}/summary`, { params }),
  // Corregir una venta ya hecha (API 1.35.0): ¿se puede?, el historial, solo el descuento, o las líneas enteras.
  correctionCheck: (saleId) => api.get(`/sales/${saleId}/correction-check`),
  corrections: (saleId) => api.get(`/sales/${saleId}/corrections`),
  correctDiscount: (saleId, data) => api.put(`/sales/${saleId}/discount`, data),
  correctLines: (saleId, data) => api.put(`/sales/${saleId}/correction`, data),
  // Facturar una venta ya hecha, quitarle la factura o cambiar el número (API 1.38.0). data: { withInvoice, invoiceNumber? }
  setInvoice: (saleId, data) => api.put(`/sales/${saleId}/invoice`, data),
  setItemMark: (saleId, itemId, parameterId, on) => api.put(`/sales/${saleId}/items/${itemId}/marks/${parameterId}`, null, { params: { on } }),
}
