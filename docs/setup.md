# Setup

## Prerequisites

- Azure CLI
- Azure Developer CLI (`azd`)
- Docker
- Node.js 22.12+ recommended for the latest toolchain, though the pinned project dependencies are selected to work on older Node 22 builds too

## azd Environment

Create and configure an environment:

```powershell
azd env new demo
azd env set AZURE_LOCATION swedencentral
```

If you want to target an existing resource group, configure it before provisioning:

```powershell
azd env set AZURE_RESOURCE_GROUP <your-resource-group>
```

## Provision and Deploy

```powershell
azd provision
azd deploy
```

Or run the combined workflow:

```powershell
azd up
```

## Local Development

Run the API:

```powershell
cd src/api
npm install
npm run dev
```

Run the frontend:

```powershell
cd src/frontend
npm install
npm run dev
```

For local Cosmos access with managed identity semantics, deploy the API to Azure Container Apps and let its system-assigned identity access Cosmos DB. Local development falls back to in-memory state unless you explicitly configure a Cosmos endpoint and sign in with Azure CLI.
