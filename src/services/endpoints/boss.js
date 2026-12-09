import api from '../api'

export const bossApi = {
  getActivity: () => api.get('/boss/activity'),
  // { serverTime, businesses: [{ id, name, countryCode, active, createdAt, salesLast7Days, lastSaleAt,
  //   ownerId, ownerName, accountKind, users: [{ id, name, email, role, active, lastSeenAt, accountKind }],
  //   photoLoads: { loads, inputTokens, outputTokens, productsCreated, costUsd } | null (API 1.30.0) }] }
  // API 1.19.0 (30-oct): qué es la cuenta de un dueño — 'CUSTOMER' | 'TESTER' | 'TEAM' | null (sin revisar).
  setAccountKind: (userId, kind) => api.patch(`/boss/accounts/${userId}/kind`, { kind }),
  // API 1.21.0 (4-nov): Socios. { bosses: [UserResponse], partners: [UserResponse con accountKind TEAM] }
  getTeam: () => api.get('/boss/team'),
  // API 1.21.2 (4-nov): dar por confirmado el correo de una cuenta de prueba (sin buzón real)
  verifyEmail: (userId) => api.post(`/boss/accounts/${userId}/verify-email`),
  // API 1.20.0 (30-oct): visitas de la web pública. { days, visitors, pageviews, liveNow, funnel: [{key, count}],
  //   perDay: [{day, visitors, signups}], countries/sources/devices/pages/clicks/campaigns: [{key, value}] }
  getTesters: () => api.get('/boss/testers'),
  setTesterInvited: (id, invited) => api.patch(`/boss/testers/${id}/invited`, { invited }),
  deleteTester: (id) => api.delete(`/boss/testers/${id}`),
  getAnalyticsLive: () => api.get('/boss/analytics/live'),
  getAnalytics: (days = 7) => api.get('/boss/analytics', { params: { days } }),

  // Suscripciones (M1 «Planes en serio», 15-oct-2026): una fila por DUEÑO (la
  // suscripción es de la cuenta; un dueño Pro tiene varios negocios bajo ella).
  // [{ ownerId, ownerName, ownerEmail, phone, countryCode, businesses: [{id, name}], createdAt, subscription }]
  getSubscriptions:   () => api.get('/boss/subscriptions'),
  updateSubscription: (ownerId, data) => api.patch(`/boss/subscriptions/${ownerId}`, data),
  markPaid:           (ownerId, months = 1) => api.post(`/boss/subscriptions/${ownerId}/mark-paid`, { months }),
  extendTrial:        (ownerId, days = 7) => api.post(`/boss/subscriptions/${ownerId}/extend-trial`, { days }),
  // API 1.17.0 (super admin): { couponId: 'ABC' | null } — cupón de Stripe de la cuenta; null lo quita. 400 COUPON_INVALID
  // API 1.39.0 (nota 274): precio especial por período en UN plan, en la moneda de la cuenta:
  // { plan: 'PRO'|null, monthly, quarterly, semiannual, yearly } — plan null lo quita. Importes fijos (no dependen de la lista).
  setSpecialPrice:    (ownerId, data) => api.put(`/boss/subscriptions/${ownerId}/special-price`, data),
  setCoupon:          (ownerId, couponId) => api.put(`/boss/subscriptions/${ownerId}/coupon`, { couponId }),
}
