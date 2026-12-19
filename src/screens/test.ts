import { go } from '../app/router.ts'
import { DEFAULT_SAMPLE_TEXT, store } from '../app/store.ts'
import { TRACKING_MAX, TRACKING_MIN } from '../font/metrics.ts'
import { debounce, loadPreviewFont } from '../font/preview.ts'
import { h, sheetHoles } from '../ui/dom.ts'
import { attachKeyboardBar } from '../ui/keyboard-bar.ts'
import { openIndexSheet } from './index-sheet.ts'

/** Probar (pantallas 05, 06 y 07): la frase de prueba escrita con la fuente generada. */
export function renderTest(root: HTMLElement) {
  const textarea = h('textarea', {
    id: 'sample',
    class: 'test__text',
    enterkeyhint: 'done',
    autocapitalize: 'sentences',
    spellcheck: false,
    rows: 6,
  })
  textarea.value = store.state.sampleText || DEFAULT_SAMPLE_TEXT

  const minus = h('button', { type: 'button', class: 'stepper__btn', 'aria-label': 'Juntar' }, '−')
  const plus = h('button', { type: 'button', class: 'stepper__btn', 'aria-label': 'Separar' }, '+')
  const value = h('output', { class: 'stepper__value', 'aria-live': 'polite' })
  const reset = h('button', { type: 'button', class: 'link-mono link-mono--small' }, 'Restablecer')
  const glyphCount = h('span')

  const actions = h(
    'div',
    { class: 'test__actions' },
    h(
      'div',
      { class: 'stepper' },
      h('div', { class: 'stepper__label' }, h('span', { class: 'mono-label mono-label--ink' }, 'Espacio entre letras'), reset),
      minus,
      value,
      plus,
    ),
    h(
      'button',
      { type: 'button', class: 'button-primary', onclick: () => go('descarga') },
      'Descargar .otf',
      h('span', { 'aria-hidden': 'true' }, '↓'),
    ),
    h(
      'div',
      { class: 'meta-row mono-label' },
      h('button', { type: 'button', class: 'link-mono', onclick: () => go('dibujar') }, '◄ Seguir dibujando'),
      glyphCount,
      h(
        'button',
        { type: 'button', class: 'link-mono', onclick: () => openIndexSheet({ current: store.lastDrawn(), fromDraw: false }) },
        'índice',
      ),
    ),
  )

  const ruled = h('div', { class: 'test__ruled' }, h('label', { for: 'sample', class: 'visually-hidden' }, 'Texto de prueba'), textarea)
  const sheet = h(
    'section',
    { class: 'sheet app-sheet test' },
    sheetHoles(),
    h('div', { class: 'sheet-label mono-label' }, 'Tu letra · toca el texto para escribir'),
    ruled,
    actions,
  )
  root.replaceChildren(h('main', { class: 'screen' }, sheet))

  // Escribir: se ocultan las acciones y queda solo «Listo» encima del teclado.
  textarea.addEventListener('focus', () => sheet.classList.add('is-typing'))
  textarea.addEventListener('blur', () => sheet.classList.remove('is-typing'))
  textarea.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      textarea.blur()
    }
  })
  textarea.addEventListener('input', () => store.update({ sampleText: textarea.value }))
  const detachBar = attachKeyboardBar(textarea)

  // Deslizar hacia abajo sobre el texto también cierra el teclado.
  let touchStartY: number | null = null
  ruled.addEventListener('touchstart', (e) => (touchStartY = e.touches[0].clientY), { passive: true })
  ruled.addEventListener(
    'touchmove',
    (e) => {
      if (touchStartY !== null && document.activeElement === textarea && e.touches[0].clientY - touchStartY > 70) {
        touchStartY = null
        textarea.blur()
      }
    },
    { passive: true },
  )

  // Fuente en directo
  let alive = true
  const applyFont = async () => {
    const { family, font } = await loadPreviewFont()
    if (!alive) return
    textarea.style.fontFamily = `"${family}", var(--font-hand)`
    glyphCount.textContent = `${font.glyphCount} glifos`
  }
  const applyFontSoon = debounce(applyFont, 150)

  function setTracking(v: number) {
    const t = Math.max(TRACKING_MIN, Math.min(TRACKING_MAX, v))
    store.update({ tracking: t })
    refresh()
    applyFontSoon()
  }
  minus.addEventListener('click', () => setTracking(store.state.tracking - 1))
  plus.addEventListener('click', () => setTracking(store.state.tracking + 1))
  reset.addEventListener('click', () => setTracking(0))

  function refresh() {
    const t = store.state.tracking
    value.textContent = t > 0 ? `+${t}` : String(t)
    minus.disabled = t <= TRACKING_MIN
    plus.disabled = t >= TRACKING_MAX
    reset.disabled = t === 0
  }
  refresh()
  applyFont()

  return () => {
    alive = false
    detachBar()
  }
}
