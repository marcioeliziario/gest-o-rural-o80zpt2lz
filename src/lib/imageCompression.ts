/**
 * Compressão de imagens no navegador (canvas) — ambiente rural com dados móveis.
 * Redimensiona para no máximo 1600px na maior dimensão e re comprime em JPEG/WebP.
 */

const MAX_DIMENSION = 1600
const TARGET_QUALITY_STEPS = [0.8, 0.65, 0.5, 0.4]
const TARGET_MAX_BYTES = 400 * 1024 // ~400 KB por foto

export interface CompressedImage {
  file: File
  previewUrl: string
}

async function loadBitmap(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(file)
    } catch {
      /* fallback abaixo */
    }
  }
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Não foi possível ler a imagem'))
    }
    img.src = url
  })
}

/**
 * Comprime uma imagem escolhida pelo usuário. PNG com transparência é mantido como PNG
 * (redimensionado); demais formatos viram JPEG/WebP progressivo até caber no alvo.
 */
export async function compressImage(file: File): Promise<CompressedImage> {
  const bitmap = await loadBitmap(file)

  const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height))
  const width = Math.max(1, Math.round(bitmap.width * scale))
  const height = Math.max(1, Math.round(bitmap.height * scale))

  const keepPng = file.type === 'image/png' && file.size < 300 * 1024
  const mime = keepPng ? 'image/png' : 'image/webp'

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Canvas não suportado neste navegador')
  }
  ctx.drawImage(bitmap as ImageBitmap | HTMLImageElement, 0, 0, width, height)

  let blob: Blob | null = null
  for (const quality of keepPng ? [1] : TARGET_QUALITY_STEPS) {
    blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mime, quality))
    if (blob && blob.size <= TARGET_MAX_BYTES) break
  }

  if (!blob) {
    // Navegador sem toBlob (raro): envia o arquivo original.
    bitmapClose(bitmap)
    return { file, previewUrl: URL.createObjectURL(file) }
  }

  // Se a compressão não ajudou (imagem já pequena), mantém o original.
  if (blob.size >= file.size) {
    bitmapClose(bitmap)
    return { file, previewUrl: URL.createObjectURL(file) }
  }

  bitmapClose(bitmap)
  const ext = mime === 'image/png' ? 'png' : 'webp'
  const baseName = (file.name || 'foto').replace(/\.[^.]+$/, '')
  const compressed = new File([blob], `${baseName}.${ext}`, { type: mime })
  return { file: compressed, previewUrl: URL.createObjectURL(compressed) }
}

function bitmapClose(bitmap: ImageBitmap | HTMLImageElement) {
  if ('close' in bitmap && typeof bitmap.close === 'function') {
    bitmap.close()
  }
}

export function revokePreviewUrls(urls: string[]) {
  for (const url of urls) URL.revokeObjectURL(url)
}
