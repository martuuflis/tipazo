import type { Stroke } from '../app/store.ts'
import { CAP_HEIGHT, DESCENDER } from '../font/metrics.ts'
import { boundsOf, smoothClosedPath, strokePolygon } from '../font/outline.ts'

const SVG_NS = 'http://www.w3.org/2000/svg'

/** Path SVG suave de un polígono (y hacia abajo, en las unidades que se le pasen). */
export function polygonToPathData(poly: [number, number][]): string {
  let d = ''
  const f = (v: number) => v.toFixed(1)
  smoothClosedPath(
    poly,
    (x, y) => (d += `M${f(x)} ${f(y)}`),
    (cx, cy, x, y) => (d += `Q${f(cx)} ${f(cy)} ${f(x)} ${f(y)}`),
    () => (d += 'Z'),
  )
  return d
}

/**
 * Miniatura del dibujo de la persona, a la misma escala para todos los caracteres
 * (de las descendentes a un poco por encima de las mayúsculas), centrada en horizontal.
 */
export function glyphSvg(strokes: Stroke[], strokeSize = 60): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg')
  const top = CAP_HEIGHT + 120
  const bottom = DESCENDER - 40
  const height = top - bottom
  const b = boundsOf(strokes)
  const cx = b ? (b.xMin + b.xMax) / 2 : 0
  const width = Math.max(height * 0.85, b ? b.xMax - b.xMin + strokeSize * 2 : 0)
  svg.setAttribute('viewBox', `${cx - width / 2} ${-top} ${width} ${height}`)
  svg.setAttribute('aria-hidden', 'true')
  svg.classList.add('glyph-svg')
  const path = document.createElementNS(SVG_NS, 'path')
  path.setAttribute(
    'd',
    strokes.map((s) => polygonToPathData(strokePolygon(s, strokeSize).map(([x, y]) => [x, -y]))).join(''),
  )
  svg.append(path)
  return svg
}
