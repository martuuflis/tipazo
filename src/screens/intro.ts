import { CHARS } from '../app/charset.ts'
import { go } from '../app/router.ts'
import { store } from '../app/store.ts'
import { mountIntroAnimation } from '../intro/intro-animation.ts'
import { h, prefersReducedMotion, sheetHoles } from '../ui/dom.ts'
import { confirmSheet } from '../ui/sheet.ts'

const EASE = 'cubic-bezier(.65,0,.35,1)'

export function renderIntro(root: HTMLElement) {
  const hasProgress = store.hasProgress
  const header = h(
    'header',
    { class: 'intro__header' },
    h('p', { class: 'intro__brand' }, 'Tipazo'),
    h('h1', { class: 'intro__title' }, 'Tu letra hecha fuente'),
    h(
      'p',
      { class: 'intro__lead' },
      'Tu letra siempre ha tenido estilo; ahora va a tener tipografía. Dibuja cada carácter y presume de tipazo en cualquier app.',
    ),
  )
  const stage = h('div', {
    class: 'intro__stage',
    role: 'img',
    'aria-label': 'Animación: se dibuja Tipazo letra a letra y después se escribe Tipazo con la fuente',
  })
  const meta = h(
    'p',
    { class: 'mono-label intro__meta' },
    hasProgress ? `${store.drawnCount}/${CHARS.length} dibujados · ${store.progress} %` : '99 caracteres · 10 minutos',
  )
  const startBtn = h(
    'button',
    { type: 'button', class: 'button-primary' },
    hasProgress ? 'Seguir donde lo dejaste' : 'Empezar a dibujar',
    h('span', { 'aria-hidden': 'true' }, '►'),
  )
  const resetLink = hasProgress ? h('button', { type: 'button', class: 'link-mono intro__reset' }, 'Empezar de cero') : null
  const footer = h('footer', { class: 'mono-label intro__footer' }, '© Tipazo · Todos los derechos reservados')
  const sheet = h(
    'section',
    { class: 'sheet intro__sheet' },
    sheetHoles(),
    h('div', { class: 'sheet-label mono-label' }, 'Letra a letra'),
    stage,
    h('div', { class: 'intro__actions' }, meta, startBtn, resetLink),
    footer,
  )
  const screen = h('main', { class: 'screen intro' }, header, sheet)
  root.replaceChildren(screen)
  mountIntroAnimation(stage)

  startBtn.addEventListener('click', () => {
    const first = store.firstPending()
    store.update({ current: first === -1 ? store.state.current : first })
    if (first === -1) return go('probar')
    transitionToDraw()
  })

  resetLink?.addEventListener('click', async () => {
    const ok = await confirmSheet({
      title: 'Empezar de cero',
      text: `Se borrarán los ${store.drawnCount} caracteres que llevas dibujados. No se puede deshacer.`,
      confirmLabel: 'Borrar y empezar de cero',
      cancelLabel: 'Seguir con lo que tengo',
    })
    if (ok) {
      store.reset()
      renderIntro(root)
    }
  })

  /** Transición a Dibujar (IMPLEMENTACION.md §3): el texto sube y se va, la hoja sube hasta arriba. */
  function transitionToDraw() {
    if (prefersReducedMotion()) return go('dibujar')
    startBtn.disabled = true
    const rise = Math.max(0, sheet.getBoundingClientRect().top - 24)
    const fade: Keyframe[] = [
      { transform: 'translateY(0)', opacity: 1 },
      { transform: 'translateY(-24px)', opacity: 0 },
    ]
    header.animate(fade, { duration: 300, easing: 'ease-in', fill: 'forwards' })
    footer.animate(fade, { duration: 300, easing: 'ease-in', fill: 'forwards' })
    stage.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' })
    sheet.querySelector('.intro__actions')!.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' })
    sheet
      .animate([{ transform: 'translateY(0)' }, { transform: `translateY(-${rise}px)` }], {
        duration: 650,
        delay: 120,
        easing: EASE,
        fill: 'forwards',
      })
      .finished.then(() => {
        sessionStorage.setItem('tipazo:enter', '1')
        go('dibujar')
      })
  }

  return () => {}
}
