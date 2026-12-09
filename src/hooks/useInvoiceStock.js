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
