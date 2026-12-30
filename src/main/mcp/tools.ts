import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'

/**
 * Register MCP tools on the in-app server.
 *
 * The later mcp-tools to-do should fill this in. Tools must take explicit
 * paths and call the shared services:
 * - project.service: getProjects, addNewProject, updateProject, deleteProject,
 *   getCompanyFolderList, getCompanyConfigByCompanyFolder, getActiveCompanyCode,
 *   switchCompanyConfig, getFavIconByCompanyFolder, getImageFolderByCompanyFolder
 * - image.service: copyImagesToTemp, checkImagesMatch, fixImageFileNames,
 *   compressImages, convertImages, replaceImages
 * - git.service: getGitStatus, getGitImagePaths, getRepoInfo
 * - setting.service: getSettings, saveSettings, getWindowOpacity, setWindowOpacity
 *
 * Do not call src/main/gui dialog or explorer helpers.
 */
export const registerTools = (server: McpServer): void => {
  // Intentionally empty until the mcp-tools to-do registers the tool list.
  void server
}
