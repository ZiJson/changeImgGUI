import { useChangeImgActions } from '@renderer/page/ChangeImg/change-img-store'
import { queryKeys } from '@renderer/lib/queries'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import type { McpGuiSyncEvent } from 'src/shared/ipc'

const COMPANY_QUERY_KEYS = [
  queryKeys.companyFolderListAll,
  queryKeys.favIconAll,
  queryKeys.imageFolderAll,
  queryKeys.companyConfigAll,
  queryKeys.checkImagesAll,
  queryKeys.activeCompanyCodeAll
] as const

export const useMcpGuiSync = (): void => {
  const queryClient = useQueryClient()
  const { remapNewImagePaths } = useChangeImgActions()

  useEffect(() => {
    return window.api.mcp.onGuiSync((event: McpGuiSyncEvent) => {
      switch (event.kind) {
        case 'projects':
          void queryClient.invalidateQueries({ queryKey: queryKeys.projects })
          for (const queryKey of COMPANY_QUERY_KEYS) {
            void queryClient.invalidateQueries({ queryKey })
          }
          return
        case 'company-config':
          void queryClient.invalidateQueries({ queryKey: queryKeys.activeCompanyCodeAll })
          void queryClient.invalidateQueries({ queryKey: queryKeys.companyConfigAll })
          return
        case 'image-files':
          if (event.pathRewrites && Object.keys(event.pathRewrites).length > 0) {
            remapNewImagePaths(event.pathRewrites)
          }
          void queryClient.invalidateQueries({ queryKey: queryKeys.checkImagesAll })
          return
        case 'git':
          void queryClient.invalidateQueries({ queryKey: queryKeys.gitInfoAll })
          void queryClient.invalidateQueries({ queryKey: queryKeys.gitImagePathsAll })
          return
      }
    })
  }, [queryClient, remapNewImagePaths])
}
