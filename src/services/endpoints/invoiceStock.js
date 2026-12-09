import api from '../api'

// Stock con factura (API 1.38.0): qué productos se pueden facturar y cuánto de cada uno.
export const invoiceStockApi = {
  // params: { page, size, sort?, search?, supplierId?, categoryId?, all?, overStock? }
  getAll:    (params) => api.get('/stock/invoice', { params }),
  summary:   ()       => api.get('/stock/invoice/summary'),
  // Kardex del stock con factura. params: { productId?, page, size }
  movements: (params) => api.get('/stock/invoice/movements', { params }),
  // El dueño fija la cantidad que queda. data: { productId, quantity, notes? }
  adjust:    (data)   => api.put('/stock/invoice/adjust', data),
}
