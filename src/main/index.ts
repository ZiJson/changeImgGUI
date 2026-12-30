import { app, shell, BrowserWindow, protocol } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { registerAllIpc } from './ipc/index.ipc'
import { checkForUpdates, setupAutoUpdater } from './updater'
import { registerTerminalIPC } from './ipc/terminal.ipc'
import { initializeProjects } from './services/project.service'
import { ensureMcpSettings } from './services/setting.service'
import { isMcpServerRunning, startMcpServerIfEnabled, stopMcpServer } from './mcp'
import { AppChannel } from '../shared/ipc'
import { errorMessage } from './services/service-error'

export let mainWindowRef: BrowserWindow | null = null

function createWindow(): void {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    title: '盤口工具',
    width: 900,
    height: 670,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: '#00000000',
    transparent: true,
    alwaysOnTop: false,
    accentColor: false,
    ...(process.platform === 'darwin'
      ? { titleBarStyle: 'hiddenInset' as const }
      : {
          titleBarStyle: 'hidden' as const,
          titleBarOverlay: {
            color: '#00000000',
            symbolColor: '#f4efe8',
            height: 56
          }
        }),
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  })

  registerTerminalIPC(mainWindow)

  mainWindowRef = mainWindow

  mainWindow.on('ready-to-show', () => {
    mainWindow.setAlwaysOnTop(false)
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

const protocolName = 'local-source'
protocol.registerSchemesAsPrivileged([
  {
    scheme: protocolName,
    privileges: {
      bypassCSP: true,
      supportFetchAPI: true,
      stream: true,
      standard: true,
      secure: true
    }
  }
])

process.on('uncaughtException', (error) => {
  console.log('UNCAUGHT EXCEPTION', error)
})

process.on('unhandledRejection', (reason) => {
  console.log('UNHANDLED REJECTION', reason)
})

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(async () => {
  setupAutoUpdater()
  // Set app user model id for windows
  electronApp.setAppUserModelId('com.electron')

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })
  registerAllIpc()

  try {
    await ensureMcpSettings()
  } catch (error) {
    console.error(errorMessage(error))
  }

  protocol.registerFileProtocol(protocolName, (request, callback) => {
    try {
      const url = new URL(request.url)
      const filePath = url.searchParams.get('path')

      if (!filePath) {
        return callback({ error: -6 }) // FILE_NOT_FOUND
      }

      callback({ path: filePath })
    } catch (error) {
      console.error('Failed to load local image:', error)
      callback({ error: -2 }) // FAILED
    }
  })
  let initializeError: unknown = null

  try {
    await initializeProjects()
  } catch (error) {
    initializeError = error
    console.error(errorMessage(error))
  }

  createWindow()

  try {
    await startMcpServerIfEnabled()
  } catch (error) {
    console.error(errorMessage(error))
  }

  // 等 App 啟動後再檢查更新，並把啟動時的初始化錯誤送進 error log
  setTimeout(() => {
    if (initializeError) {
      mainWindowRef?.webContents.send(AppChannel.errorLog, {
        id: crypto.randomUUID(),
        channel: 'project:initialize',
        message: errorMessage(initializeError),
        stack: initializeError instanceof Error ? initializeError.stack : undefined,
        timestamp: Date.now()
      })
    }

    void checkForUpdates()
  }, 3000)

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

let isClosingMcpServer = false

app.on('before-quit', (event) => {
  if (isClosingMcpServer || !isMcpServerRunning()) return

  event.preventDefault()
  isClosingMcpServer = true

  void stopMcpServer()
    .catch((error) => {
      console.error(errorMessage(error))
    })
    .finally(() => {
      app.quit()
    })
})

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.
