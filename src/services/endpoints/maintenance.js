import api from '../api'

// Módulo «Mantenimiento» (API 1.37.0). Solo responde en negocios con el módulo encendido (si no, 403).
// Board: { operating, waitingApproval, inReview, waitingPart, readyToInstall, units[], open[], canReport, canApprove }
// Unit: { id, name, plate, notes, state, openReports } · state: OPERATING | WAITING_APPROVAL | IN_REVIEW | WAITING_PART | READY_TO_INSTALL
// Report: { id, number, unitId, unitName, kind: FAILURE|REVIEW, description, part: {productId, name, sku, unit, requested, inStock, available} | null,
//   partText, quantity, status: PENDING|NEEDS_INFO|APPROVED|CLOSED, partInStock, step, reporterName, decidedByName, decisionNote,
//   photos: [{id, url, thumbUrl}], events (solo en el detalle): [{action, actorName, note, at}], canDecide, canResubmit, canClose, canAddPhoto }
export const maintenanceApi = {
  board:      () => api.get('/maintenance/board'),
  units:      () => api.get('/maintenance/units'),
  createUnit: (data) => api.post('/maintenance/units', data),
  updateUnit: (id, data) => api.put(`/maintenance/units/${id}`, data),
  removeUnit: (id) => api.delete(`/maintenance/units/${id}`),
  reports:    (params) => api.get('/maintenance/reports', { params }),
  report:     (id) => api.get(`/maintenance/reports/${id}`),
  createReport: (data) => api.post('/maintenance/reports', data),
  // Una foto por petición (el servidor corta a 1 MB): achicarla antes con shrinkImage.
  addPhoto: (id, file) => {
    const form = new FormData()
    form.append('file', file, file.name || 'foto.jpg')
    return api.post(`/maintenance/reports/${id}/photos`, form, { headers: { 'Content-Type': 'multipart/form-data' } })
  },
  resubmit: (id, data) => api.post(`/maintenance/reports/${id}/resubmit`, data),
  decide:   (id, approve, note) => api.post(`/maintenance/reports/${id}/decision`, { approve, note }),
  close:    (id, note) => api.post(`/maintenance/reports/${id}/close`, { note }),
}
