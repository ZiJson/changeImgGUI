import { handle } from '../ipc-handler'
import { McpChannel } from '../../shared/ipc'
import type { McpSettingsPatch } from '../../shared/settings'
import {
  getMcpSettings,
  getSettingsFilePath,
  setMcpEnabled,
  updateMcpSettings
} from '../services/setting.service'
import { getMcpConnectionInfo, syncMcpServerFromSettings } from '../mcp'

const requireBoolean = (value: unknown, name: string): boolean => {
  if (typeof value !== 'boolean') {
    throw new Error(`${name} must be a boolean`)
  }
  return value
}

const requirePort = (value: unknown): number => {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > 65535) {
    throw new Error('MCP port must be an integer between 1 and 65535')
  }
  return value
}

const requirePatch = (patch: unknown): McpSettingsPatch => {
  if (!patch || typeof patch !== 'object') {
    throw new Error('MCP settings patch is required')
  }

  const next: McpSettingsPatch = {}
  const value = patch as McpSettingsPatch

  if ('enabled' in value) {
    next.enabled = requireBoolean(value.enabled, 'MCP enabled')
  }

  if ('port' in value) {
    next.port = requirePort(value.port)
  }

  return next
}

export const registerMcpIpc = (): void => {
  handle(McpChannel.getMcpSettings, async () => {
    return await getMcpSettings()
  })
  handle(McpChannel.getMcpConnectionInfo, async () => {
    return await getMcpConnectionInfo()
  })
  handle(McpChannel.getSettingsFilePath, () => {
    return getSettingsFilePath()
  })
  handle(McpChannel.setMcpEnabled, async (_, enabled) => {
    await setMcpEnabled(requireBoolean(enabled, 'MCP enabled'))
    return await syncMcpServerFromSettings()
  })
  handle(McpChannel.updateMcpSettings, async (_, patch) => {
    const next = requirePatch(patch)
    await updateMcpSettings(next)

    if (next.enabled !== undefined || next.port !== undefined) {
      return await syncMcpServerFromSettings()
    }

    return await getMcpConnectionInfo()
  })
}
