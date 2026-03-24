export type FaultMode = 'latency' | 'error' | 'dependency'

export interface ServiceRecord {
  id: string
  name: string
  summary: string
  owner: string
  status: 'healthy' | 'degraded' | 'unhealthy'
  sliPercentage: number
  errorBudgetRemaining: number
  faultMode: FaultMode | null
}

export interface IncidentRecord {
  id: string
  serviceId: string
  serviceName: string
  title: string
  summary: string
  severity: 'sev1' | 'sev2' | 'sev3'
  status: 'active' | 'monitoring' | 'resolved'
  detectedAt: string
}

export interface DashboardPayload {
  generatedAt: string
  services: ServiceRecord[]
  incidents: IncidentRecord[]
}
