import api from '../api'

export const customersApi = {
  getAll:   (params)      => api.get('/customers', { params }),
  getById:  (id)          => api.get(`/customers/${id}`),
  create:   (data)        => api.post('/customers', data),
  update:   (id, data, params) => api.put(`/customers/${id}`, data, { params }),
  // Eliminar (API 1.34.0, William 1-dic): params { businessId?, forgiveDebt?, confirmName? }. Con deuda: 409 salvo perdonar (dueño).
  remove:   (id, params)  => api.delete(`/customers/${id}`, { params }),
  // { state: CLEAN|HISTORY|DEBT, salesCount, quotesCount, paymentsCount, debt, canForgive }
  deletionCheck: (id, params) => api.get(`/customers/${id}/deletion-check`, { params }),
  // { ids } → { deleted, withHistory, blocked: [{ id, name, debt }] }
  bulkRemove: (ids, params) => api.post('/customers/bulk-delete', { ids }, { params }),
  // Papelera de 30 días
  deleted:  (params)      => api.get('/customers/deleted', { params }),
  restore:  (id, params)  => api.post(`/customers/${id}/restore`, null, { params }),

  getTransactions: (id, params) => api.get(`/customers/${id}/transactions`, { params }),
  // Cobros de TODO el negocio por período (William, 3-oct): params { from?, to?, type?, page?, size?, businessId? }
  getAllTransactions:     (params) => api.get('/customers/transactions', { params }),
  getTransactionsSummary: (params) => api.get('/customers/transactions/summary', { params }),
  // Estado de cuenta: cargos con productos, abonos y saldo — fuente del PDF para el deudor
  // params opcionales { from, to } (YYYY-MM-DD): acotan el período y traen el saldo anterior
  getStatement:    (id, params) => api.get(`/customers/${id}/statement`, { params }),
  payment:         (id, data)   => api.post(`/customers/${id}/transactions/payment`,    data),
  adjustment:      (id, data)   => api.post(`/customers/${id}/transactions/adjustment`, data),

  // Ventas por cliente (tarea 250): compras (contado + fiado, paginado) y resumen comercial
  getSales:        (id, params) => api.get(`/customers/${id}/sales`,   { params }),
  getSummary:      (id, params) => api.get(`/customers/${id}/summary`, { params }),
}
