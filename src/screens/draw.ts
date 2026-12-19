import { CHARS, charByIndex, codePointLabel, type CharInfo } from '../app/charset.ts'
import { go } from '../app/router.ts'
import { store, type Point, type Stroke } from '../app/store.ts'
import { CELL_PX, CELL_UNITS, STROKE_PX } from '../font/metrics.ts'
import { strokePolygon } from '../font/outline.ts'
import { h, prefersReducedMotion, sheetHoles } from '../ui/dom.ts'
import { polygonToPathData } from '../ui/glyph-svg.ts'
import { openIndexSheet } from './index-sheet.ts'

/** Guías en casillas desde la base (IMPLEMENTACION.md §5), con las etiquetas de la maqueta. */
const GUIDES = [
  { label: 'mayúsc', cells: 10, base: false },
  { label: 'x', cells: 6, base: false },
  { label: 'base', cells: 0, base: true },
  { label: 'descendentes', cells: -6, base: false },
]
/** Casillas de la maqueta a 390 × 844: 4 por encima de las mayúsculas y 3 por debajo de las descendentes. */
const ROWS_NEEDED = 22

export function charLabel(info: CharInfo) {
  return `${info.char} · ${info.group.singular}`
}

/** Siguiente carácter pendiente después de `from`, dando la vuelta; −1 si no queda ninguno. */
function nextPendingAfter(from: number): number {
  for (let k = 1; k < CHARS.length; k++) {
    const i = (from + k) % CHARS.length
    if (!store.isDrawn(CHARS[i].char)) return i
  }
  return -1
}

