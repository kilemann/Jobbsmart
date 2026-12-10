/**
 * Krymper et bilde fra kamera/galleri før lagring: maks 1600 px på lengste side (JPEG 80 %)
 * og en miniatyr på 320 px. Et mobilbilde på 4–8 MB blir da rundt 300 kB.
 */
export const MAX_SIZE = 1600
export const THUMB_SIZE = 320

async function decode(file: Blob): Promise<ImageBitmap> {
  // imageOrientation retter opp bilder tatt med telefonen på høykant (EXIF)
  return createImageBitmap(file, { imageOrientation: 'from-image' })
}

function scaleTo(bitmap: ImageBitmap, max: number): Promise<Blob> {
  const ratio = Math.min(1, max / Math.max(bitmap.width, bitmap.height))
  const w = Math.round(bitmap.width * ratio)
  const h = Math.round(bitmap.height * ratio)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas er ikke tilgjengelig')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bitmap, 0, 0, w, h)
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Kunne ikke lagre bildet'))), 'image/jpeg', 0.8),
  )
}

export async function prepareImage(file: Blob): Promise<{ image: Blob; thumb: Blob }> {
  const bitmap = await decode(file)
  try {
    return { image: await scaleTo(bitmap, MAX_SIZE), thumb: await scaleTo(bitmap, THUMB_SIZE) }
  } finally {
    bitmap.close()
  }
}
