import fs from 'node:fs/promises'
import path from 'node:path'
import {
  DEFAULT_WINDOW_OPACITY,
  MAX_WINDOW_OPACITY,
  MIN_WINDOW_OPACITY,
  type AppSettings,
  type TerminalConfig
} from '../../shared/settings'
import { app } from 'electron'
import { errorMessage, isEnoent, serviceError } from './service-error'

const settingsPath = path.join(app.getPath('userData'), 'settings.json')

const defaultSettings: AppSettings = {
  projects: [],
  terminal: {
    selected: 'bash',
    options: []
  },
  opacity: DEFAULT_WINDOW_OPACITY
}

export const normalizeOpacity = (value: unknown): number => {
  if (typeof value !== 'number' || !Number.isFinite(value)) return DEFAULT_WINDOW_OPACITY
  return Math.min(MAX_WINDOW_OPACITY, Math.max(MIN_WINDOW_OPACITY, value))
}

export const getSettings = async (): Promise<AppSettings> => {
  let content: string

  try {
    content = await fs.readFile(settingsPath, 'utf-8')
  } catch (error) {
    if (isEnoent(error)) return defaultSettings
    throw serviceError(
      `Failed to read settings file: ${settingsPath}. ${errorMessage(error)}`,
      error
    )
  }

  try {
    const parsed = JSON.parse(content) as Partial<AppSettings>
    return {
      ...defaultSettings,
      ...parsed,
      opacity: normalizeOpacity(parsed.opacity)
    }
  } catch (error) {
    throw serviceError(`Invalid settings file: ${settingsPath}. ${errorMessage(error)}`, error)
  }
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
