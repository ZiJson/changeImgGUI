import fs from 'node:fs/promises'
import { shell } from 'electron'
import type { RevealMode } from '../../shared/settings'
import { errorMessage, serviceError } from '../services/service-error'

export const revealInFileExplorer = async (targetPath: string, mode: RevealMode = 'select') => {
  try {
    await fs.access(targetPath)
  } catch (error) {
    throw serviceError(`Path not found: ${targetPath}. ${errorMessage(error)}`, error)
  }

  if (mode === 'open') {
    const openError = await shell.openPath(targetPath)

    if (openError) {
      throw new Error(`Failed to open path: ${targetPath}. ${openError}`)
    }
  } else {
    shell.showItemInFolder(targetPath)
  }

  return true
}
