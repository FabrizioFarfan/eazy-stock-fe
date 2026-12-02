import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { maintenanceApi } from '../services/endpoints/maintenance'

export const MAINT_KEY = 'maintenance'

export function useMaintenanceBoard(options = {}) {
  return useQuery({
    queryKey: [MAINT_KEY, 'board'],
    queryFn: () => maintenanceApi.board().then((r) => r.data.data),
    refetchInterval: 60_000, // el tablero se queda abierto en la oficina: que se mueva solo
    ...options,
  })
}

export function useMaintenanceReports(params, options = {}) {
  return useQuery({
    queryKey: [MAINT_KEY, 'reports', params],
    queryFn: () => maintenanceApi.reports(params).then((r) => r.data.data),
    ...options,
  })
}

export function useMaintenanceReport(id) {
  return useQuery({
    queryKey: [MAINT_KEY, 'report', id],
    queryFn: () => maintenanceApi.report(id).then((r) => r.data.data),
    enabled: !!id,
  })
}

/** Cualquier cambio del módulo refresca tablero, listas y detalle (y la campana). */
export function useMaintenanceAction(fn) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (args) => fn(args).then((r) => r.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [MAINT_KEY] })
      qc.invalidateQueries({ queryKey: ['notifications'] })
    },
  })
}
