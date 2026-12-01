/** Papelera de clientes (William, 1-dic-2026): 30 días para restaurar. */
export const TRASH_DAYS = 30

/** Días que le quedan en la papelera (redondeado hacia arriba; nunca negativo). */
export function daysLeft(deletedAt, now = Date.now()) {
  if (!deletedAt) return TRASH_DAYS
  const ms = new Date(deletedAt).getTime() + TRASH_DAYS * 24 * 3600 * 1000 - now
  return Math.max(0, Math.ceil(ms / (24 * 3600 * 1000)))
}
