import { useAzureMonitor } from '@azure/monitor-opentelemetry'
import pino from 'pino'
import { config } from './config.js'

export const logger = pino({
  level: process.env.LOG_LEVEL ?? 'info',
  base: undefined,
})

export function initializeTelemetry() {
  if (!config.APPINSIGHTS_CONNECTION_STRING) {
    logger.info('Application Insights connection string not configured; telemetry exporter disabled.')
    return
  }

  useAzureMonitor({
    azureMonitorExporterOptions: {
      connectionString: config.APPINSIGHTS_CONNECTION_STRING,
    },
  })
}
