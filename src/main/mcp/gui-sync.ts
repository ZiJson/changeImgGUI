import { BrowserWindow } from 'electron'
import { McpChannel, type McpGuiSyncEvent } from '../../shared/ipc'

export const notifyRendererMcpMutation = (event: McpGuiSyncEvent): void => {
  for (const window of BrowserWindow.getAllWindows()) {
    if (window.isDestroyed()) continue
    window.webContents.send(McpChannel.guiSync, event)
  }
}
