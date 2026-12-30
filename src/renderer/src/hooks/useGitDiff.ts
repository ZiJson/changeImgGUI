import {
  gitImagePathsQueryOptions,
  gitInfoQueryOptions,
  gitRepoQueryOptions,
  queryKeys
} from '@renderer/lib/queries'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ProjectInfo } from 'src/shared/settings'

export const useGitDiff = (project: ProjectInfo | null) => {
  const queryClient = useQueryClient()
  const { data: gitStatus, isLoading: isLoadingGitStatus } = useQuery(gitInfoQueryOptions(project))
  const { data: repoInfo, isLoading: isLoadingRepoInfo } = useQuery(gitRepoQueryOptions(project))
  const { mutateAsync: switchToMainAndPull, isPending: isSwitchingToMain } = useMutation({
    mutationFn: () => window.api.git.switchToMainAndPull(project!.path),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.gitInfoAll })
      void queryClient.invalidateQueries({ queryKey: queryKeys.gitImagePathsAll })
      void queryClient.invalidateQueries({ queryKey: queryKeys.gitRepoAll })
    }
  })

  return {
    gitStatus,
    repoInfo,
    isLoadingGitStatus,
    isLoadingRepoInfo,
    switchToMainAndPull,
    isSwitchingToMain
  }
}

export const useGitImagePaths = (
  project: ProjectInfo | null,
  relativePath: string,
  isInView: boolean
) => {
  return useQuery(gitImagePathsQueryOptions(project, relativePath, isInView))
}
