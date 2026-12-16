const files = import.meta.glob('../assets/photos/*', { eager: true, import: 'default' })

export function photo(name) {
  return files['../assets/photos/' + name] || name
}

export async function readPhoto(file, maxSize = 1400) {
  if (!['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.type) || file.size > 10 * 1024 * 1024) {
    throw new Error('Подойдёт JPG, PNG, AVIF или WebP до 10 МБ.')
  }
  const image = new Image()
  const url = URL.createObjectURL(file)
  try {
    image.src = url
    await image.decode()
    const scale = Math.min(1, maxSize / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', 0.82)
  } catch {
    throw new Error('Файл не открылся. Выберите другое изображение.')
  } finally {
    URL.revokeObjectURL(url)
  }
}
