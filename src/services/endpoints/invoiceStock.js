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
  // API 1.41.0: cargar desde un parámetro Sí/No del negocio. GET = vista previa, POST = cargar (solo el dueño).
  fromParameterPreview: (parameterId) => api.get('/stock/invoice/from-parameter', { params: { parameterId } }),
  fromParameter:        (parameterId) => api.post('/stock/invoice/from-parameter', null, { params: { parameterId } }),
  // API 1.42.0: el listado en Excel (all = todos los productos, para rellenar) y subirlo rellenado (solo el dueño).
  excel:       (all) => api.get('/stock/invoice/excel', { params: { all }, responseType: 'blob' }),
  excelUpload: (file, apply) => {
    const form = new FormData()
    form.append('file', file)
    return api.post('/stock/invoice/excel', form, { params: { apply }, headers: { 'Content-Type': 'multipart/form-data' } })
  },
}
