import { getStroke, type StrokeOptions } from 'perfect-freehand'
import type { Point, Stroke } from '../app/store.ts'

/**
 * Convierte trazos (líneas centrales) en contornos con perfect-freehand, sin presión,
 * para mantener un solo peso. Se usa igual para pintar en pantalla y para la fuente.
 */
export function freehandOptions(size: number, last = true): StrokeOptions {
  return {
    size,
    thinning: 0,
    smoothing: 0.6,
    streamline: 0.45,
    simulatePressure: false,
    last,
    start: { cap: true },
    end: { cap: true },
  }
}

export function strokePolygon(stroke: Stroke, size: number, last = true): Point[] {
  return getStroke(stroke, freehandOptions(size, last)) as Point[]
}

/** Douglas–Peucker sobre un polígono cerrado o una polilínea. */
export function simplify(points: Point[], tolerance: number): Point[] {
  if (points.length < 4) return points
  const keep = new Uint8Array(points.length)
  keep[0] = keep[points.length - 1] = 1
  const stack: [number, number][] = [[0, points.length - 1]]
  while (stack.length) {
    const [a, b] = stack.pop()!
    let maxD = 0
    let idx = -1
    const [ax, ay] = points[a]
    const [bx, by] = points[b]
    const len = Math.hypot(bx - ax, by - ay)
    for (let i = a + 1; i < b; i++) {
      const [px, py] = points[i]
      const d = len === 0 ? Math.hypot(px - ax, py - ay) : Math.abs((bx - ax) * (ay - py) - (ax - px) * (by - ay)) / len
      if (d > maxD) {
        maxD = d
        idx = i
      }
    }
    if (maxD > tolerance && idx > 0) {
      keep[idx] = 1
      stack.push([a, idx], [idx, b])
    }
  }
  return points.filter((_, i) => keep[i])
}

function signedArea(poly: Point[]) {
  let a = 0
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i]
    const [x2, y2] = poly[(i + 1) % poly.length]
    a += x1 * y2 - x2 * y1
  }
  return a / 2
}

/**
 * Contorno para la fuente (y hacia arriba), siempre en sentido antihorario para que,
 * con la regla «nonzero», los trazos que se cruzan se sumen sin dejar huecos.
 */
export function glyphContour(stroke: Stroke, size: number): Point[] {
  let poly = simplify(strokePolygon(stroke, size), 0.8)
  if (signedArea(poly) < 0) poly = [...poly].reverse()
  return poly
}

export interface Bounds {
  xMin: number
  xMax: number
  yMin: number
  yMax: number
}

export function boundsOf(contours: Point[][]): Bounds | null {
  let xMin = Infinity
  let xMax = -Infinity
  let yMin = Infinity
  let yMax = -Infinity
  for (const c of contours)
    for (const [x, y] of c) {
      if (x < xMin) xMin = x
      if (x > xMax) xMax = x
      if (y < yMin) yMin = y
      if (y > yMax) yMax = y
    }
  return xMin === Infinity ? null : { xMin, xMax, yMin, yMax }
}

export function transform(contours: Point[][], fn: (p: Point) => Point): Point[][] {
  return contours.map((c) => c.map(fn))
}

/** Recorre un polígono con curvas cuadráticas por los puntos medios (contorno suave). */
export function smoothClosedPath(
  poly: Point[],
  moveTo: (x: number, y: number) => void,
  quadTo: (cx: number, cy: number, x: number, y: number) => void,
  close: () => void,
) {
  const n = poly.length
  if (n < 3) return
  const mid = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  const start = mid(poly[n - 1], poly[0])
  moveTo(start[0], start[1])
  for (let i = 0; i < n; i++) {
    const p = poly[i]
    const m = mid(p, poly[(i + 1) % n])
    quadTo(p[0], p[1], m[0], m[1])
  }
  close()
}
