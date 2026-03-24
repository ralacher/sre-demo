import cors from 'cors'
import express, { type NextFunction, type Request, type RequestHandler, type Response } from 'express'
import helmet from 'helmet'
import { z } from 'zod'
import { config } from './config.js'
import { createRepository } from './repository.js'
import { initializeTelemetry, logger } from './telemetry.js'

initializeTelemetry()

const faultSchema = z.object({
  mode: z.enum(['latency', 'error', 'dependency']),
})

const pinoHttpModule = await import('pino-http')
const pinoHttp = (pinoHttpModule.default ?? pinoHttpModule) as unknown as (options: {
  logger: typeof logger
  genReqId: (request: Request, response: Response) => string
}) => RequestHandler
const repository = await createRepository()

const app = express()

app.use(helmet())
app.use(
  cors({
    origin: config.CORS_ALLOWED_ORIGIN.split(',').map((entry) => entry.trim()),
  }),
)
app.use(express.json())
app.use(
  pinoHttp({
    logger,
    genReqId: (request: Request, response: Response) => {
      const headerId = request.headers['x-correlation-id']
      const requestId = typeof headerId === 'string' && headerId ? headerId : crypto.randomUUID()
      response.setHeader('x-correlation-id', requestId)
      return requestId
    },
  }),
)

app.get('/health', (_request, response) => {
  response.json({
    status: 'ok',
    identityMode: config.COSMOS_ENDPOINT ? 'managed-identity' : 'in-memory',
    datastore: config.COSMOS_ENDPOINT ? 'cosmos' : 'memory',
  })
})

app.get('/api/overview', async (_request, response, next) => {
  try {
    response.json(await repository.getDashboard())
  } catch (error) {
    next(error)
  }
})

app.post('/api/services/:serviceId/fault', async (request: Request<{ serviceId: string }>, response: Response, next: NextFunction) => {
  try {
    const payload = faultSchema.parse(request.body)
    const result = await repository.injectFault(request.params.serviceId, payload.mode)
    request.log.info(
      {
        serviceId: request.params.serviceId,
        mode: payload.mode,
      },
      'Fault injected for demo scenario.',
    )
    response.status(202).json(result)
  } catch (error) {
    next(error)
  }
})

app.post('/api/services/:serviceId/remediate', async (request: Request<{ serviceId: string }>, response: Response, next: NextFunction) => {
  try {
    const result = await repository.remediate(request.params.serviceId)
    request.log.info(
      {
        serviceId: request.params.serviceId,
      },
      'Remediation triggered for demo scenario.',
    )
    response.status(202).json(result)
  } catch (error) {
    next(error)
  }
})

// Synthetic endpoints to generate specific telemetry signals for demo purposes.
app.post('/api/signals/api-exception', (_request, _response) => {
  // Throwing here ensures Express routes the error to the error handler,
  // producing an exception trace in Application Insights.
  throw new Error('Synthetic exception for demo')
})

app.use((error: unknown, _request: Request, response: Response, _next: NextFunction) => {
  const message = error instanceof Error ? error.message : 'Unexpected server error.'
  logger.error({ error }, 'Unhandled API error.')
  response.status(500).json({ message })
})

app.listen(config.PORT, () => {
  logger.info({ port: config.PORT }, 'Azure SRE demo API listening.')
})