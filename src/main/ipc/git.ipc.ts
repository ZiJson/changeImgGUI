import { handle } from '../ipc-handler'
import * as gitService from '../services/git.service'
import { GitChannel } from '../../shared/ipc'

export const registerGitIpc = (): void => {
  handle(GitChannel.getGitStatus, async (_, projectPath) => {
    return await gitService.getGitStatus(projectPath)
  })
  handle(GitChannel.getGitImagePaths, async (_, projectPath, relativePath) => {
    return await gitService.getGitImagePaths(projectPath, relativePath)
  })
  handle(GitChannel.getGitRepoInfo, async (_, projectPath) => {
    return await gitService.getRepoInfo(projectPath)
  })
  handle(GitChannel.switchToMainAndPull, async (_, projectPath) => {
    return await gitService.switchToMainAndPull(projectPath)
  })
}
