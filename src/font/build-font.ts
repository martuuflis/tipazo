import opentype from 'opentype.js'
import { CHARS, COMPOSITES } from '../app/charset.ts'
import type { Point, Stroke } from '../app/store.ts'
import {
  ASCENDER,
  CAP_HEIGHT,
  DESCENDER,
  ROUND_CHARS,
  ROUND_SIDE_BEARING,
  SIDE_BEARING,
  STROKE_UNITS,
  TRACKING_STEP,
  UNITS_PER_EM,
  X_HEIGHT,
} from './metrics.ts'
import { boundsOf, glyphContour, smoothClosedPath, transform, type Bounds } from './outline.ts'

export interface BuildOptions {
  glyphs: Record<string, Stroke[]>
  familyName: string
  tracking: number
}

export interface BuiltFont {
  buffer: ArrayBuffer
  familyName: string
  fileName: string
  /** Glifos con dibujo (sin .notdef ni el espacio). */
  glyphCount: number
}

/** Espacio entre una letra y su tilde. */
const MARK_GAP = 40
/** Las tildes de las mayúsculas se reducen al 85 %. */
const UPPER_MARK_SCALE = 0.85

/** Nombre sin espacios ni acentos, para el archivo y el nombre PostScript. */
export function postScriptBase(familyName: string): string {
  const ascii = familyName
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9 ]/g, '')
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join('')
  return (ascii || 'TipazoSans').slice(0, 50)
}

export function fileNameFor(familyName: string) {
  return `${postScriptBase(familyName)}-Regular.otf`
}

function toPath(contours: Point[][]) {
  const path = new opentype.Path()
  const r = (v: number) => Math.round(v)
  for (const c of contours) {
    smoothClosedPath(
      c,
      (x, y) => path.moveTo(r(x), r(y)),
      (cx, cy, x, y) => path.quadraticCurveTo(r(cx), r(cy), r(x), r(y)),
      () => path.close(),
    )
  }
  return path
}

const outlinesOf = (strokes: Stroke[]) => strokes.filter((s) => s.length).map((s) => glyphContour(s, STROKE_UNITS))

/** «ı» sin punto: quita el trazo pequeño por encima de la x o, si no lo hay, el segundo trazo. */
export function dotless(strokes: Stroke[]): Stroke[] {
  if (strokes.length < 2) return strokes
  const boxes = strokes.map((s) => boundsOf([s])!)
  let drop = -1
  let smallest = Infinity
  boxes.forEach((b, i) => {
    const size = Math.hypot(b.xMax - b.xMin, b.yMax - b.yMin)
    if (b.yMin > X_HEIGHT * 0.9 && size < smallest) {
      smallest = size
      drop = i
    }
  })
  if (drop < 0) drop = 1
  return strokes.filter((_, i) => i !== drop)
}

/** Coloca la tilde centrada sobre la caja de la letra base. */
function compose(base: Point[][], mark: Point[][], isUpper: boolean): Point[][] {
  const bb = boundsOf(base)
  const mb = boundsOf(mark)
  if (!bb || !mb) return base
  const scale = isUpper ? UPPER_MARK_SCALE : 1
  const mcx = (mb.xMin + mb.xMax) / 2
  const top = Math.max(bb.yMax, isUpper ? CAP_HEIGHT : X_HEIGHT)
  const cx = (bb.xMin + bb.xMax) / 2
  const placed = transform(mark, ([x, y]) => [cx + (x - mcx) * scale, top + MARK_GAP + (y - mb.yMin) * scale])
  return [...base, ...placed]
}

function glyphName(char: string) {
  const one = (c: string) => `uni${c.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')}`
  return [...char].map(one).join('_')
}

