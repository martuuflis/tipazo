import { CHARS } from '../app/charset.ts'
import { go } from '../app/router.ts'
import { store } from '../app/store.ts'
import { mountIntroAnimation } from '../intro/intro-animation.ts'
import { h, prefersReducedMotion, sheetHeader } from '../ui/dom.ts'
import { confirmSheet } from '../ui/sheet.ts'

const EASE = 'cubic-bezier(.65,0,.35,1)'

/** Intro (design/pantallas/01-intro.html). */
export function renderIntro(root: HTMLElement) {
  const hasProgress = store.hasProgress

  const brand = h('p', { class: 'intro__brand' }, 'Tipazo')
  const title = h('h1', { class: 'intro__title' }, 'Tu letra hecha fuente')
  const lead = h(
    'p',
    { class: 'intro__lead' },
    'Tu letra siempre ha tenido estilo; ahora va a tener tipografía. Dibuja cada carácter y presume de tipazo en cualquier app.',
  )
  const stageBox = h('div', { class: 'intro__stage-box' })
  mountIntroAnimation(stageBox)

  // Con progreso (IMPLEMENTACION.md §3): «Seguir donde lo dejaste» y el enlace «Empezar de cero».
  const resetLink = hasProgress ? h('button', { type: 'button', class: 'link-mono intro__reset' }, 'Empezar de cero') : null
  const meta = h(
    'p',
    { class: 'intro__meta' },
    hasProgress ? h('span', null, `${store.drawnCount}/${CHARS.length} · ${store.progress}%`) : '99 caracteres · 10 MINUTOS',
    resetLink,
  )
  const startBtn = h(
    'button',
    { type: 'button', class: 'btn-primary' },
    hasProgress ? 'Seguir donde lo dejaste ' : 'Empezar a dibujar ',
    h('span', { 'aria-hidden': 'true' }, '►'),
  )
  const actions = h('div', { class: 'intro__actions' }, meta, h('div', { style: { display: 'flex' } }, startBtn))
  const sheet = h('section', { class: 'sheet intro__sheet' }, ...sheetHeader('Letra a letra'), stageBox, actions)
  const footer = h('div', { class: 'intro__footer' }, h('span', null, '© TIPAZO · Todos los derechos reservados'))

  const screen = h('main', { class: 'screen intro' }, brand, title, sheet, lead, footer)
  root.replaceChildren(screen)

  startBtn.addEventListener('click', () => {
    const first = store.firstPending()
    if (first === -1) return go('probar')
    store.update({ current: first })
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

  /** Transición a Dibujar (§3): el texto sube y se desvanece, y la hoja sube hasta arriba. */
  function transitionToDraw() {
    if (prefersReducedMotion()) return go('dibujar')
    startBtn.disabled = true
    const rise = sheet.offsetTop - 24
    const fadeUp: Keyframe[] = [
      { transform: 'translateY(0)', opacity: 1 },
      { transform: 'translateY(-24px)', opacity: 0 },
    ]
    for (const el of [brand, title, lead, footer]) el.animate(fadeUp, { duration: 300, easing: 'ease-in', fill: 'forwards' })
    for (const el of [stageBox, actions]) el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' })
    sheet
      .animate([{ transform: 'translateY(0)' }, { transform: `translateY(-${rise}px)` }], {
        duration: 650,
        delay: 100,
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
