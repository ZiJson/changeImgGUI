import { timingSafeEqual, randomUUID } from 'node:crypto'
import {
  createServer,
  type IncomingMessage,
  type Server as HttpServer,
  type ServerResponse
} from 'node:http'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import { isInitializeRequest } from '@modelcontextprotocol/sdk/types.js'
import {
  getMcpUrl,
  MCP_BIND_HOST,
  MCP_HTTP_PATH,
  type McpConnectionInfo,
  type McpSettings
} from '../../shared/settings'
import { errorMessage, serviceError } from '../services/service-error'
import { ensureMcpSettings, getMcpSettings } from '../services/setting.service'
import { MCP_SERVER_INSTRUCTIONS } from './instructions'
import { registerTools } from './tools'

const ALLOWED_HOSTNAMES = new Set(['localhost', '127.0.0.1', '[::1]'])
const MAX_SESSIONS = 32

type Session = {
  transport: StreamableHTTPServerTransport
  server: McpServer
}

type RunningServer = {
  httpServer: HttpServer
  settings: McpSettings
  sessions: Map<string, Session>
}

export type { McpConnectionInfo }

let runningServer: RunningServer | null = null
let lifecycleLock: Promise<void> = Promise.resolve()

const withLifecycleLock = async <T>(fn: () => Promise<T>): Promise<T> => {
  const previous = lifecycleLock
  let release: () => void = () => undefined
  lifecycleLock = new Promise<void>((resolve) => {
    release = resolve
  })

  await previous

  try {
    return await fn()
  } finally {
    release()
  }
}

const jsonRpcError = (res: ServerResponse, status: number, code: number, message: string): void => {
  if (res.headersSent) return
  res.writeHead(status, { 'Content-Type': 'application/json' })
  res.end(
    JSON.stringify({
      jsonrpc: '2.0',
      error: { code, message },
      id: null
    })
  )
}

const tokensMatch = (provided: string, expected: string): boolean => {
  const providedBuffer = Buffer.from(provided)
  const expectedBuffer = Buffer.from(expected)
  if (providedBuffer.length !== expectedBuffer.length) return false
  return timingSafeEqual(providedBuffer, expectedBuffer)
}

const readBearerToken = (req: IncomingMessage): string | null => {
  const header = req.headers.authorization
  if (!header) return null
  const match = header.match(/^Bearer\s+(.+)$/i)
  return match?.[1]?.trim() || null
}

const isAllowedHost = (req: IncomingMessage): boolean => {
  const hostHeader = req.headers.host
  if (!hostHeader) return false

  try {
    const hostname = new URL(`http://${hostHeader}`).hostname
    return ALLOWED_HOSTNAMES.has(hostname)
  } catch {
    return false
  }
}

const requestPath = (req: IncomingMessage): string => {
  try {
    return new URL(req.url ?? '/', `http://${MCP_BIND_HOST}`).pathname.replace(/\/+$/, '') || '/'
  } catch {
    return ''
  }
}

const readJsonBody = (req: IncomingMessage): Promise<unknown> => {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []

    req.on('data', (chunk: Buffer | string) => {
      chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk)
    })
    req.on('end', () => {
      if (chunks.length === 0) {
        resolve(undefined)
        return
      }

      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')))
      } catch (error) {
        reject(error)
      }
    })
    req.on('error', reject)
  })
}

const createMcpServer = (): McpServer => {
  const server = new McpServer(
    {
      name: 'changeImgGUI',
      version: '1.2.0'
    },
    {
      instructions: MCP_SERVER_INSTRUCTIONS
    }
  )
  registerTools(server)
  return server
}

const closeSession = async (sessions: Map<string, Session>, sessionId: string): Promise<void> => {
  const session = sessions.get(sessionId)
  if (!session) return

  sessions.delete(sessionId)

  try {
    await session.transport.close()
  } catch (error) {
    console.error('Failed to close MCP transport:', errorMessage(error))
  }

  try {
    await session.server.close()
  } catch (error) {
    console.error('Failed to close MCP server session:', errorMessage(error))
  }
}

