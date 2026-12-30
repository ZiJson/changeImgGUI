import { handle } from '../ipc-handler'
import * as imageService from '../services/image.service'
import { ImageChannel } from '../../shared/ipc'

export const registerImageIpc = (): void => {
  handle(ImageChannel.checkImagesMatch, async (_, props) => {
    return await imageService.checkImagesMatch(props)
  })
  handle(ImageChannel.fixImageFileNames, async (_, imagePairs) => {
    return await imageService.fixImageFileNames(imagePairs)
  })
  handle(ImageChannel.compressImages, async (_, imagePairs) => {
    return await imageService.compressImages(imagePairs)
  })
  handle(ImageChannel.convertImages, async (_, imagePairs) => {
    return await imageService.convertImages(imagePairs)
  })
  handle(ImageChannel.replaceImages, async (_, imagePairs) => {
    return await imageService.replaceImages(imagePairs)
  })
}
