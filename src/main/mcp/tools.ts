import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import path from 'node:path'
import { z } from 'zod'
import type { CompanyFolder, ProjectInfo } from '../../shared/settings'
import { revealInFileExplorer } from '../gui/explorer'
import * as gitService from '../services/git.service'
import * as imageService from '../services/image.service'
import * as projectService from '../services/project.service'
import { errorMessage } from '../services/service-error'
import { notifyRendererMcpMutation } from './gui-sync'

const pathArg = z.string().min(1)
const imagePairSchema = z.object({
  newPath: pathArg.describe('New image file path'),
  oldPath: pathArg.nullable().describe('Matched project image path, or null if unmatched')
})

const toolSuccess = (data: Record<string, unknown>): CallToolResult => ({
  content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
  structuredContent: data
})

const toolFailure = (error: unknown): CallToolResult => ({
  isError: true,
  content: [{ type: 'text', text: errorMessage(error) }]
})

const runTool = async (action: () => Promise<Record<string, unknown>>): Promise<CallToolResult> => {
  try {
    return toolSuccess(await action())
  } catch (error) {
    return toolFailure(error)
  }
}

const requireProject = async (projectPath: string): Promise<ProjectInfo> => {
  const projects = await projectService.getProjects()
  const project = projects.find((item) => item.path === projectPath)

  if (!project) {
    throw new Error(`Project was not found: ${projectPath}`)
  }

  return project
}

const companyFolderFromPath = (companyFolderPath: string): CompanyFolder => ({
  name: path.basename(companyFolderPath),
  path: companyFolderPath
})

const defaultProjectName = (projectPath: string): string => {
  return projectPath.split(/[\\/]/).filter(Boolean).at(-1) ?? projectPath
}

const pathRewritesFromPairs = (
  input: { newPath: string }[],
  result: { newPath: string }[]
): Record<string, string> | undefined => {
  const pathRewrites: Record<string, string> = {}

  input.forEach((pair, index) => {
    const nextPath = result[index]?.newPath
    if (nextPath && nextPath !== pair.newPath) {
      pathRewrites[pair.newPath] = nextPath
    }
  })

  return Object.keys(pathRewrites).length > 0 ? pathRewrites : undefined
}

/**
 * Register MCP tools on the in-app server.
 *
 * Tools take explicit paths and call the shared services. They must not call
 * src/main/gui dialog helpers.
 */
