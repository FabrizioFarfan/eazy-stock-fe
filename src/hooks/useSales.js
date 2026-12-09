import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { salesApi } from '../services/endpoints/sales'
import { PRODUCTS_KEY } from './useProducts'

export const SALES_KEY = 'sales'

export function useSales(params, options = {}) {
  return useQuery({
    queryKey: [SALES_KEY, params],
    queryFn: () => salesApi.getAll(params).then((r) => r.data.data),
    placeholderData: (prev) => prev,
    ...options,
  })
}

export function useCreateSale() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data) => salesApi.create(data).then((r) => r.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [SALES_KEY] })
      qc.invalidateQueries({ queryKey: [PRODUCTS_KEY] }) // stock changed
      qc.invalidateQueries({ queryKey: ['reports'] })    // resumen del día y balances
      qc.invalidateQueries({ queryKey: ['customers'] })  // venta al fiado sube la deuda del cliente
      qc.invalidateQueries({ queryKey: ['invoice-stock'] }) // venta facturada baja el stock con factura
    },
  })
}

/** Asociar/quitar el cliente de una venta pasada (William etiqueta su historial). */
export function useAssignSaleCustomer() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ saleId, customerId }) => salesApi.assignCustomer(saleId, customerId).then((r) => r.data.data),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: [SALES_KEY] })
      qc.invalidateQueries({ queryKey: ['sales', 'detail', vars.saleId] })
      qc.invalidateQueries({ queryKey: ['customers'] })       // compras y resumen de la ficha
      qc.invalidateQueries({ queryKey: ['customer-sales'] })
      qc.invalidateQueries({ queryKey: ['reports'] })         // ranking de clientes
    },
  })
}

export function useSaleReturns(saleId, options = {}) {
  return useQuery({
    queryKey: [SALES_KEY, saleId, 'returns'],
    queryFn: () => salesApi.getReturns(saleId).then((r) => r.data.data),
    enabled: !!saleId,
    ...options,
  })
}

export function useCreateSaleReturn(saleId) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data) => salesApi.createReturn(saleId, data).then((r) => r.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [SALES_KEY] })
      qc.invalidateQueries({ queryKey: [PRODUCTS_KEY] }) // el stock se repone
      qc.invalidateQueries({ queryKey: ['reports'] })    // balances y cuentas cambian
      qc.invalidateQueries({ queryKey: ['customers'] })  // deuda del cliente puede bajar
    },
  })
}

/** Comisión socio (William, 30-nov-2026): cuánto suma lo marcado con un Sí/No «de cada venta» en el período. */
export function useSaleMarkSummary(parameterId, params, options = {}) {
  return useQuery({
    queryKey: [SALES_KEY, 'mark-summary', parameterId, params],
    queryFn: () => salesApi.markSummary(parameterId, params).then((r) => r.data.data),
    enabled: !!parameterId,
    placeholderData: (prev) => prev,
    ...options,
  })
}

/** Marcar o desmarcar una línea de una venta ya hecha. */
export function useSetSaleItemMark() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ saleId, itemId, parameterId, on }) => salesApi.setItemMark(saleId, itemId, parameterId, on).then((r) => r.data.data),
    onSuccess: (data, vars) => {
      qc.setQueryData(['sales', 'detail', vars.saleId], data)
      qc.invalidateQueries({ queryKey: [SALES_KEY] })
    },
  })
}

/** Facturar una venta ya hecha (resta del stock con factura), quitarle la factura o cambiar el número. */
export function useSetSaleInvoice() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ saleId, withInvoice, invoiceNumber }) =>
      salesApi.setInvoice(saleId, { withInvoice, ...(invoiceNumber && { invoiceNumber }) }).then((r) => r.data.data),
    onSuccess: (data, vars) => {
      qc.setQueryData(['sales', 'detail', vars.saleId], data)
      qc.invalidateQueries({ queryKey: [SALES_KEY] })
      qc.invalidateQueries({ queryKey: [PRODUCTS_KEY] })
      qc.invalidateQueries({ queryKey: ['invoice-stock'] })
    },
  })
}

// ── Corregir una venta ya hecha (William, 2-dic-2026) ────────────────────────

/** ¿Puede quien mira corregir esta venta? { allowed, reason, message, canEditDiscount, closedDay, onCredit, customerDebt } */
export function useSaleCorrectionCheck(saleId, options = {}) {
  return useQuery({
    queryKey: [SALES_KEY, saleId, 'correction-check'],
    queryFn: () => salesApi.correctionCheck(saleId).then((r) => r.data.data),
    enabled: !!saleId,
    ...options,
  })
}

/** Historial de correcciones (antes y después, quién y cuándo), la más reciente primero. */
export function useSaleCorrections(saleId, options = {}) {
  return useQuery({
    queryKey: [SALES_KEY, saleId, 'corrections'],
    queryFn: () => salesApi.corrections(saleId).then((r) => r.data.data),
    enabled: !!saleId,
    ...options,
  })
}

function useCorrection(call) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ saleId, data }) => call(saleId, data).then((r) => r.data.data),
    onSuccess: (data, vars) => {
      qc.setQueryData(['sales', 'detail', vars.saleId], data)
      qc.invalidateQueries({ queryKey: [SALES_KEY] })
      qc.invalidateQueries({ queryKey: [PRODUCTS_KEY] })       // el stock se mueve
      qc.invalidateQueries({ queryKey: ['reports'] })
      qc.invalidateQueries({ queryKey: ['customers'] })        // la deuda puede cambiar
      qc.invalidateQueries({ queryKey: ['customer-sales'] })
      qc.invalidateQueries({ queryKey: ['stock'] })
      qc.invalidateQueries({ queryKey: ['movements'] })
      qc.invalidateQueries({ queryKey: ['quotes'] })           // la cotización ligada se rehace
      qc.invalidateQueries({ queryKey: ['invoice-stock'] })
    },
  })
}

export const useCorrectSaleDiscount = () => useCorrection(salesApi.correctDiscount)
export const useCorrectSaleLines = () => useCorrection(salesApi.correctLines)
