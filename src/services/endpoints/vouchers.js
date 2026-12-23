import api from '../api'

/**
 * «Para mi contador» (API 1.45.0, 23-dic-2026, notas 300 y 301). Sólo el dueño.
 * Las fotos van por photoLoadsApi con kind 'VOUCHER' (compras) o 'VOUCHER_SALE' (ventas anotadas a mano); get() trae
 * `vouchers` { vouchers: [{ ref, docType, series, number, issueDate, taxId, partyName, currency, exchangeRate, taxable,
 * tax, otherCharges, total, paymentMethod, notes, extras, confidence, photo, source, supplier, alreadySaved }],
 * extraLabels }.
 */
export const vouchersApi = {
  settings: () => api.get('/vouchers/settings'),
  saveSettings: (body) => api.put('/vouchers/settings', body),
  confirm: (loadId, body) => api.post(`/vouchers/from-load/${loadId}`, body),
  // Nota 306 B: «Guardar también en Para mi contador» al registrar una recepción leída de la factura.
  fromReceipt: (item) => api.post('/vouchers/from-receipt', item),
  months: () => api.get('/vouchers/months'),
  month: (period) => api.get('/vouchers', { params: { period } }),
  update: (id, body) => api.put(`/vouchers/${id}`, body),
  remove: (id) => api.delete(`/vouchers/${id}`),
  // scope: 'PURCHASES' | 'SALES' | 'ALL' (un archivo con dos hojas)
  excel: (period, scope) => api.get('/vouchers/excel', { params: { period, scope }, responseType: 'blob' }),
}
