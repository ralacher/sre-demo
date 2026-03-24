# Azure SRE Agent Demo

This repository contains a minimal full-stack application designed to demonstrate how an Azure SRE Agent can detect failures, correlate telemetry, and drive remediation workflows.

## What It Includes

- Public React frontend for the operator dashboard
- Node.js API with anonymous fault injection and remediation endpoints
- Azure Cosmos DB for persistent service and incident state
- End-to-end Application Insights and Log Analytics integration
- Bicep infrastructure and `azd` project wiring for Azure Container Apps
- Managed identity from the API to Cosmos DB

## Demo Flow

1. Open the site anonymously and inspect current service health.
2. Inject latency, API failures, or dependency degradation.
3. Observe failures in the UI and telemetry.
4. Trigger remediation and show service recovery.

## Repository Layout

- `src/frontend` React frontend
- `src/api` Express API
- `infra` Bicep infrastructure
- `docs` setup and demo notes
