import { CHARS, charByIndex, type CharInfo } from '../app/charset.ts'
import { go } from '../app/router.ts'
import { store, type Point, type Stroke } from '../app/store.ts'
import { CELL_PX, CELL_UNITS, STROKE_PX } from '../font/metrics.ts'
import { strokePolygon } from '../font/outline.ts'
import { h, sheetHoles } from '../ui/dom.ts'
import { polygonToPathData } from '../ui/glyph-svg.ts'
import { openIndexSheet } from './index-sheet.ts'

/** Casillas que hacen falta: margen arriba + 10 (mayúsculas) + 6 (descendentes) + margen abajo. */
const ROWS_NEEDED = 22

type GuideId = 'cap' | 'x' | 'base' | 'desc'
const GUIDES: { id: GuideId; label: string; cells: number }[] = [
  { id: 'cap', label: 'mayúsc', cells: 10 },
  { id: 'x', label: 'x', cells: 6 },
  { id: 'base', label: 'base', cells: 0 },
  { id: 'desc', label: 'descendentes', cells: -6 },
]

/** Guías que se resaltan según el grupo (IMPLEMENTACION.md §5). */
function highlighted(info: CharInfo): Set<GuideId> | 'all-gray' {
  switch (info.group.id) {
    case 'mayusculas':
    case 'numeros':
      return new Set(['cap', 'base'])
    case 'minusculas':
    case 'ligaduras':
      return new Set(['x', 'base', 'desc'])
    default:
      return 'all-gray'
  }
}

export function charLabel(info: CharInfo) {
  return `${info.char} · ${info.group.singular}`
}

/** Siguiente carácter pendiente después de `from`, dando la vuelta; −1 si no queda ninguno. */
function nextPendingAfter(from: number): number {
  for (let k = 1; k <= CHARS.length; k++) {
    const i = (from + k) % CHARS.length
    if (i !== from && !store.isDrawn(CHARS[i].char)) return i
  }
  return -1
}

