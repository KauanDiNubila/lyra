export const PICTURE_SIZE = 256

export function squareCrop(width: number, height: number): { x: number; y: number; size: number } {
  const size = Math.min(width, height)
  return { x: Math.floor((width - size) / 2), y: Math.floor((height - size) / 2), size }
}

export async function resizeToSquareJpeg(file: File): Promise<Blob> {
  const image = await createImageBitmap(file).catch(() => {
    throw new Error('Não foi possível ler essa foto. Escolha outra imagem.')
  })
  const { x, y, size } = squareCrop(image.width, image.height)
  const canvas = document.createElement('canvas')
  canvas.width = PICTURE_SIZE
  canvas.height = PICTURE_SIZE
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Não foi possível preparar a foto neste aparelho.')
  context.drawImage(image, x, y, size, size, 0, 0, PICTURE_SIZE, PICTURE_SIZE)
  image.close()
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Não foi possível preparar a foto neste aparelho.'))),
      'image/jpeg',
      0.85,
    )
  })
}