export const registerTools = (server: McpServer): void => {
  server.registerTool(
    'list_projects',
    {
      title: 'List projects',
      description: 'List saved web projects.',
      annotations: { readOnlyHint: true }
    },
    async () =>
      runTool(async () => ({
        projects: await projectService.getProjects()
      }))
  )

  server.registerTool(
    'add_project',
    {
      title: 'Add project',
      description:
        'Add a saved project from an explicit folder path. Does not open a system dialog. Discovers config and companyList paths when present.',
      inputSchema: {
        path: pathArg.describe('Project folder path'),
        name: z.string().optional().describe('Project display name. Defaults to the folder name.'),
        description: z.string().optional().describe('Optional project description')
      }
    },
    async ({ path: projectPath, name, description }) =>
      runTool(async () => {
        const project: ProjectInfo = {
          name: name?.trim() || defaultProjectName(projectPath),
          path: projectPath,
          description: description ?? ''
        }

        await projectService.addNewProject(project)
        notifyRendererMcpMutation({ kind: 'projects' })
        return { project: await requireProject(projectPath) }
      })
  )

  server.registerTool(
    'update_project',
    {
      title: 'Update project',
      description:
        'Update a saved project identified by its folder path. Omitted fields keep their current values.',
      inputSchema: {
        path: pathArg.describe('Existing project folder path'),
        name: z.string().optional().describe('Updated project display name'),
        description: z.string().optional().describe('Updated project description'),
        companyListPath: pathArg.optional().describe('Updated companyList folder path'),
        configPath: pathArg.optional().describe('Updated company config file path'),
        nodeVersion: z
          .string()
          .optional()
          .describe('Node version saved in the project settings, such as 16 or 18.20.8')
      }
    },
    async ({ path: projectPath, name, description, companyListPath, configPath, nodeVersion }) =>
      runTool(async () => {
        const current = await requireProject(projectPath)
        const project: ProjectInfo = {
          ...current,
          ...(name !== undefined ? { name: name.trim() || current.name } : {}),
          ...(description !== undefined ? { description } : {}),
          ...(companyListPath !== undefined ? { companyListPath } : {}),
          ...(configPath !== undefined ? { configPath } : {}),
          ...(nodeVersion !== undefined ? { nodeVersion: nodeVersion.trim() || undefined } : {})
        }

        await projectService.updateProject(project)
        notifyRendererMcpMutation({ kind: 'projects' })
        return { project: await requireProject(projectPath) }
      })
  )

  server.registerTool(
    'delete_project',
    {
      title: 'Delete project',
      description:
        'Remove a saved project by its folder path. Project files on disk are left in place.',
      inputSchema: {
        path: pathArg.describe('Project folder path')
      },
      annotations: { destructiveHint: true }
    },
    async ({ path: projectPath }) =>
      runTool(async () => {
        const project = await requireProject(projectPath)
        await projectService.deleteProject(project)
        notifyRendererMcpMutation({ kind: 'projects' })
        return { deleted: true, path: projectPath }
      })
  )

  server.registerTool(
    'list_company_folders',
    {
      title: 'List company folders',
      description: 'List company folders under the saved project companyList path.',
      inputSchema: {
        projectPath: pathArg.describe('Saved project folder path')
      },
      annotations: { readOnlyHint: true }
    },
    async ({ projectPath }) =>
      runTool(async () => {
        const project = await requireProject(projectPath)
        return {
          folders: await projectService.getCompanyFolderList(project)
        }
      })
  )

  server.registerTool(
    'get_company_config',
    {
      title: 'Get company config',
      description: 'Read config.js or index.js from an explicit company folder path.',
      inputSchema: {
        companyFolderPath: pathArg.describe('Company folder path')
      },
      annotations: { readOnlyHint: true }
    },
    async ({ companyFolderPath }) =>
      runTool(async () => ({
        config: await projectService.getCompanyConfigByCompanyFolder(
          companyFolderFromPath(companyFolderPath)
        )
      }))
  )

  server.registerTool(
    'get_active_company_code',
    {
      title: 'Get active company code',
      description: 'Read the active company code from an explicit config file path.',
      inputSchema: {
        configFilePath: pathArg.describe('Project company config file path'),
        companyCodes: z.array(z.string().min(1)).describe('Company codes to match against')
      },
      annotations: { readOnlyHint: true }
    },
    async ({ configFilePath, companyCodes }) =>
      runTool(async () => ({
        companyCode: await projectService.getActiveCompanyCode(configFilePath, companyCodes)
      }))
  )

  server.registerTool(
    'switch_company_config',
    {
      title: 'Switch company config',
      description: 'Switch the active company in an explicit config file path.',
      inputSchema: {
        configFilePath: pathArg.describe('Project company config file path'),
        companyCode: z.string().min(1).describe('Company code to activate')
      }
    },
    async ({ configFilePath, companyCode }) =>
      runTool(async () => {
        await projectService.switchCompanyConfig(configFilePath, companyCode)
        notifyRendererMcpMutation({ kind: 'company-config' })
        return { switched: true, configFilePath, companyCode }
      })
  )

  server.registerTool(
    'get_favicon_path',
    {
      title: 'Get favicon path',
      description: 'Find favicon.ico under an explicit company folder path.',
      inputSchema: {
        companyFolderPath: pathArg.describe('Company folder path')
      },
      annotations: { readOnlyHint: true }
    },
    async ({ companyFolderPath }) =>
      runTool(async () => ({
        path: await projectService.getFavIconByCompanyFolder(
          companyFolderFromPath(companyFolderPath)
        )
      }))
  )

  server.registerTool(
    'get_image_folder',
    {
      title: 'Get image folder',
      description: 'Find the image folder under an explicit company folder path.',
      inputSchema: {
        companyFolderPath: pathArg.describe('Company folder path')
      },
      annotations: { readOnlyHint: true }
    },
    async ({ companyFolderPath }) =>
      runTool(async () => ({
        path: await projectService.getImageFolderByCompanyFolder(
          companyFolderFromPath(companyFolderPath)
        )
      }))
  )

  server.registerTool(
    'check_images_match',
    {
      title: 'Check images match',
      description:
        'Match new image paths against images in an explicit company folder and report check results.',
      inputSchema: {
        companyFolderPath: pathArg.describe('Company folder path'),
        newImagePaths: z.array(pathArg).describe('New image file paths')
      },
      annotations: { readOnlyHint: true }
    },
    async ({ companyFolderPath, newImagePaths }) =>
      runTool(async () => ({
        ...(await imageService.checkImagesMatch({
          companyFolder: companyFolderFromPath(companyFolderPath),
          newImagePaths
        }))
      }))
  )

  server.registerTool(
    'fix_image_file_names',
    {
      title: 'Fix image file names',
      description: 'Rename new image files to match the paired project image names.',
      inputSchema: {
        imagePairs: z.array(imagePairSchema).describe('New and old image path pairs')
      }
    },
    async ({ imagePairs }) =>
      runTool(async () => {
        const result = await imageService.fixImageFileNames(imagePairs)
        notifyRendererMcpMutation({
          kind: 'image-files',
          pathRewrites: pathRewritesFromPairs(imagePairs, result)
        })
        return { imagePairs: result }
      })
  )

  server.registerTool(
    'compress_images',
    {
      title: 'Compress images',
      description: 'Compress new images whose size difference is outside the accepted range.',
      inputSchema: {
        imagePairs: z.array(imagePairSchema).describe('New and old image path pairs')
      }
    },
    async ({ imagePairs }) =>
      runTool(async () => {
        const result = await imageService.compressImages(imagePairs)
        notifyRendererMcpMutation({ kind: 'image-files' })
        return { imagePairs: result }
      })
  )

  server.registerTool(
    'convert_images',
    {
      title: 'Convert images',
      description: 'Convert new images to the paired project image format.',
      inputSchema: {
        imagePairs: z.array(imagePairSchema).describe('New and old image path pairs')
      }
    },
    async ({ imagePairs }) =>
      runTool(async () => {
        const result = await imageService.convertImages(imagePairs)
        notifyRendererMcpMutation({
          kind: 'image-files',
          pathRewrites: pathRewritesFromPairs(imagePairs, result)
        })
        return { imagePairs: result }
      })
  )

  server.registerTool(
    'replace_images',
    {
      title: 'Replace images',
      description: 'Copy new images onto the paired project image paths.',
      inputSchema: {
        imagePairs: z.array(imagePairSchema).describe('New and old image path pairs')
      },
      annotations: { destructiveHint: true }
    },
    async ({ imagePairs }) =>
      runTool(async () => {
        const result = await imageService.replaceImages(imagePairs)
        notifyRendererMcpMutation({ kind: 'git' })
        return { imagePairs: result }
      })
  )

  server.registerTool(
    'get_git_status',
    {
      title: 'Get Git status',
      description: 'Read Git status for an explicit project path.',
      inputSchema: {
        projectPath: pathArg.describe('Project folder path')
      },
      annotations: { readOnlyHint: true }
    },
    async ({ projectPath }) =>
      runTool(async () => ({
        status: await gitService.getGitStatus(projectPath)
      }))
  )

  server.registerTool(
    'get_git_image_paths',
    {
      title: 'Get Git image paths',
      description: 'Compare a current project image with the HEAD version using explicit paths.',
      inputSchema: {
        projectPath: pathArg.describe('Project folder path'),
        relativePath: pathArg.describe('Image path relative to the project')
      },
      annotations: { readOnlyHint: true }
    },
    async ({ projectPath, relativePath }) =>
      runTool(async () => ({
        images: await gitService.getGitImagePaths(projectPath, relativePath)
      }))
  )

  server.registerTool(
    'get_git_repo_info',
    {
      title: 'Get Git repo info',
      description: 'Read the Git repository root for an explicit project path.',
      inputSchema: {
        projectPath: pathArg.describe('Project folder path')
      },
      annotations: { readOnlyHint: true }
    },
    async ({ projectPath }) =>
      runTool(async () => ({
        repo: await gitService.getRepoInfo(projectPath)
      }))
  )

  server.registerTool(
    'switch_to_main_and_pull',
    {
      title: 'Switch to main and pull',
      description:
        'Switch the project to its main branch, either main or master, then pull the latest commits. The working tree must be clean.',
      inputSchema: {
        projectPath: pathArg.describe('Project folder path')
      }
    },
    async ({ projectPath }) =>
      runTool(async () => {
        const result = await gitService.switchToMainAndPull(projectPath)
        notifyRendererMcpMutation({ kind: 'git' })
        return { result }
      })
  )

  server.registerTool(
    'reveal_in_explorer',
    {
      title: 'Reveal in explorer',
      description:
        'Open or reveal an explicit file or folder path with revealInFileExplorer. Use mode open to open a package folder such as dist or build.',
      inputSchema: {
        path: pathArg.describe('File or folder path to reveal'),
        mode: z
          .enum(['select', 'open'])
          .optional()
          .describe('select highlights the path in its parent folder. open opens the folder.')
      }
    },
    async ({ path: targetPath, mode }) =>
      runTool(async () => {
        const revealMode = mode ?? 'open'
        await revealInFileExplorer(targetPath, revealMode)
        return {
          opened: revealMode === 'open',
          path: targetPath,
          mode: revealMode
        }
      })
  )
}
