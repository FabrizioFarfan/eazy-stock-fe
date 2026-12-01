import { attrValueFor, normalizeYesNo, YES } from './parameters.js'

/**
 * MARCAS DE CADA VENTA (William, 30-nov-2026, «Comisión socio»): un parámetro Sí/No con `perSale` no describe el
 * producto sino cada línea vendida. Lo que el producto tenga en «Sí» es solo lo que sale marcado de serie; la línea
 * guarda su propia lista (`item.marks`, ids de parámetro) en cuanto el vendedor toca el interruptor.
 */

/** Los parámetros que se marcan en cada venta, en el orden del catálogo. */
export function perSaleParams(parameters) {
  return (parameters ?? []).filter((p) => p.perSale && p.type === 'YES_NO')
}

/** Lo que sale marcado de serie en una línea de este producto. */
export function defaultMarks(product, params) {
  return params.filter((p) => normalizeYesNo(attrValueFor(product?.attributes, p.name)) === YES).map((p) => p.id)
}

/** Las marcas de una línea del carrito: las que tocó el vendedor o, si no tocó nada, las de serie. */
export function lineMarks(item, params) {
  const ids = new Set(params.map((p) => p.id))
  if (Array.isArray(item?.marks)) return item.marks.filter((id) => ids.has(id))
  return defaultMarks(item?.product, params)
}

/** La línea con esa marca encendida o apagada (desde ese momento ya no sigue lo de serie). */
export function toggleMark(item, params, paramId, on) {
  const current = lineMarks(item, params)
  const next = on ? [...new Set([...current, paramId])] : current.filter((id) => id !== paramId)
  return { ...item, marks: next }
}

/** Lo que viaja en items[].marks: sin parámetros «de cada venta» no se manda nada (el API usa lo de serie). */
export function marksField(item, params) {
  return params.length > 0 ? { marks: lineMarks(item, params) } : {}
}
