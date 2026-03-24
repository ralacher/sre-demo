import type { DashboardPayload } from './types.js'

export function createSeedData(): DashboardPayload {
  const now = new Date().toISOString()

  return {
    generatedAt: now,
    services: [
      {
        id: 'checkout-api',
        name: 'Checkout API',
        summary: 'Handles customer checkout and payment orchestration.',
        owner: 'payments-oncall',
        status: 'healthy',
        sliPercentage: 99.96,
        errorBudgetRemaining: 91,
        faultMode: null,
      },
      {
        id: 'inventory-sync',
        name: 'Inventory Sync',
        summary: 'Propagates stock updates from ERP to the storefront.',
        owner: 'supply-chain-sre',
        status: 'healthy',
        sliPercentage: 99.91,
        errorBudgetRemaining: 88,
        faultMode: null,
      },
      {
        id: 'status-web',
        name: 'Status Web',
        summary: 'Publishes the customer-facing health summary.',
        owner: 'edge-platform',
        status: 'healthy',
        sliPercentage: 99.99,
        errorBudgetRemaining: 97,
        faultMode: null,
      },
    ],
    incidents: [
      {
        id: 'baseline-observation',
        serviceId: 'checkout-api',
        serviceName: 'Checkout API',
        title: 'No active incidents',
        summary: 'The environment is stable and ready for a demo fault injection.',
        severity: 'sev3',
        status: 'resolved',
        detectedAt: now,
      },
    ],
  }
}
