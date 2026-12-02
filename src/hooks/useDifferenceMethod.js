import { useState } from 'react'
import { usePaymentMethods } from './usePaymentMethods'
import { fallbackPaymentMethods, methodKey } from '../utils/paymentMethods'

/** Los medios de pago activos y el elegido para la diferencia (de serie, el de la venta). */
export function useDifferenceMethod(sale) {
  const query = usePaymentMethods()
  const methods = query.data?.length ? query.data.filter((m) => m.active !== false) : (query.isError ? fallbackPaymentMethods() : [])
  const [payKey, setPayKey] = useState(null)
  const ofSale = methods.find((m) => m.id && m.id === sale?.paymentMethodId)
    ?? methods.find((m) => sale?.paymentMethod && m.name.toLowerCase() === sale.paymentMethod.toLowerCase())
  const chosen = methods.find((m) => methodKey(m) === payKey) ?? ofSale ?? methods.find((m) => m.cash) ?? methods[0] ?? null
  return { methods, chosen, setPayKey }
}

