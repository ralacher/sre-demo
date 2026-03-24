import { ApplicationInsights } from '@microsoft/applicationinsights-web'
import { getRuntimeConfig } from './config.ts'

let appInsights: ApplicationInsights | null = null

export function initializeTelemetry() {
  const connectionString = getRuntimeConfig().appInsightsConnectionString
  if (!connectionString || appInsights) {
    return appInsights
  }

  appInsights = new ApplicationInsights({
    config: {
      connectionString,
      enableAutoRouteTracking: true,
    },
  })

  appInsights.loadAppInsights()
  appInsights.trackPageView()
  return appInsights
}

export function trackEvent(name: string, properties?: Record<string, string | number | boolean>) {
  appInsights?.trackEvent({ name }, properties)
}
