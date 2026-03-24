import { CosmosClient, type Container } from '@azure/cosmos'
import { DefaultAzureCredential } from '@azure/identity'
import { config } from './config.js'
import { createSeedData } from './seed.js'
import type { DashboardPayload, FaultMode, IncidentRecord, ServiceRecord } from './types.js'

interface StateDocument {
  id: string
  partitionKey: string
  kind: 'state'
  generatedAt: string
  services: ServiceRecord[]
  incidents: IncidentRecord[]
}

export interface DemoRepository {
  getDashboard(): Promise<DashboardPayload>
  injectFault(serviceId: string, mode: FaultMode): Promise<DashboardPayload>
  remediate(serviceId: string): Promise<DashboardPayload>
}

class InMemoryRepository implements DemoRepository {
  private state = createSeedData()

  async getDashboard() {
    return structuredClone(this.state)
  }

  async injectFault(serviceId: string, mode: FaultMode) {
    this.state = applyFault(this.state, serviceId, mode)
    return structuredClone(this.state)
  }

  async remediate(serviceId: string) {
    this.state = applyRemediation(this.state, serviceId)
    return structuredClone(this.state)
  }
}

class CosmosRepository implements DemoRepository {
  constructor(private readonly container: Container) {}

  async getDashboard() {
    const document = await this.getOrCreateState()
    return toPayload(document)
  }

  async injectFault(serviceId: string, mode: FaultMode) {
    const next = applyFault(toPayload(await this.getOrCreateState()), serviceId, mode)
    await this.upsert(next)
    return next
  }

  async remediate(serviceId: string) {
    const next = applyRemediation(toPayload(await this.getOrCreateState()), serviceId)
    await this.upsert(next)
    return next
  }

  private async getOrCreateState() {
    try {
      const response = await this.container.item('dashboard-state', 'dashboard-state').read<StateDocument>()
      if (response.resource) {
        return response.resource
      }
    } catch {
      // Create below if not found.
    }

    const seed = payloadToDocument(createSeedData())
    await this.container.items.upsert(seed)
    return seed
  }

  private async upsert(payload: DashboardPayload) {
    await this.container.items.upsert(payloadToDocument(payload))
  }
}

function toPayload(document: StateDocument): DashboardPayload {
  return {
    generatedAt: document.generatedAt,
    services: document.services,
    incidents: document.incidents,
  }
}

function payloadToDocument(payload: DashboardPayload): StateDocument {
  return {
    id: 'dashboard-state',
    partitionKey: 'dashboard-state',
    kind: 'state',
    generatedAt: payload.generatedAt,
    services: payload.services,
    incidents: payload.incidents,
  }
}

function updateService(service: ServiceRecord, mode: FaultMode | null): ServiceRecord {
  if (!mode) {
    return {
      ...service,
      status: 'healthy',
      summary: service.name === 'Checkout API'
        ? 'Handles customer checkout and payment orchestration.'
        : service.name === 'Inventory Sync'
          ? 'Propagates stock updates from ERP to the storefront.'
          : 'Publishes the customer-facing health summary.',
      sliPercentage: Math.min(99.99, service.sliPercentage + 2.5),
      errorBudgetRemaining: Math.min(100, service.errorBudgetRemaining + 10),
      faultMode: null,
    }
  }

  const summaries: Record<FaultMode, string> = {
    latency: 'Elevated response times detected across the request path.',
    error: 'Requests are intermittently failing with upstream 503 responses.',
    dependency: 'Dependency failures are preventing state reads from completing.',
  }

  return {
    ...service,
    status: mode === 'dependency' ? 'unhealthy' : 'degraded',
    summary: summaries[mode],
    sliPercentage: Math.max(81, Number((service.sliPercentage - 7.4).toFixed(2))),
    errorBudgetRemaining: Math.max(12, service.errorBudgetRemaining - 24),
    faultMode: mode,
  }
}

function applyFault(state: DashboardPayload, serviceId: string, mode: FaultMode): DashboardPayload {
  const service = state.services.find((entry) => entry.id === serviceId)
  if (!service) {
    throw new Error(`Unknown service '${serviceId}'.`)
  }

  const updatedService = updateService(service, mode)
  const incident = buildIncident(updatedService, mode)

  return {
    generatedAt: new Date().toISOString(),
    services: state.services.map((entry) => (entry.id === serviceId ? updatedService : entry)),
    incidents: [incident, ...state.incidents.filter((entry) => entry.serviceId !== serviceId || entry.status === 'resolved')],
  }
}

function applyRemediation(state: DashboardPayload, serviceId: string): DashboardPayload {
  const service = state.services.find((entry) => entry.id === serviceId)
  if (!service) {
    throw new Error(`Unknown service '${serviceId}'.`)
  }

  const remediatedService = updateService(service, null)
  const now = new Date().toISOString()

  return {
    generatedAt: now,
    services: state.services.map((entry) => (entry.id === serviceId ? remediatedService : entry)),
    incidents: [
      {
        id: `${serviceId}-resolved-${now}`,
        serviceId,
        serviceName: service.name,
        title: `Automated remediation completed for ${service.name}`,
        summary: 'The SRE workflow restored baseline health and returned the service to normal operation.',
        severity: 'sev3',
        status: 'resolved',
        detectedAt: now,
      },
      ...state.incidents
        .filter((entry) => entry.serviceId !== serviceId)
        .map((entry) => entry),
    ],
  }
}

function buildIncident(service: ServiceRecord, mode: FaultMode): IncidentRecord {
  const timestamp = new Date().toISOString()
  const severity = mode === 'dependency' ? 'sev1' : mode === 'error' ? 'sev2' : 'sev3'

  return {
    id: `${service.id}-${mode}-${timestamp}`,
    serviceId: service.id,
    serviceName: service.name,
    title: `${service.name} entered ${service.status} state`,
    summary: service.summary,
    severity,
    status: 'active',
    detectedAt: timestamp,
  }
}

export async function createRepository(): Promise<DemoRepository> {
  if (config.COSMOS_ENDPOINT) {
    const credential = new DefaultAzureCredential()
    const client = new CosmosClient({
      endpoint: config.COSMOS_ENDPOINT,
      aadCredentials: credential,
    })

    const database = client.database(config.COSMOS_DATABASE_NAME)
    const container = database.container(config.COSMOS_CONTAINER_NAME)
    return new CosmosRepository(container)
  }

  if (config.ALLOW_INMEMORY_FALLBACK) {
    return new InMemoryRepository()
  }

  throw new Error('COSMOS_ENDPOINT is required when in-memory fallback is disabled.')
}