export function buildFont({ glyphs, familyName, tracking }: BuildOptions): BuiltFont {
  const extra = tracking * TRACKING_STEP
  const otGlyphs: InstanceType<typeof opentype.Glyph>[] = []
  const indexOf = new Map<string, number>()
  const advances = new Map<string, number>()

  const addGlyph = (char: string | null, name: string, unicode: number | undefined, contours: Point[][], fixedAdvance?: number) => {
    const bounds: Bounds | null = boundsOf(contours)
    let advanceWidth = fixedAdvance ?? 0
    let placed: Point[][] = []
    if (bounds) {
      const first = char ? [...char][0] : ''
      const last = char ? [...char].at(-1)! : ''
      const lsb = ROUND_CHARS.has(first) ? ROUND_SIDE_BEARING : SIDE_BEARING
      const rsb = ROUND_CHARS.has(last) ? ROUND_SIDE_BEARING : SIDE_BEARING
      placed = transform(contours, ([x, y]) => [x - bounds.xMin + lsb, y])
      advanceWidth = bounds.xMax - bounds.xMin + lsb + rsb
    }
    advanceWidth = Math.max(50, Math.round(advanceWidth + extra))
    if (char) advances.set(char, advanceWidth)
    indexOf.set(name, otGlyphs.length)
    otGlyphs.push(new opentype.Glyph({ name, unicode, advanceWidth, path: toPath(placed) }))
  }

  addGlyph(null, '.notdef', undefined, [], 500)

  const outlines = new Map<string, Point[][]>()
  for (const { char } of CHARS) {
    const strokes = glyphs[char]
    if (!strokes?.length) continue
    const contours = outlinesOf(strokes)
    outlines.set(char, contours)
    const isLigature = [...char].length > 1
    addGlyph(char, glyphName(char), isLigature ? undefined : char.codePointAt(0), contours)
  }

  for (const comp of COMPOSITES) {
    const baseStrokes = glyphs[comp.base]
    const mark = outlines.get(comp.mark)
    if (!baseStrokes?.length || !mark) continue
    const base = comp.base === 'i' ? outlinesOf(dotless(baseStrokes)) : outlines.get(comp.base)!
    const isUpper = comp.base !== comp.base.toLowerCase()
    addGlyph(comp.base, glyphName(comp.char), comp.char.codePointAt(0), compose(base, mark, isUpper))
  }

  // Espacio: el 60 % del avance de la «n».
  const n = advances.get('n')
  addGlyph(null, 'space', 0x20, [], n ? Math.round(n * 0.6) - extra : Math.round(X_HEIGHT * 0.7))
  // Espacio de no separación, igual que el espacio.
  addGlyph(null, 'uni00A0', 0xa0, [], n ? Math.round(n * 0.6) - extra : Math.round(X_HEIGHT * 0.7))

  const psName = postScriptBase(familyName)
  const font = new opentype.Font({
    familyName,
    styleName: 'Regular',
    fullName: `${familyName} Regular`,
    postScriptName: `${psName}-Regular`,
    unitsPerEm: UNITS_PER_EM,
    ascender: ASCENDER,
    descender: DESCENDER,
    weightClass: 400,
    designer: 'Hecha a mano con Tipazo',
    manufacturer: 'Tipazo',
    version: 'Version 1.0',
    description: 'Fuente dibujada a mano con Tipazo',
    glyphs: otGlyphs,
  })

  // Ligaduras obligatorias (feature liga), solo si están la ligadura y sus letras.
  for (const { char } of CHARS) {
    const parts = [...char]
    if (parts.length < 2) continue
    const lig = indexOf.get(glyphName(char))
    const comps = parts.map((p) => indexOf.get(glyphName(p)))
    if (lig === undefined || comps.some((c) => c === undefined)) continue
    for (const script of ['DFLT', 'latn']) font.substitution.add('liga', { sub: comps as number[], by: lig }, script, 'dflt')
  }

  return {
    buffer: font.toArrayBuffer(),
    familyName,
    fileName: `${psName}-Regular.otf`,
    glyphCount: otGlyphs.length - 3,
  }
}
