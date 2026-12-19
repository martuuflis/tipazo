import { store } from '../app/store.ts'
import { buildFont, type BuiltFont } from './build-font.ts'

/**
 * Genera la fuente en memoria y la carga con FontFace para pintar textos con ella
 * (design/IMPLEMENTACION.md §8). Reutiliza el resultado mientras no cambien los trazos,
 * el espaciado ni el nombre.
 */
let cache: { key: string; family: string; font: BuiltFont; face: FontFace } | null = null
let counter = 0

export async function loadPreviewFont(): Promise<{ family: string; font: BuiltFont }> {
  const { tracking } = store.state
  const familyName = store.fontName
  const key = `${store.revision}|${tracking}`
  if (cache?.key === key) return cache

  const font = buildFont({ glyphs: store.state.glyphs, familyName, tracking })
  const family = `TipazoPreview${++counter}`
  const face = new FontFace(family, font.buffer)
  await face.load()
  document.fonts.add(face)
  if (cache) document.fonts.delete(cache.face)
  cache = { key, family, font, face }
  return cache
}

/** El archivo .otf con el nombre elegido, para descargar o compartir. */
export function currentFontFile(): { file: File; font: BuiltFont } {
  const font = buildFont({ glyphs: store.state.glyphs, familyName: store.fontName, tracking: store.state.tracking })
  const file = new File([font.buffer], font.fileName, { type: 'font/otf' })
  return { file, font }
}

export function debounce<A extends unknown[]>(fn: (...args: A) => void, ms: number) {
  let t: number | undefined
  return (...args: A) => {
    clearTimeout(t)
    t = window.setTimeout(() => fn(...args), ms)
  }
}
