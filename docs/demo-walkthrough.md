# Demo Walkthrough

## Story

The application models a small service operations console. Customers can see how a simple production issue appears across the user interface, API telemetry, logs, and persisted incident state.

## Recommended Sequence

1. Load the dashboard anonymously.
2. Highlight that the browser experience is anonymous and the API uses managed identity only for Azure resource access.
3. Inject `latency` on `checkout-api`.
4. Show slower API responses and related traces in Application Insights.
5. Inject `error` or `dependency` mode.
6. Show failing requests, exceptions, and degraded service state.
7. Trigger remediation.
8. Show telemetry and data state returning to normal.

## Telemetry To Show

- Browser page views and custom events
- API request, dependency, and exception traces
- Structured logs with correlation IDs
- Cosmos DB dependency calls
- Fault injection and remediation custom events
- Azure Monitor alerts on Container App request bursts and Cosmos DB request/RU spikes
