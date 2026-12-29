import {
  mcpConnectionQueryOptions,
  mcpSettingsFilePathQueryOptions,
  queryKeys,
  terminalConfigQueryOptions,
  windowOpacityQueryOptions
} from '@renderer/lib/queries'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { McpConnectionInfo, TerminalConfig, TerminalType } from 'src/shared/settings'

export const applyWindowOpacity = (opacity: number): void => {
  document.documentElement.style.setProperty('--app-opacity', String(opacity))
}

export const useSetting = () => {
  const queryClient = useQueryClient()
  const { data: terminalConfig, isLoading: isLoadingTerminalConfig } = useQuery(
    terminalConfigQueryOptions
  )
  const { data: windowOpacity, isLoading: isLoadingWindowOpacity } =
    useQuery(windowOpacityQueryOptions)
  const { data: mcpConnection, isLoading: isLoadingMcp } = useQuery(mcpConnectionQueryOptions)
  const { data: mcpSettingsFilePath } = useQuery(mcpSettingsFilePathQueryOptions)
  const { mutateAsync: updateTerminalConfig, isPending: isUpdatingTerminal } = useMutation({
    mutationFn: window.api.terminal.updateTerminalConfig,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.terminal })
    }
  })

  const { mutateAsync: updateWindowOpacity, isPending: isUpdatingWindowOpacity } = useMutation({
    mutationFn: window.api.setWindowOpacity,
    onSuccess: (opacity) => {
      applyWindowOpacity(opacity)
      queryClient.setQueryData(queryKeys.windowOpacity, opacity)
    }
  })

  const applyMcpConnection = (connection: McpConnectionInfo) => {
    queryClient.setQueryData(queryKeys.mcpConnection, connection)
  }

  const { mutateAsync: setMcpEnabled, isPending: isUpdatingMcpEnabled } = useMutation({
    mutationFn: window.api.mcp.setEnabled,
    onSuccess: applyMcpConnection
  })

  const { mutateAsync: updateMcpSettings, isPending: isUpdatingMcpSettings } = useMutation({
    mutationFn: window.api.mcp.updateSettings,
    onSuccess: applyMcpConnection
  })

  const onTerminalChange = async (value: TerminalType) => {
    const newConfig: TerminalConfig = { ...terminalConfig!, selected: value }
    await updateTerminalConfig(newConfig)
  }

  const onOpacityChange = (value: number) => {
    applyWindowOpacity(value)
  }

  const onOpacityCommit = async (value: number) => {
    await updateWindowOpacity(value)
  }

  const onMcpEnabledChange = async (enabled: boolean) => {
    await setMcpEnabled(enabled)
  }

  const onMcpPortCommit = async (port: number) => {
    await updateMcpSettings({ port })
  }

  return {
    terminalConfig,
    isLoadingTerminalConfig,
    isUpdatingTerminal,
    onTerminalChange,
    windowOpacity,
    isLoadingWindowOpacity,
    isUpdatingWindowOpacity,
    onOpacityChange,
    onOpacityCommit,
    mcpConnection,
    mcpSettingsFilePath,
    isLoadingMcp,
    isUpdatingMcp: isUpdatingMcpEnabled || isUpdatingMcpSettings,
    onMcpEnabledChange,
    onMcpPortCommit
  }
}
