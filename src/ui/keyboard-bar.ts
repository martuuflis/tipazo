import { h } from './dom.ts'

/**
 * Barra fina con «Listo» encima del teclado del sistema, mientras un campo tiene el foco.
 * Se coloca con visualViewport para quedar justo encima del teclado en móvil.
 */
export function attachKeyboardBar(field: HTMLInputElement | HTMLTextAreaElement, onDone?: () => void) {
  const bar = h(
    'div',
    { class: 'keyboard-bar', hidden: true },
    h('button', { type: 'button', class: 'keyboard-bar__done', onpointerdown: (e: Event) => e.preventDefault() }, 'Listo'),
  )
  document.body.append(bar)

  const place = () => {
    const vv = window.visualViewport
    const bottom = vv ? window.innerHeight - (vv.height + vv.offsetTop) : 0
    bar.style.bottom = `${Math.max(0, bottom)}px`
  }
  const show = () => {
    bar.hidden = false
    place()
  }
  const hide = () => {
    bar.hidden = true
  }
  bar.querySelector('button')!.addEventListener('click', () => field.blur())
  field.addEventListener('focus', show)
  field.addEventListener('blur', () => {
    hide()
    onDone?.()
  })
  window.visualViewport?.addEventListener('resize', place)
  window.visualViewport?.addEventListener('scroll', place)

  return () => {
    bar.remove()
    window.visualViewport?.removeEventListener('resize', place)
    window.visualViewport?.removeEventListener('scroll', place)
  }
}
