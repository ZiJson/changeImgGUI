import { dialog } from 'electron'

const selectedPaths = (result: Electron.OpenDialogReturnValue): string[] | null => {
  if (result.canceled || result.filePaths.length === 0) {
    return null
  }

  return result.filePaths
}

export const selectDirectory = async (defaultPath?: string): Promise<string | null> => {
  const result = await dialog.showOpenDialog({
    ...(defaultPath ? { defaultPath } : {}),
    properties: ['openDirectory']
  })

  return selectedPaths(result)?.[0] ?? null
}

export const selectFile = async (defaultPath?: string): Promise<string | null> => {
  const result = await dialog.showOpenDialog({
    ...(defaultPath ? { defaultPath } : {}),
    properties: ['openFile']
  })

  return selectedPaths(result)?.[0] ?? null
}

export const selectImageFiles = async (defaultPath?: string): Promise<string[] | null> => {
  const result = await dialog.showOpenDialog({
    ...(defaultPath ? { defaultPath } : {}),
    properties: ['openFile', 'multiSelections'],
    filters: [
      {
        name: 'Images',
        extensions: ['png', 'jpg', 'jpeg', 'ico', 'webp', 'svg']
      }
    ]
  })

  return selectedPaths(result)
}
