import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { receiptsApi } from '../services/endpoints/receipts'
import { RECEIPTS_KEY } from './useReceipts'

export const LABELS_KEY = 'receipt-labels'

/** La hoja para etiquetar de una recepción (sin costos). */
export function useReceiptLabels(id) {
  return useQuery({
    queryKey: [LABELS_KEY, 'sheet', id],
    queryFn: () => receiptsApi.labels(id).then((r) => r.data.data),
    enabled: !!id,
  })
}

/** «Por etiquetar»: las recepciones recientes. */
export function useRecentLabelSheets(options = {}) {
  return useQuery({
    queryKey: [LABELS_KEY, 'recent'],
    queryFn: () => receiptsApi.labelsRecent().then((r) => r.data.data),
    ...options,
  })
}

export function useSetReceiptLabeled() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, labeled }) => receiptsApi.setLabeled(id, labeled).then((r) => r.data.data),
    onSuccess: (sheet) => {
      qc.setQueryData([LABELS_KEY, 'sheet', sheet.receiptId], sheet)
      qc.invalidateQueries({ queryKey: [LABELS_KEY, 'recent'] })
      qc.invalidateQueries({ queryKey: [RECEIPTS_KEY] })
    },
  })
}

/** Abre «Para etiquetar» desde cualquier pantalla (lo escucha ReceiptLabelsHost en el layout). */
export function openReceiptLabels(receiptId) {
  window.dispatchEvent(new CustomEvent('eazystock:receipt-labels', { detail: { receiptId } }))
}