/** Dibujar (design/pantallas/02-dibujar-vacio.html y 03-dibujar-con-trazo.html). */
export function renderDraw(root: HTMLElement, opts: { enter?: boolean } = {}) {
  let info = charByIndex(store.state.current)

  const label = h('div', { class: 'sheet-label' })
  const undoBtn = h('button', { type: 'button', class: 'hand-action' }, icon(['M9 14L4 9l5-5', 'M4 9h11a5 5 0 010 10h-3'], 17, true), 'deshacer')
  const clearBtn = h('button', { type: 'button', class: 'hand-action' }, icon(['M18 6L6 18M6 6l12 12'], 15, false), 'borrar')
  const guides = h('div', { class: 'draw__guides', 'aria-hidden': 'true' })
  const canvas = h('canvas', { class: 'draw__canvas' })
  const grid = h(
    'div',
    { class: 'draw__grid', role: 'img' },
    h('div', { class: 'draw__tools' }, undoBtn, clearBtn),
    guides,
    canvas,
  )

  const prevBtn = h('button', { type: 'button', class: 'btn-secondary draw__prev' })
  const nextBtn = h('button', { type: 'button', class: 'btn-primary' })
  const progress = h('span')
  const indexBtn = h('button', { type: 'button', class: 'link-mono' }, 'índice ▲')
  const footer = h(
    'div',
    { class: 'draw__footer' },
    h('div', { class: 'draw__buttons' }, prevBtn, nextBtn),
    h('div', { class: 'meta-row' }, progress, indexBtn),
  )

  const sheet = h('section', { class: 'sheet' }, sheetHoles(), label, grid, footer)
  root.replaceChildren(h('main', { class: 'screen draw' }, sheet))

  if (opts.enter && !prefersReducedMotion()) {
    grid.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, easing: 'ease-out' })
  }

  // --- Geometría: casillas de 26 px (o menos si no caben), guías sobre líneas de la cuadrícula ---
  const ctx = canvas.getContext('2d')!
  let cell = CELL_PX
  let baseY = 0
  let centerX = 0
  let width = 0
  let height = 0

  const toUnits = (px: number, py: number): Point => [
    Math.round(((px - centerX) / cell) * CELL_UNITS * 10) / 10,
    Math.round(((baseY - py) / cell) * CELL_UNITS * 10) / 10,
  ]
  const toPx = ([x, y]: Point): Point => [centerX + (x / CELL_UNITS) * cell, baseY - (y / CELL_UNITS) * cell]

  function layout() {
    width = grid.clientWidth
    height = grid.clientHeight
    cell = Math.min(CELL_PX, height / ROWS_NEEDED)
    const rows = Math.floor(height / cell)
    const capRow = Math.floor((rows - 16) / 2) + 1
    // Las líneas de la cuadrícula caen en k·casilla − 1 px (background-position: -1px).
    const lineY = (row: number) => row * cell - 1
    baseY = lineY(capRow + 10)
    centerX = width / 2
    grid.style.setProperty('--cell', `${cell}px`)

    const dpr = window.devicePixelRatio || 1
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const parts: HTMLElement[] = []
    for (const g of GUIDES) {
      const top = lineY(capRow + 10 - g.cells)
      parts.push(h('div', { class: `guide${g.base ? ' guide--base' : ''}`, style: { top: `${top}px` } }))
    }
    for (const g of GUIDES) {
      const top = lineY(capRow + 10 - g.cells) - 16
      parts.push(h('span', { class: `guide__label${g.base ? ' guide__label--base' : ''}`, style: { top: `${top}px` } }, g.label))
    }
    guides.replaceChildren(...parts)
    paint()
  }

  // --- Pintado del trazo (perfect-freehand, el mismo que se usa para la fuente) ---
  let live: Stroke | null = null
  function fillStroke(stroke: Stroke, last: boolean) {
    const poly = strokePolygon(stroke.map(toPx), STROKE_PX * (cell / CELL_PX), last)
    if (poly.length >= 3) ctx.fill(new Path2D(polygonToPathData(poly)))
  }
  function paint() {
    ctx.clearRect(0, 0, width, height)
    ctx.fillStyle = '#D9472B'
    for (const s of store.strokesOf(info.char)) fillStroke(s, true)
    if (live?.length) fillStroke(live, false)
  }

  // --- Pointer Events con rechazo de la palma ---
  let activePointer: number | null = null
  let penDown = false
  let lastPenAt = 0
  let raf = 0
  const schedulePaint = () => {
    if (!raf) raf = requestAnimationFrame(() => ((raf = 0), paint()))
  }
  const local = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect()
    return toUnits(e.clientX - r.left, e.clientY - r.top)
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'pen') penDown = true
    if (e.pointerType === 'touch' && (penDown || performance.now() - lastPenAt < 800)) return
    if (e.pointerType === 'mouse' && e.button !== 0) return
    if (activePointer !== null) return
    e.preventDefault()
    activePointer = e.pointerId
    canvas.setPointerCapture(e.pointerId)
    live = [local(e)]
    schedulePaint()
  })
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== activePointer || !live) return
    const events = e.getCoalescedEvents?.() ?? []
    for (const ev of events.length ? events : [e]) live.push(local(ev))
    schedulePaint()
  })
  const endStroke = (e: PointerEvent) => {
    if (e.pointerType === 'pen') {
      penDown = false
      lastPenAt = performance.now()
    }
    if (e.pointerId !== activePointer) return
    activePointer = null
    const stroke = live
    live = null
    if (stroke?.length) store.addStroke(info.char, stroke)
    else paint()
  }
  canvas.addEventListener('pointerup', endStroke)
  canvas.addEventListener('pointercancel', endStroke)

  undoBtn.addEventListener('click', () => store.undo(info.char))
  clearBtn.addEventListener('click', () => store.clear(info.char))

  // --- Navegación ---
  function goTo(index: number) {
    store.update({ current: index })
    info = charByIndex(index)
    refresh()
    paint()
    if (!prefersReducedMotion()) canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' })
  }

  nextBtn.addEventListener('click', () => {
    if (!store.isDrawn(info.char)) return
    const next = nextPendingAfter(info.index)
    if (next === -1) go('probar')
    else goTo(next)
  })
  prevBtn.addEventListener('click', () => goTo(info.index - 1))
  indexBtn.addEventListener('click', () => {
    // Con el índice abierto, la etiqueta lleva también el código (maqueta 04).
    label.textContent = `${charLabel(info)} · ${codePointLabel(info.char)}`
    openIndexSheet({ current: info.index, onPick: goTo, onClose: refresh })
  })

  function refresh() {
    const strokes = store.strokesOf(info.char)
    label.textContent = charLabel(info)
    grid.setAttribute('aria-label', `Lienzo para dibujar: ${charLabel(info)}`)
    undoBtn.disabled = !store.canUndo(info.char)
    clearBtn.disabled = strokes.length === 0

    // «◄ anterior» solo si hay un carácter anterior (no en la A).
    prevBtn.hidden = info.index === 0
    prevBtn.style.display = info.index === 0 ? 'none' : ''
    if (info.index > 0) {
      const prev = CHARS[info.index - 1]
      prevBtn.textContent = `◄ ${prev.char}`
      prevBtn.setAttribute('aria-label', `Anterior: ${charLabel(prev)}`)
    }

    const next = nextPendingAfter(info.index)
    const text = next === -1 ? 'Probar tu fuente' : `Siguiente: ${charLabel(CHARS[next])}`
    nextBtn.replaceChildren(text, h('span', { 'aria-hidden': 'true' }, '►'))
    // Desactivado mientras el lienzo esté vacío (§3); el aspecto no cambia, como en la maqueta 02.
    nextBtn.disabled = strokes.length === 0

    const group = info.group
    const groupDone = group.chars.filter((c) => store.isDrawn(c)).length
    const pad = (n: number) => String(n).padStart(2, '0')
    progress.textContent = `${group.label} ${pad(groupDone)}/${pad(group.chars.length)} · ${pad(store.drawnCount)}/${CHARS.length} · ${store.progress}%`
  }

  const unsubscribe = store.subscribe(() => {
    refresh()
    paint()
  })
  const ro = new ResizeObserver(layout)
  ro.observe(grid)
  refresh()
  layout()

  return () => {
    unsubscribe()
    ro.disconnect()
    cancelAnimationFrame(raf)
  }
}

function icon(paths: string[], size: number, join: boolean) {
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  const attrs: Record<string, string> = {
    width: String(size),
    height: String(size),
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': '2',
    'stroke-linecap': 'round',
    'aria-hidden': 'true',
  }
  if (join) attrs['stroke-linejoin'] = 'round'
  for (const [k, v] of Object.entries(attrs)) svg.setAttribute(k, v)
  for (const d of paths) {
    const p = document.createElementNS(ns, 'path')
    p.setAttribute('d', d)
    svg.append(p)
  }
  return svg
}
