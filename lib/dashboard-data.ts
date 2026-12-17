export type EstadoSolicitud =
  | 'nueva'
  | 'pendiente'
  | 'programada'
  | 'en camino'
  | 'iniciado'
  | 'pendiente_confirmacion'
  | 'completada'
  | 'cancelada'
  | 'rechazada'

export const ESTADO_LABEL: Record<EstadoSolicitud, string> = {
  nueva: 'Nueva',
  pendiente: 'Pendiente',
  programada: 'Programada',
  'en camino': 'En camino',
  iniciado: 'Iniciado',
  pendiente_confirmacion: 'Por confirmar',
  completada: 'Completada',
  cancelada: 'Cancelada',
  rechazada: 'Rechazada',
}

export const ESTADO_STYLE: Record<EstadoSolicitud, string> = {
  nueva: 'border-transparent bg-primary/15 text-primary',
  pendiente: 'border-transparent bg-chart-3/20 text-foreground',
  programada: 'border-transparent bg-chart-4/15 text-chart-4',
  'en camino': 'border-transparent bg-primary/15 text-primary',
  iniciado: 'border-transparent bg-amber-500/15 text-amber-600 dark:text-amber-300',
  pendiente_confirmacion: 'border-transparent bg-cyan-500/15 text-cyan-700 dark:text-cyan-300',
  completada: 'border-transparent bg-success/15 text-success',
  cancelada: 'border-transparent bg-secondary text-muted-foreground',
  rechazada: 'border-transparent bg-destructive/15 text-destructive',
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('es-PE', {
    style: 'currency',
    currency: 'PEN',
    maximumFractionDigits: 0,
  }).format(value)
}
