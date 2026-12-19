import { INTRO_GLYPHS } from './glyphs.ts'

/**
 * Animación en bucle de la intro (≈29 s):
 * 1. Entra el mazo de cuadrículas desde la derecha.
 * 2. En cada cuadrícula se dibuja una letra de «Tipazo» y la hoja se desliza a la izquierda, como un pósit.
 * 3. Al final se escribe «Tipazo» a máquina sobre renglones, con cursor parpadeante.
 */

const SVG_NS = 'http://www.w3.org/2000/svg'

// Tiempos en segundos
const LOOP = 28.92
const ENTER = 1.0 // entrada del mazo
const SLOT = 3.4 // tiempo por letra (dibujo + pausa + deslizamiento)
const SLIDE = 1.0 // deslizamiento de cada hoja
const STROKE_TIME = 1.71 // tiempo total de dibujo de cada letra
const STROKE_GAP = 0.045 // pausa entre trazos
const TYPE_START = 21.4 // aparece el cursor sobre los renglones
const TYPE_FIRST = 22.32 // primera letra escrita
const TYPE_STEP = 0.22 // intervalo entre letras escritas
const CURSOR_END = 26.42 // desaparece el cursor final

const EASE_SLIDE = 'cubic-bezier(.65,0,.35,1)'
const at = (seconds: number) => seconds / LOOP

function animate(el: Element, keyframes: Keyframe[], easing = 'linear') {
  el.animate(keyframes, { duration: LOOP * 1000, iterations: Infinity, easing })
}

/** Mantiene un valor hasta `from`, interpola hasta `to` y lo conserva hasta el final del bucle. */
function hold<T extends string | number>(prop: string, a: T, b: T, from: number, to: number, easing?: string): Keyframe[] {
  return [
    { offset: 0, [prop]: a },
    { offset: at(from), [prop]: a, ...(easing ? { easing } : {}) },
    { offset: at(to), [prop]: b },
    { offset: 1, [prop]: b },
  ]
}

export function mountIntroAnimation(stage: HTMLElement) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const ruled = document.createElement('div')
  ruled.className = 'intro-ruled'
  ruled.setAttribute('aria-hidden', 'true')
  const line = document.createElement('p')
  ruled.append(line)

  const deck = document.createElement('div')
  deck.className = 'intro-deck'

  const word = INTRO_GLYPHS.map((g) => g.char)
  const cursors: HTMLElement[] = []
  const chars: HTMLElement[] = []
  word.forEach((c) => {
    const k = document.createElement('i')
    k.className = 'intro-cursor'
    const s = document.createElement('span')
    s.textContent = c
    cursors.push(k)
    chars.push(s)
    line.append(k, s)
  })
  const lastCursor = document.createElement('i')
  lastCursor.className = 'intro-cursor'
  cursors.push(lastCursor)
  line.append(lastCursor)

  // Las hojas se apilan: la primera letra queda encima.
  const pages = INTRO_GLYPHS.map((glyph, i) => {
    const page = document.createElement('div')
    page.className = 'intro-page'
    page.style.zIndex = String(INTRO_GLYPHS.length - i)
    page.setAttribute('aria-hidden', 'true')

    const svg = document.createElementNS(SVG_NS, 'svg')
    svg.setAttribute('viewBox', glyph.viewBox)
    const paths = glyph.strokes.map((d) => {
      const path = document.createElementNS(SVG_NS, 'path')
      path.setAttribute('d', d)
      path.setAttribute('pathLength', '1')
      svg.append(path)
      return path
    })
    page.append(svg)
    return { page, paths }
  })
  deck.append(...pages.map((p) => p.page).reverse())

  stage.append(ruled, deck)

  if (reduceMotion) {
    stage.classList.add('is-static')
    return
  }

  animate(deck, hold('transform', 'translateX(112%)', 'translateX(0)', 0, ENTER, EASE_SLIDE))

  pages.forEach(({ page, paths }, i) => {
    const start = ENTER + i * SLOT
    const strokeTime = (STROKE_TIME - STROKE_GAP * (paths.length - 1)) / paths.length
    paths.forEach((path, j) => {
      const from = start + j * (strokeTime + STROKE_GAP)
      animate(path, hold('strokeDashoffset', 1, 0, from, from + strokeTime, 'ease-in-out'))
    })
    const slideFrom = start + SLOT - SLIDE
    animate(page, hold('transform', 'translateX(0)', 'translateX(-112%)', slideFrom, slideFrom + SLIDE, EASE_SLIDE))
  })

  // Escritura a máquina
  chars.forEach((char, i) => {
    const appear = TYPE_FIRST + i * TYPE_STEP
    animate(char, [
      { offset: 0, color: 'var(--color-vermilion)' },
      { offset: at(ENTER), color: 'transparent' },
      { offset: at(appear), color: 'transparent' },
      { offset: at(appear), color: 'var(--color-vermilion)' },
      { offset: 1, color: 'var(--color-vermilion)' },
    ])
  })
  cursors.forEach((cursor, i) => {
    const from = i === 0 ? TYPE_START : TYPE_FIRST + (i - 1) * TYPE_STEP
    const to = i < chars.length ? TYPE_FIRST + i * TYPE_STEP : CURSOR_END
    animate(cursor, [
      { offset: 0, visibility: 'hidden' },
      { offset: at(from), visibility: 'hidden' },
      { offset: at(from), visibility: 'visible' },
      { offset: at(to), visibility: 'visible' },
      { offset: at(to), visibility: 'hidden' },
      { offset: 1, visibility: 'hidden' },
    ])
  })
}
