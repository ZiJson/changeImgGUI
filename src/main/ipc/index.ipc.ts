import { shell } from 'electron'
import { handle } from '../ipc-handler'
import { selectDirectory, selectFile, selectImageFiles } from '../gui/dialog'
import { revealInFileExplorer } from '../gui/explorer'
import { copyImagesToTemp } from '../services/image.service'
import { getWindowOpacity, setWindowOpacity } from '../services/setting.service'
import { mainWindowRef } from '..'
import { registerProjectIpc } from './project.ipc'
import { registerImageIpc } from './image.ipc'
import { registerGitIpc } from './git.ipc'
import { registerMcpIpc } from './mcp.ipc'
import { IndexChannel } from '../../shared/ipc'
import type { RevealMode } from '../../shared/settings'

const registerIndexIpc = (): void => {
  handle(IndexChannel.selectDirectory, async (_, defaultPath) => {
    return await selectDirectory(defaultPath)
  })
  handle(IndexChannel.selectImages, async (_, defaultPath) => {
    const selectedPaths = await selectImageFiles(defaultPath)

    if (!selectedPaths) return null

    return await copyImagesToTemp(selectedPaths)
  })
  handle(IndexChannel.selectFile, async (_, defaultPath) => {
    return await selectFile(defaultPath)
  })
  handle(IndexChannel.openExternal, async (_, url) => {
    await shell.openExternal(url)
  })
  handle(IndexChannel.revealInFileExplorer, async (_, path, mode: RevealMode = 'select') => {
    return await revealInFileExplorer(path, mode)
  })
  handle(IndexChannel.getWindowOpacity, async () => {
    return await getWindowOpacity()
  })
  handle(IndexChannel.setWindowOpacity, async (_, opacity) => {
    return await setWindowOpacity(opacity)
  })
  handle(IndexChannel.minimizeWindow, () => {
    mainWindowRef?.minimize()
  })
  handle(IndexChannel.toggleMaximizeWindow, () => {
    if (!mainWindowRef) return
    if (mainWindowRef.isMaximized()) mainWindowRef.unmaximize()
    else mainWindowRef.maximize()
  })
  handle(IndexChannel.closeWindow, () => {
    mainWindowRef?.close()
  })
}

export const registerAllIpc = (): void => {
  registerIndexIpc()
  registerProjectIpc()
  registerImageIpc()
  registerGitIpc()
  registerMcpIpc()
}
