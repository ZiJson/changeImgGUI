export interface AppSettings {
  projects: ProjectInfo[]
  terminal: TerminalConfig
  opacity: number
  mcp: McpSettings
}

export const MIN_WINDOW_OPACITY = 0.45
export const MAX_WINDOW_OPACITY = 1
export const DEFAULT_WINDOW_OPACITY = 0.78

export const DEFAULT_MCP_ENABLED = false
export const DEFAULT_MCP_PORT = 17321
export const MCP_BIND_HOST = '127.0.0.1'
export const MCP_HTTP_PATH = '/mcp'

export type McpSettings = {
  enabled: boolean
  port: number
  token: string
}

export const getMcpUrl = (port: number = DEFAULT_MCP_PORT): string =>
  `http://${MCP_BIND_HOST}:${port}${MCP_HTTP_PATH}`

export type McpConnectionInfo = {
  enabled: boolean
  running: boolean
  host: string
  port: number
  url: string
  token: string
}

export type McpSettingsPatch = Partial<Pick<McpSettings, 'enabled' | 'port'>>

export const getMcpClientConfigSnippet = (url: string, token: string): string =>
  JSON.stringify(
    {
      mcpServers: {
        changeImgGUI: {
          url,
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      }
    },
    null,
    2
  )

export type ProjectInfo = {
  name: string
  path: string
  description: string
  companyListPath?: string
  configPath?: string
  nodeVersion?: string
}

export type CompanyFolder = {
  name: string
  path: string
}

export type CompanyConfig = {
  path: string
  content: string
}

export type TerminalType = 'bash' | 'wsl'

export interface TerminalConfig {
  options: TerminalType[]
  selected: TerminalType
}

export type RevealMode = 'select' | 'open'

export interface RevealOptions {
  path: string
  mode?: RevealMode
}

export type ErrorLog = {
  id: string
  channel: string
  message: string
  stack?: string
  timestamp: number
}
