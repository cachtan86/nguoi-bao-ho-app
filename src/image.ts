// Shrinks a photo in the browser before it goes to the AI: faster upload, and text in screenshots stays readable.
const MAX_SIDE = 1280

export type PreparedImage = { mime_type: 'image/jpeg'; data: string; preview: string }

export async function prepareImage(file: File): Promise<PreparedImage> {
  if (!file.type.startsWith('image/')) throw new Error('Mẹ chọn một tấm ảnh nhé.')
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Không mở được ảnh này.'))
      el.src = url
    })
    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(img.naturalWidth * scale)
    canvas.height = Math.round(img.naturalHeight * scale)
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Không xử lý được ảnh.')
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    const preview = canvas.toDataURL('image/jpeg', 0.82)
    return { mime_type: 'image/jpeg', data: preview.slice(preview.indexOf(',') + 1), preview }
  } finally {
    URL.revokeObjectURL(url)
  }
}
