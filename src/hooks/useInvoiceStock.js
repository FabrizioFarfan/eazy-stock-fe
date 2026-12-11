import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { invoiceStockApi } from '../services/endpoints/invoiceStock'
import { PRODUCTS_KEY } from './useProducts'

export const INVOICE_STOCK_KEY = 'invoice-stock'

export function useInvoiceStock(params, options = {}) {
  return useQuery({
    queryKey: [INVOICE_STOCK_KEY, 'list', params],
    queryFn: () => invoiceStockApi.getAll(params).then((r) => r.data.data),
    placeholderData: (prev) => prev,
    ...options,
  })
}

export function useInvoiceStockSummary(options = {}) {
  return useQuery({
    queryKey: [INVOICE_STOCK_KEY, 'summary'],
    queryFn: () => invoiceStockApi.summary().then((r) => r.data.data),
    ...options,
  })
}

export function useInvoiceStockMovements(params, options = {}) {
  return useQuery({
    queryKey: [INVOICE_STOCK_KEY, 'movements', params],
    queryFn: () => invoiceStockApi.movements(params).then((r) => r.data.data),
    ...options,
  })
}

export function useAdjustInvoiceStock() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data) => invoiceStockApi.adjust(data).then((r) => r.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [INVOICE_STOCK_KEY] })
      qc.invalidateQueries({ queryKey: [PRODUCTS_KEY] })
    },
  })
}

/** Vista previa de «cargar desde un parámetro Sí/No» (API 1.41.0): cuántos productos y unidades entrarían. */
export function useInvoiceFromParameterPreview(parameterId, options = {}) {
  return useQuery({
    queryKey: [INVOICE_STOCK_KEY, 'from-parameter', parameterId],
    queryFn: () => invoiceStockApi.fromParameterPreview(parameterId).then((r) => r.data.data),
    enabled: !!parameterId,
    staleTime: 0,
    ...options,
  })
}

export function useInvoiceFromParameter() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (parameterId) => invoiceStockApi.fromParameter(parameterId).then((r) => r.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [INVOICE_STOCK_KEY] })
      qc.invalidateQueries({ queryKey: [PRODUCTS_KEY] })
    },
  })
}

/** Subir el Excel de «Con factura» (API 1.42.0). { file, apply }: apply = false solo dice qué cambiaría. */
export function useInvoiceExcelUpload() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ file, apply }) => invoiceStockApi.excelUpload(file, apply).then((r) => r.data.data),
    onSuccess: (data) => {
      if (!data?.applied) return
      qc.invalidateQueries({ queryKey: [INVOICE_STOCK_KEY] })
      qc.invalidateQueries({ queryKey: [PRODUCTS_KEY] })
    },
  })
}
