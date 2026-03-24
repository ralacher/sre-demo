export interface RuntimeConfig {
  apiBaseUrl: string
  appInsightsConnectionString: string
}

declare global {
  interface Window {
    __SRE_DEMO_CONFIG__?: Partial<RuntimeConfig>
  }
}

let cachedConfig: RuntimeConfig | null = null

function sanitize(value: string | undefined) {
  if (!value || value.startsWith('__PUBLIC_')) {
    return ''
  }

  return value
}

export function getRuntimeConfig(): RuntimeConfig {
  if (cachedConfig) {
    return cachedConfig
  }

  const browserConfig = window.__SRE_DEMO_CONFIG__ ?? {}

  cachedConfig = {
    apiBaseUrl: sanitize(browserConfig.apiBaseUrl) || import.meta.env.VITE_API_BASE_URL || '',
    appInsightsConnectionString:
      sanitize(browserConfig.appInsightsConnectionString) || import.meta.env.VITE_APPINSIGHTS_CONNECTION_STRING || '',
  }

  return cachedConfig
}
