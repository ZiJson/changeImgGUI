import { queryKeys, terminalConfigQueryOptions, windowOpacityQueryOptions } from '@renderer/lib/queries'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { TerminalConfig, TerminalType } from 'src/shared/settings'

export const applyWindowOpacity = (opacity: number): void => {
  document.documentElement.style.setProperty('--app-opacity', String(opacity))
}

export const useSetting = () => {
  const queryClient = useQueryClient()
  const { data: terminalConfig, isLoading: isLoadingTerminalConfig } = useQuery(
    terminalConfigQueryOptions
  )
  const { data: windowOpacity, isLoading: isLoadingWindowOpacity } = useQuery(
    windowOpacityQueryOptions
  )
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

  return {
    terminalConfig,
    isLoadingTerminalConfig,
    isUpdatingTerminal,
    onTerminalChange,
    windowOpacity,
    isLoadingWindowOpacity,
    isUpdatingWindowOpacity,
    onOpacityChange,
    onOpacityCommit
  }
}
