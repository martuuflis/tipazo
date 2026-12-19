/** Imagen para «Compartir»: el nombre escrito con la letra de la persona y «Haz la tuya ►». */
export async function makeShareImage(familyName: string, cssFamily: string, appUrl: string): Promise<File> {
  const W = 1080
  const H = 1080
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!

  // Papel con renglones
  ctx.fillStyle = '#F6F5F2'
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = '#DDD9D3'
  for (let y = 59; y < H; y += 60) ctx.fillRect(60, y, W - 120, 2)

  // Nombre con la fuente, ajustado al ancho
  ctx.fillStyle = '#D9472B'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  let size = 260
  do {
    ctx.font = `${size}px "${cssFamily}"`
    size -= 10
  } while (ctx.measureText(familyName).width > W - 160 && size > 60)
  ctx.fillText(familyName, W / 2, 560)

  ctx.fillStyle = '#3B3632'
  ctx.font = '52px "Reenie Beanie", cursive'
  ctx.save()
  ctx.translate(W - 330, 720)
  ctx.rotate((-5 * Math.PI) / 180)
  ctx.fillText('¡en exclusiva!', 0, 0)
  ctx.restore()

  ctx.textAlign = 'left'
  ctx.font = '500 34px "IBM Plex Mono", monospace'
  ctx.fillStyle = '#D9472B'
  ctx.fillText('HAZ LA TUYA ►', 80, H - 130)
  ctx.font = '28px "IBM Plex Mono", monospace'
  ctx.fillStyle = '#6B645C'
  ctx.fillText(appUrl.replace(/^https?:\/\//, '').replace(/\/$/, ''), 80, H - 80)

  const blob = await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), 'image/png'))
  return new File([blob], 'tipazo.png', { type: 'image/png' })
}