export function renderDraw(root: HTMLElement, opts: { enter?: boolean } = {}) {
  let info = charByIndex(store.state.current)

  const label = h('div', { class: 'sheet-label mono-label' })
  const undoBtn = h(
    'button',
    { type: 'button', class: 'hand-action' },
    svgIcon('M9 14L4 9l5-5M4 9h11a5 5 0 010 10h-3', 17),
    'deshacer',
  )
  const clearBtn = h('button', { type: 'button', class: 'hand-action' }, svgIcon('M18 6L6 18M6 6l12 12', 15), 'borrar')
  const tools = h('div', { class: 'draw__tools' }, undoBtn, clearBtn)
  const guides = h('div', { class: 'draw__guides', 'aria-hidden': 'true' })
  const canvas = h('canvas', { class: 'draw__canvas' })
  const grid = h('div', { class: 'draw__grid grid-paper', role: 'img' }, guides, canvas, tools)

  const prevBtn = h('button', { type: 'button', class: 'button-secondary draw__prev' })
  const nextBtn = h('button', { type: 'button', class: 'button-primary draw__next' })
  const progress = h('span')
  const indexBtn = h('button', { type: 'button', class: 'link-mono' }, 'índice ▲')
  const footer = h(
    'div',
    { class: 'draw__footer' },
    h('div', { class: 'draw__buttons' }, prevBtn, nextBtn),
    h('div', { class: 'meta-row mono-label' }, progress, indexBtn),
  )

  const sheet = h('section', { class: 'sheet app-sheet draw' }, sheetHoles(), label, grid, footer)
  const screen = h('main', { class: 'screen' }, sheet)
  root.replaceChildren(screen)

  if (opts.enter) {
    grid.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, easing: 'ease-out' })
  }

  // --- Geometría del lienzo ---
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
    const rect = grid.getBoundingClientRect()
    width = rect.width
    height = rect.height
    cell = Math.min(CELL_PX, height / ROWS_NEEDED)
    const rows = Math.floor(height / cell)
    const capRow = Math.max(2, Math.ceil((rows - 16) / 2))
    baseY = (capRow + 10) * cell
    centerX = width / 2
    grid.style.setProperty('--cell', `${cell}px`)

    const dpr = window.devicePixelRatio || 1
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    canvas.style.width = `${width}px`
    canvas.style.height = `${height}px`
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    guides.replaceChildren(
      ...GUIDES.map((g) =>
        h(
          'div',
          { class: `guide guide--${g.id}`, 'data-guide': g.id, style: { top: `${baseY - g.cells * cell}px` } },
          h('span', { class: 'guide__label' }, g.label),
        ),
      ),
    )
    applyGuideHighlight()
    paint()
  }

  function applyGuideHighlight() {
    const hl = highlighted(info)
    guides.classList.toggle('is-all-gray', hl === 'all-gray')
    guides.querySelectorAll<HTMLElement>('.guide').forEach((el) => {
      const id = el.dataset.guide as GuideId
      el.classList.toggle('is-on', hl !== 'all-gray' && hl.has(id))
    })
  }

  // --- Pintado ---
  let live: Stroke | null = null

  function fillStroke(stroke: Stroke, last: boolean) {
    const size = STROKE_PX * (cell / CELL_PX)
    const poly = strokePolygon(stroke.map(toPx), size, last)
    if (poly.length < 3) return
    ctx.fill(new Path2D(polygonToPathData(poly)))
  }

  function paint() {
    ctx.clearRect(0, 0, width, height)
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--color-vermilion').trim() || '#D9472B'
    for (const s of store.strokesOf(info.char)) fillStroke(s, true)
    if (live?.length) fillStroke(live, false)
  }

  // --- Entrada: Pointer Events con rechazo de la palma ---
  let activePointer: number | null = null
  let penDown = false
  let lastPenAt = 0
  let raf = 0
  const schedulePaint = () => {
    if (!raf) raf = requestAnimationFrame(() => ((raf = 0), paint()))
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'pen') penDown = true
    if (e.pointerType === 'touch' && (penDown || performance.now() - lastPenAt < 800)) return
    if (e.pointerType === 'mouse' && e.button !== 0) return
    if (activePointer !== null) return
    e.preventDefault()
    activePointer = e.pointerId
    canvas.setPointerCapture(e.pointerId)
    const r = canvas.getBoundingClientRect()
    live = [toUnits(e.clientX - r.left, e.clientY - r.top)]
    schedulePaint()
  })
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== activePointer || !live) return
    const r = canvas.getBoundingClientRect()
    const events = e.getCoalescedEvents?.() ?? [e]
    for (const ev of events.length ? events : [e]) live.push(toUnits(ev.clientX - r.left, ev.clientY - r.top))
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
  function goTo(index: number, animate = true) {
    store.update({ current: index })
    info = charByIndex(index)
    applyGuideHighlight()
    refresh()
    paint()
    if (animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' })
    }
  }

  nextBtn.addEventListener('click', () => {
    if (!store.isDrawn(info.char)) return
    const next = nextPendingAfter(info.index)
    if (next === -1) go('probar')
    else goTo(next)
  })
  prevBtn.addEventListener('click', () => goTo(info.index - 1))
  indexBtn.addEventListener('click', () =>
    openIndexSheet({
      current: info.index,
      fromDraw: true,
      onPick: (i) => goTo(i),
    }),
  )

  function refresh() {
    const strokes = store.strokesOf(info.char)
    label.textContent = charLabel(info)
    grid.setAttribute('aria-label', `Lienzo para dibujar: ${charLabel(info)}`)
    undoBtn.disabled = !store.canUndo(info.char)
    clearBtn.disabled = strokes.length === 0

    prevBtn.hidden = info.index === 0
    if (info.index > 0) {
      const prev = CHARS[info.index - 1]
      prevBtn.textContent = `◄ ${prev.char}`
      prevBtn.setAttribute('aria-label', `Anterior: ${charLabel(prev)}`)
    }

    const next = nextPendingAfter(info.index)
    const nextLabel = next === -1 ? 'Probar tu fuente' : `Siguiente: ${charLabel(CHARS[next])}`
    nextBtn.replaceChildren(nextLabel, h('span', { 'aria-hidden': 'true' }, '►'))
    nextBtn.disabled = strokes.length === 0

    const group = info.group
    const groupDone = group.chars.filter((c) => store.isDrawn(c)).length
    const pad = (n: number) => String(n).padStart(2, '0')
    progress.textContent = `${group.label} ${pad(groupDone)}/${pad(group.chars.length)} · ${pad(store.drawnCount)}/${CHARS.length} · ${store.progress} %`
  }

  const unsubscribe = store.subscribe(() => {
    refresh()
    paint()
  })
  const ro = new ResizeObserver(() => layout())
  ro.observe(grid)
  refresh()
  layout()

  return () => {
    unsubscribe()
    ro.disconnect()
    cancelAnimationFrame(raf)
  }
}

function svgIcon(d: string, size: number) {
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  svg.setAttribute('width', String(size))
  svg.setAttribute('height', String(size))
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('fill', 'none')
  svg.setAttribute('stroke', 'currentColor')
  svg.setAttribute('stroke-width', '2')
  svg.setAttribute('stroke-linecap', 'round')
  svg.setAttribute('stroke-linejoin', 'round')
  svg.setAttribute('aria-hidden', 'true')
  const path = document.createElementNS(ns, 'path')
  path.setAttribute('d', d)
  svg.append(path)
  return svg
}
