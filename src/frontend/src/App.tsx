import { useEffect, useMemo, useState } from 'react'
import { getRuntimeConfig } from './config.ts'
import { apiRequest } from './lib/api.ts'
import { trackEvent } from './telemetry.ts'
import type { DashboardPayload, FaultMode, IncidentRecord, ServiceRecord } from './types.ts'

const faultModes: Array<{ value: FaultMode; label: string }> = [
  { value: 'latency', label: 'Latency spike' },
  { value: 'error', label: 'Intermittent 503s' },
  { value: 'dependency', label: 'Cosmos dependency issue' },
]

function formatDetectedAt(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function statusTone(status: string) {
  switch (status) {
    case 'healthy':
    case 'resolved':
      return 'good'
    case 'degraded':
    case 'monitoring':
      return 'warn'
    default:
      return 'bad'
  }
}

function App() {
  const config = useMemo(() => getRuntimeConfig(), [])
  const [dashboard, setDashboard] = useState<DashboardPayload | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busyServiceId, setBusyServiceId] = useState<string | null>(null)

  async function loadDashboard() {
    try {
      setError(null)
      const payload = await apiRequest<DashboardPayload>('/api/overview')
      setDashboard(payload)
      trackEvent('dashboard.loaded', {
        incidentCount: payload.incidents.length,
        serviceCount: payload.services.length,
      })
    } catch (loadError) {
      const message = loadError instanceof Error ? loadError.message : 'Failed to load dashboard'
      setError(message)
      trackEvent('dashboard.failed', { message })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadDashboard()

    const timer = window.setInterval(() => {
      void loadDashboard()
    }, 15000)

    return () => window.clearInterval(timer)
  }, [])

  async function withProtectedAction(service: ServiceRecord, faultMode: FaultMode | 'remediate') {
    try {
      setBusyServiceId(service.id)

      if (faultMode === 'remediate') {
        await apiRequest(`/api/services/${service.id}/remediate`, {
          method: 'POST',
        })
      } else {
        await apiRequest(`/api/services/${service.id}/fault`, {
          method: 'POST',
          body: JSON.stringify({
            mode: faultMode,
          }),
        })
      }

      trackEvent('operator.action', {
        action: faultMode,
        serviceId: service.id,
      })
      await loadDashboard()
    } catch (actionError) {
      const message = actionError instanceof Error ? actionError.message : 'Operator action failed'
      setError(message)
      trackEvent('operator.action_failed', {
        message,
        serviceId: service.id,
        action: faultMode,
      })
    } finally {
      setBusyServiceId(null)
    }
  }

  const incidents = dashboard?.incidents ?? []
  const services = dashboard?.services ?? []

  return (
    <main className="shell">
      <section className="hero-panel">
        <div>
          <p className="eyebrow">Azure SRE Agent Demo</p>
          <h1>Detect issues. Correlate telemetry. Trigger remediation.</h1>
          <p className="hero-copy">
            This dashboard is fully anonymous from the browser side. The backend still uses managed identity
            for Azure resource access, so the demo keeps Azure-native service authentication without requiring
            user sign-in or app registrations.
          </p>
        </div>
        <div className="auth-card">
          <p className="auth-label">Identity Model</p>
          <strong>Managed identity only</strong>
          <p>
            Browser interactions are anonymous. The API authenticates to Cosmos DB with its system-assigned
            managed identity inside Azure.
          </p>
        </div>
      </section>

      <section className="summary-grid">
        <article className="summary-card">
          <span>Services</span>
          <strong>{services.length}</strong>
          <small>Tracked resources for the SRE demo</small>
        </article>
        <article className="summary-card">
          <span>Open incidents</span>
          <strong>{incidents.filter((incident) => incident.status !== 'resolved').length}</strong>
          <small>Updated from the API every 15 seconds</small>
        </article>
        <article className="summary-card">
          <span>API endpoint</span>
          <strong>{config.apiBaseUrl}</strong>
          <small>Runtime configuration is injected at container startup</small>
        </article>
      </section>

      {error ? <div className="error-banner">{error}</div> : null}

      <section className="panel-grid">
        <div className="panel">
          <div className="panel-header">
            <div>
              <p className="eyebrow">Service state</p>
              <h2>Operational view</h2>
            </div>
            <button className="ghost-button" onClick={() => void loadDashboard()}>
              Refresh
            </button>
          </div>

          {loading ? <p className="empty-state">Loading dashboard state...</p> : null}

          <div className="service-list">
            {services.map((service) => (
              <article className="service-card" key={service.id}>
                <div className="service-main">
                  <div>
                    <div className={`status-pill ${statusTone(service.status)}`}>{service.status}</div>
                    <h3>{service.name}</h3>
                    <p>{service.summary}</p>
                  </div>
                  <div className="metric-stack">
                    <span>SLI</span>
                    <strong>{service.sliPercentage}%</strong>
                    <small>Error budget: {service.errorBudgetRemaining}%</small>
                  </div>
                </div>

                <div className="fault-meta">
                  <span>Current fault mode</span>
                  <strong>{service.faultMode ?? 'none'}</strong>
                  <span>Owner: {service.owner}</span>
                </div>

                <div className="action-row">
                  {faultModes.map((mode) => (
                    <button
                      key={mode.value}
                      className="ghost-button"
                      disabled={busyServiceId === service.id}
                      onClick={() => void withProtectedAction(service, mode.value)}
                    >
                      {mode.label}
                    </button>
                  ))}
                  <button
                    className="primary-button"
                    disabled={busyServiceId === service.id}
                    onClick={() => void withProtectedAction(service, 'remediate')}
                  >
                    {busyServiceId === service.id ? 'Working...' : 'Remediate'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <div>
              <p className="eyebrow">Incident feed</p>
              <h2>Recent detections</h2>
            </div>
          </div>
          <div className="incident-list">
            {incidents.map((incident: IncidentRecord) => (
              <article className="incident-card" key={incident.id}>
                <div className="incident-topline">
                  <div className={`status-pill ${statusTone(incident.status)}`}>{incident.severity}</div>
                  <span>{formatDetectedAt(incident.detectedAt)}</span>
                </div>
                <h3>{incident.title}</h3>
                <p>{incident.summary}</p>
                <div className="incident-footer">
                  <span>{incident.serviceName}</span>
                  <span>{incident.status}</span>
                </div>
              </article>
            ))}
            {!incidents.length ? <p className="empty-state">No incidents found.</p> : null}
          </div>
        </div>
      </section>
    </main>
  )
}

export default App
