import 'dotenv/config'
import { z } from 'zod'

const configSchema = z.object({
  PORT: z.coerce.number().default(8080),
  NODE_ENV: z.string().default('development'),
  APPINSIGHTS_CONNECTION_STRING: z.string().default(''),
  COSMOS_ENDPOINT: z.string().default(''),
  COSMOS_DATABASE_NAME: z.string().default('sre-demo'),
  COSMOS_CONTAINER_NAME: z.string().default('service-state'),
  CORS_ALLOWED_ORIGIN: z.string().default('http://localhost:5173'),
  ALLOW_INMEMORY_FALLBACK: z
    .string()
    .default('true')
    .transform((value) => value.toLowerCase() === 'true'),
})

export const config = configSchema.parse(process.env)
