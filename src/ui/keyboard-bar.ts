import { h } from './dom.ts'

/**
 * Mientras un campo tiene el foco: marca la pantalla con `is-typing`, mide el teclado del sistema
 * (visualViewport) en la variable CSS --kb y muestra la barra fina con «Listo» encima (06, 09, 10).
 */
export function attachKeyboardBar(screen: HTMLElement, field: HTMLInputElement | HTMLTextAreaElement, onDone?: () => void) {
  const app = document.querySelector<HTMLElement>('#app')!
  const done = h('button', { type: 'button', class: 'keyboard-bar__done' }, 'Listo')
  // Que pulsar «Listo» no quite el foco antes de tiempo en iOS.
  done.addEventListener('pointerdown', (e) => e.preventDefault())
  done.addEventListener('click', () => field.blur())
  const bar = h('div', { class: 'keyboard-bar' }, done)
  screen.append(bar)

  const measure = () => {
    const vv = window.visualViewport
    if (!vv) return
    const kb = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop))
    app.style.setProperty('--kb', `${kb}px`)
  }
  const onFocus = () => {
    screen.classList.add('is-typing')
    measure()
  }
  const onBlur = () => {
    screen.classList.remove('is-typing')
    app.style.setProperty('--kb', '0px')
    onDone?.()
  }
  field.addEventListener('focus', onFocus)
  field.addEventListener('blur', onBlur)
  window.visualViewport?.addEventListener('resize', measure)
  window.visualViewport?.addEventListener('scroll', measure)

  return () => {
    window.visualViewport?.removeEventListener('resize', measure)
    window.visualViewport?.removeEventListener('scroll', measure)
    app.style.setProperty('--kb', '0px')
  }
}
