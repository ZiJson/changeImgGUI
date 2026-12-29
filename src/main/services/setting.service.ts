import { randomBytes } from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import {
  DEFAULT_MCP_ENABLED,
  DEFAULT_MCP_PORT,
  DEFAULT_WINDOW_OPACITY,
  MAX_WINDOW_OPACITY,
  MIN_WINDOW_OPACITY,
  type AppSettings,
  type McpSettings,
  type TerminalConfig
} from '../../shared/settings'
import { app } from 'electron'
import { errorMessage, isEnoent, serviceError } from './service-error'

const settingsPath = path.join(app.getPath('userData'), 'settings.json')

const defaultMcpSettings = (): McpSettings => ({
  enabled: DEFAULT_MCP_ENABLED,
  port: DEFAULT_MCP_PORT,
  token: ''
})

const defaultSettings = (): AppSettings => ({
  projects: [],
  terminal: {
    selected: 'bash',
    options: []
  },
  opacity: DEFAULT_WINDOW_OPACITY,
  mcp: defaultMcpSettings()
})

export const getSettingsFilePath = (): string => settingsPath

export const normalizeOpacity = (value: unknown): number => {
  if (typeof value !== 'number' || !Number.isFinite(value)) return DEFAULT_WINDOW_OPACITY
  return Math.min(MAX_WINDOW_OPACITY, Math.max(MIN_WINDOW_OPACITY, value))
}

export const normalizeMcpPort = (value: unknown): number => {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > 65535) {
    return DEFAULT_MCP_PORT
  }
  return value
}

export const normalizeMcpSettings = (value: unknown): McpSettings => {
  const parsed = value && typeof value === 'object' ? (value as Partial<McpSettings>) : {}
  return {
    enabled: parsed.enabled === true,
    port: normalizeMcpPort(parsed.port),
    token: typeof parsed.token === 'string' ? parsed.token : ''
  }
}

const createMcpToken = (): string => randomBytes(32).toString('hex')

export const getSettings = async (): Promise<AppSettings> => {
  let content: string

  try {
    content = await fs.readFile(settingsPath, 'utf-8')
  } catch (error) {
    if (isEnoent(error)) return defaultSettings()
    throw serviceError(
      `Failed to read settings file: ${settingsPath}. ${errorMessage(error)}`,
      error
    )
  }

  try {
    const parsed = JSON.parse(content) as Partial<AppSettings>
    return {
      ...defaultSettings(),
      ...parsed,
      opacity: normalizeOpacity(parsed.opacity),
      mcp: normalizeMcpSettings(parsed.mcp)
    }
  } catch (error) {
    throw serviceError(`Invalid settings file: ${settingsPath}. ${errorMessage(error)}`, error)
  }
}

export const ensureMcpSettings = async (): Promise<AppSettings> => {
  const settings = await getSettings()
  const mcp = normalizeMcpSettings(settings.mcp)
  const needsToken = mcp.token.length === 0
  const needsPersist =
    needsToken ||
    settings.mcp.enabled !== mcp.enabled ||
    settings.mcp.port !== mcp.port ||
    settings.mcp.token !== mcp.token

  if (needsToken) {
    mcp.token = createMcpToken()
  }

  settings.mcp = mcp

  if (needsPersist || needsToken) {
    await saveSettings(settings)
  }

  return settings
}

export const getMcpSettings = async (): Promise<McpSettings> => {
  const settings = await ensureMcpSettings()
  return settings.mcp
}

export const setMcpEnabled = async (enabled: boolean): Promise<McpSettings> => {
  return await updateMcpSettings({ enabled })
}

export const updateMcpSettings = async (
  patch: Partial<Pick<McpSettings, 'enabled' | 'port'>>
): Promise<McpSettings> => {
  const settings = await ensureMcpSettings()

  if (typeof patch.enabled === 'boolean') {
    settings.mcp.enabled = patch.enabled
  }

  if (patch.port !== undefined) {
    settings.mcp.port = normalizeMcpPort(patch.port)
  }

  await saveSettings(settings)
  return settings.mcp
}

export const getWindowOpacity = async (): Promise<number> => {
  const settings = await getSettings()
  return normalizeOpacity(settings.opacity)
}

export const setWindowOpacity = async (opacity: number): Promise<number> => {
  const settings = await getSettings()
  const next = normalizeOpacity(opacity)
  settings.opacity = next
  await saveSettings(settings)
  return next
}

export const getTerminalConfig = async (): Promise<TerminalConfig> => {
  const settings = await getSettings()
  return settings.terminal
}

export const updateTerminalConfig = async (config: TerminalConfig): Promise<void> => {
  const settings = await getSettings()
  settings.terminal = config
  await saveSettings(settings)
}

export const saveSettings = async (settings: AppSettings): Promise<void> => {
  try {
    await fs.mkdir(path.dirname(settingsPath), {
      recursive: true
    })

    await fs.writeFile(settingsPath, JSON.stringify(settings, null, 2), 'utf-8')
  } catch (error) {
    throw serviceError(
      `Failed to save settings file: ${settingsPath}. ${errorMessage(error)}`,
      error
    )
  }
}
