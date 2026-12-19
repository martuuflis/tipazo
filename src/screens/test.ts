import { go } from '../app/router.ts'
import { DEFAULT_SAMPLE_TEXT, store } from '../app/store.ts'
import { TRACKING_MAX, TRACKING_MIN } from '../font/metrics.ts'
import { debounce, loadPreviewFont } from '../font/preview.ts'
import { h, sheetHoles } from '../ui/dom.ts'
import { attachKeyboardBar } from '../ui/keyboard-bar.ts'

/**
 * Probar (design/pantallas/05-probar-entrada.html, 06-probar-escribiendo.html y 07-probar-listo.html).
 * 05: al entrar. 06: escribiendo, con «Listo» encima del teclado. 07: después de «Listo».
 */
export function renderTest(root: HTMLElement) {
  const textarea = h('textarea', {
    id: 't2',
    class: 'test__text',
    enterkeyhint: 'done',
    spellcheck: false,
  })
  textarea.value = store.state.sampleText || DEFAULT_SAMPLE_TEXT

  const minus = h('button', { type: 'button', class: 'stepper__btn', 'aria-label': 'Juntar' }, '−')
  const plus = h('button', { type: 'button', class: 'stepper__btn', 'aria-label': 'Separar' }, '+')
  const value = h('output', { class: 'stepper__value' })
  const reset = h('button', { type: 'button', class: 'stepper__reset' }, 'Restablecer')
  const stepperLabel = h('div', { class: 'stepper__label' }, h('span', { class: 'stepper__title' }, 'Espacio entre letras'))
  const metaRow = h('div', { class: 'meta-row' })

  const actions = h(
    'div',
    { class: 'test__actions' },
    h('div', { class: 'stepper' }, stepperLabel, minus, value, plus),
    h(
      'div',
      { style: { display: 'flex' } },
      h('button', { type: 'button', class: 'btn-primary', onclick: () => go('descarga') }, 'FINALIZAR', h('span', { 'aria-hidden': 'true' }, '->')),
    ),
    metaRow,
  )

  const sheet = h(
    'section',
    { class: 'sheet' },
    sheetHoles(),
    h('div', { class: 'sheet-label' }, 'Tu tipazo · toca el texto para escribir'),
    h(
      'div',
      { class: 'test__ruled' },
      h('label', { for: 't2', class: 'visually-hidden' }, 'Texto de prueba'),
      textarea,
    ),
    actions,
  )
  const screen = h('main', { class: 'screen test' }, sheet)
  root.replaceChildren(screen)

  // 05 → 07: después de escribir aparece «Restablecer» y cambia la línea de enlaces.
  let afterEditing = false
  const glyphCount = h('span', null, '')
  function renderMeta() {
    if (afterEditing) {
      if (!reset.isConnected) stepperLabel.append(reset)
      metaRow.replaceChildren(
        h('button', { type: 'button', class: 'link-mono', onclick: () => go('dibujar') }, '◄ Seguir dibujando'),
      )
    } else {
      metaRow.replaceChildren(
        glyphCount,
        h('button', { type: 'button', class: 'link-mono', onclick: () => go('dibujar') }, '◄ volver a dibujar'),
      )
    }
  }
  renderMeta()

  // Escribir: intro cierra el teclado en vez de saltar de línea.
  textarea.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      textarea.blur()
    }
  })
  textarea.addEventListener('input', () => store.update({ sampleText: textarea.value }))
  const detachBar = attachKeyboardBar(screen, textarea, () => {
    afterEditing = true
    renderMeta()
  })

  // Deslizar hacia abajo sobre el texto también cierra el teclado.
  let touchY: number | null = null
  textarea.addEventListener('touchstart', (e) => (touchY = e.touches[0].clientY), { passive: true })
  textarea.addEventListener(
    'touchmove',
    (e) => {
      if (touchY !== null && document.activeElement === textarea && e.touches[0].clientY - touchY > 70) {
        touchY = null
        textarea.blur()
      }
    },
    { passive: true },
  )

  // Fuente generada en directo (§8)
  let alive = true
  const applyFont = async () => {
    const { family, font } = await loadPreviewFont()
    if (!alive) return
    textarea.style.fontFamily = `"${family}", var(--font-hand)`
    glyphCount.textContent = `${font.glyphCount} glifos`
  }
  const applyFontSoon = debounce(applyFont, 150)

  function setTracking(v: number) {
    store.update({ tracking: Math.max(TRACKING_MIN, Math.min(TRACKING_MAX, v)) })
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