const handleMcpRequest = async (
  req: IncomingMessage,
  res: ServerResponse,
  state: RunningServer
): Promise<void> => {
  if (!isAllowedHost(req)) {
    jsonRpcError(res, 403, -32000, 'Invalid Host header')
    return
  }

  const token = readBearerToken(req)
  if (!token || !tokensMatch(token, state.settings.token)) {
    res.writeHead(401, {
      'Content-Type': 'application/json',
      'WWW-Authenticate': 'Bearer'
    })
    res.end(
      JSON.stringify({
        jsonrpc: '2.0',
        error: { code: -32001, message: 'Unauthorized' },
        id: null
      })
    )
    return
  }

  if (requestPath(req) !== MCP_HTTP_PATH) {
    jsonRpcError(res, 404, -32000, 'Not found')
    return
  }

  const method = req.method ?? 'GET'
  const sessionHeader = req.headers['mcp-session-id']
  const sessionId = Array.isArray(sessionHeader) ? sessionHeader[0] : sessionHeader

  try {
    if (method === 'POST') {
      let body: unknown

      try {
        body = await readJsonBody(req)
      } catch {
        jsonRpcError(res, 400, -32700, 'Parse error')
        return
      }

      const existing = sessionId ? state.sessions.get(sessionId) : undefined

      if (existing) {
        await existing.transport.handleRequest(req, res, body)
        return
      }

      if (sessionId) {
        jsonRpcError(res, 404, -32001, 'Session not found')
        return
      }

      if (!isInitializeRequest(body)) {
        jsonRpcError(res, 400, -32000, 'Bad Request: No valid session ID provided')
        return
      }

      if (state.sessions.size >= MAX_SESSIONS) {
        jsonRpcError(res, 503, -32000, 'Too many open sessions')
        return
      }

      const server = createMcpServer()
      const transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: () => randomUUID(),
        onsessioninitialized: (initializedSessionId) => {
          state.sessions.set(initializedSessionId, { transport, server })
        }
      })

      transport.onclose = () => {
        const closedSessionId = transport.sessionId
        if (closedSessionId) {
          void closeSession(state.sessions, closedSessionId)
        }
      }

      await server.connect(transport)
      await transport.handleRequest(req, res, body)
      return
    }

    if (method === 'GET' || method === 'DELETE') {
      if (!sessionId) {
        jsonRpcError(res, 400, -32000, 'Missing session ID')
        return
      }

      const session = state.sessions.get(sessionId)
      if (!session) {
        jsonRpcError(res, 404, -32001, 'Session not found')
        return
      }

      await session.transport.handleRequest(req, res)
      return
    }

    jsonRpcError(res, 405, -32000, 'Method not allowed')
  } catch (error) {
    console.error('MCP request failed:', errorMessage(error))
    jsonRpcError(res, 500, -32603, 'Internal server error')
  }
}

const listen = (httpServer: HttpServer, port: number): Promise<void> => {
  return new Promise((resolve, reject) => {
    const onError = (error: Error): void => {
      httpServer.off('listening', onListening)
      reject(error)
    }
    const onListening = (): void => {
      httpServer.off('error', onError)
      resolve()
    }

    httpServer.once('error', onError)
    httpServer.once('listening', onListening)
    httpServer.listen(port, MCP_BIND_HOST)
  })
}

const closeHttpServer = (httpServer: HttpServer): Promise<void> => {
  return new Promise((resolve, reject) => {
    httpServer.close((error) => {
      if (error) reject(error)
      else resolve()
    })
  })
}

export const isMcpServerRunning = (): boolean => runningServer !== null

export const getMcpConnectionInfo = async (): Promise<McpConnectionInfo> => {
  const settings = runningServer?.settings ?? (await getMcpSettings())
  return {
    enabled: settings.enabled,
    running: runningServer !== null,
    host: MCP_BIND_HOST,
    port: settings.port,
    url: getMcpUrl(settings.port),
    token: settings.token
  }
}

export const startMcpServer = async (): Promise<McpConnectionInfo> => {
  return await withLifecycleLock(async () => {
    const settings = (await ensureMcpSettings()).mcp

    if (!settings.enabled) {
      throw new Error('MCP server is disabled')
    }

    if (runningServer) {
      const sameConfig =
        runningServer.settings.port === settings.port &&
        runningServer.settings.token === settings.token
      if (sameConfig) {
        return await getMcpConnectionInfo()
      }

      await stopMcpServerUnlocked()
    }

    const sessions = new Map<string, Session>()
    const httpServer = createServer((req, res) => {
      void handleMcpRequest(req, res, {
        httpServer,
        settings,
        sessions
      })
    })

    try {
      await listen(httpServer, settings.port)
    } catch (error) {
      httpServer.close()
      throw serviceError(
        `Failed to start MCP server on ${MCP_BIND_HOST}:${settings.port}. ${errorMessage(error)}`,
        error
      )
    }

    runningServer = { httpServer, settings, sessions }
    console.log(`MCP server listening on ${getMcpUrl(settings.port)}`)
    return await getMcpConnectionInfo()
  })
}

const stopMcpServerUnlocked = async (): Promise<void> => {
  if (!runningServer) return

  const current = runningServer
  runningServer = null

  await Promise.all(
    [...current.sessions.keys()].map((sessionId) => closeSession(current.sessions, sessionId))
  )

  try {
    await closeHttpServer(current.httpServer)
  } catch (error) {
    console.error('Failed to close MCP HTTP server:', errorMessage(error))
  }
}

export const stopMcpServer = async (): Promise<void> => {
  await withLifecycleLock(stopMcpServerUnlocked)
}

export const startMcpServerIfEnabled = async (): Promise<McpConnectionInfo | null> => {
  const settings = (await ensureMcpSettings()).mcp
  if (!settings.enabled) return null
  return await startMcpServer()
}

/**
 * Start, stop, or restart the local MCP server from the persisted settings.
 * The later Settings to-do should call this after setMcpEnabled or updateMcpSettings.
 */
export const syncMcpServerFromSettings = async (): Promise<McpConnectionInfo> => {
  const settings = (await ensureMcpSettings()).mcp

  if (!settings.enabled) {
    await stopMcpServer()
    return await getMcpConnectionInfo()
  }

  return await startMcpServer()
}
