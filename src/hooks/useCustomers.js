import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { customersApi } from '../services/endpoints/customers'
import { useInfiniteSearch } from './useInfiniteSearch'
import { SALES_KEY } from './useSales'

export const CUSTOMERS_KEY = 'customers'
export const CUSTOMER_TXNS_KEY = 'customer-transactions'

export function useCustomers(params, options = {}) {
  return useQuery({
    queryKey: [CUSTOMERS_KEY, params],
    queryFn: () => customersApi.getAll(params).then((r) => r.data.data),
    placeholderData: (prev) => prev,
    ...options,
  })
}

export function useCustomer(id, options = {}) {
  return useQuery({
    queryKey: [CUSTOMERS_KEY, 'detail', id],
    queryFn: () => customersApi.getById(id).then((r) => r.data.data),
    enabled: !!id,
    ...options,
  })
}

export function useCreateCustomer() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data) => customersApi.create(data).then((r) => r.data.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: [CUSTOMERS_KEY] }),
  })
}

export function useUpdateCustomer() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data, params }) => customersApi.update(id, data, params).then((r) => r.data.data),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: [CUSTOMERS_KEY] })
      qc.invalidateQueries({ queryKey: [CUSTOMERS_KEY, 'detail', vars.id] })
    },
  })
}

export function useDeleteCustomer() {
  const qc = useQueryClient()
  return useMutation({
    // acepta un id pelado o { id, params } (businessId del SUPER_ADMIN, forgiveDebt, confirmName)
    mutationFn: (vars) => (typeof vars === 'object' ? customersApi.remove(vars.id, vars.params) : customersApi.remove(vars))
      .then((r) => r.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [CUSTOMERS_KEY] })
      qc.invalidateQueries({ queryKey: [CUSTOMER_TXNS_KEY] })
      qc.invalidateQueries({ queryKey: ['reports'] })
    },
  })
}

/** Qué pasa si se elimina (William, 1-dic-2026): sin historial, con historial que se conserva, o con deuda. */
export function useCustomerDeletionCheck(id, params = {}, options = {}) {
  return useQuery({
    queryKey: [CUSTOMERS_KEY, 'deletion-check', id, params],
    queryFn: () => customersApi.deletionCheck(id, params).then((r) => r.data.data),
    enabled: !!id,
    staleTime: 0,
    ...options,
  })
}

export function useBulkDeleteCustomers() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ ids, params }) => customersApi.bulkRemove(ids, params).then((r) => r.data.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: [CUSTOMERS_KEY] }),
  })
}

export function useDeletedCustomers(params = {}, options = {}) {
  return useQuery({
    queryKey: [CUSTOMERS_KEY, 'deleted', params],
    queryFn: () => customersApi.deleted(params).then((r) => r.data.data ?? []),
    ...options,
  })
}

export function useRestoreCustomer() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, params }) => customersApi.restore(id, params).then((r) => r.data.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: [CUSTOMERS_KEY] }),
  })
}

export function useCustomerTransactions(customerId, params, options = {}) {
  return useQuery({
    queryKey: [CUSTOMER_TXNS_KEY, customerId, params],
    queryFn: () => customersApi.getTransactions(customerId, params).then((r) => r.data.data),
    enabled: !!customerId,
    placeholderData: (prev) => prev,
    ...options,
  })
}

// Both payment and adjustment shake the same caches: customer detail (cached balance),
// the txn list, the customers index list (debt column), and the sales list (in case
// the payment shows up linked to a fiado sale).
function invalidateCustomerWrites(qc, customerId) {
  qc.invalidateQueries({ queryKey: [CUSTOMER_TXNS_KEY, customerId] })
  qc.invalidateQueries({ queryKey: [CUSTOMERS_KEY] })
  qc.invalidateQueries({ queryKey: [CUSTOMERS_KEY, 'detail', customerId] })
  qc.invalidateQueries({ queryKey: [SALES_KEY] })
  // Cuentas por cobrar y resumen del día viven en reports.
  qc.invalidateQueries({ queryKey: ['reports'] })
}

export function useRegisterCustomerPayment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ customerId, data }) =>
      customersApi.payment(customerId, data).then((r) => r.data.data),
    onSuccess: (_, vars) => invalidateCustomerWrites(qc, vars.customerId),
  })
}

export function useAdjustCustomerDebt() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ customerId, data }) =>
      customersApi.adjustment(customerId, data).then((r) => r.data.data),
    onSuccess: (_, vars) => invalidateCustomerWrites(qc, vars.customerId),
  })
}

/** Buscador de clientes con scroll infinito. */
export function useCustomerSearch(search, extra = {}, options = {}) {
  return useInfiniteSearch(
    [CUSTOMERS_KEY],
    customersApi.getAll,
    { search: search || undefined, ...extra },
    { enabled: options.enabled ?? !!search },
  )
}

// ── Ventas por cliente (tarea 250) ────────────────────────────────────────────

export const CUSTOMER_SALES_KEY = 'customer-sales'

/** Compras del cliente (contado + fiado) con scroll infinito. */
export function useCustomerSales(customerId, params = {}, options = {}) {
  return useInfiniteSearch(
    [CUSTOMER_SALES_KEY, customerId],
    (p) => customersApi.getSales(customerId, p),
    params,
    { enabled: options.enabled ?? !!customerId, pageSize: 20 },
  )
}

/** Total comprado, nº de compras, ticket promedio, frecuencia, última compra y lo que más compra. */
export function useCustomerSummary(customerId, params = {}, options = {}) {
  return useQuery({
    queryKey: [CUSTOMERS_KEY, 'summary', customerId, params],
    queryFn: () => customersApi.getSummary(customerId, params).then((r) => r.data.data),
    enabled: !!customerId,
    placeholderData: (prev) => prev,
    ...options,
  })
}
