import { h, prefersReducedMotion, sheetHoles } from './dom.ts'

export interface SheetOptions {
  /** Distancia desde arriba a la que empieza la hoja (la franja de arriba deja ver la pantalla). */
  top: number
  /** Nombre accesible del diálogo. */
  label: string
  /** Contenido desplazable, debajo de la fila de agujeros. */
  content: HTMLElement
  /** Pie fijo dentro de la hoja (botón de cierre). */
  footer?: HTMLElement
  onClose?: () => void
}

export interface SheetHandle {
  close: () => void
  element: HTMLElement
}

/**
 * Hoja lisa que sube por encima de la pantalla (IMPLEMENTACION.md §4; maquetas 04, 11 y 12).
 * Se cierra con su botón, tocando la franja de arriba, deslizando hacia abajo o con Esc.
 */
export function openSheet(opts: SheetOptions): SheetHandle {
  const previousFocus = document.activeElement as HTMLElement | null
  const host = document.querySelector<HTMLElement>('#app')!

  const veil = h('button', {
    type: 'button',
    class: 'overlay__veil',
    'aria-label': 'Cerrar',
    style: { height: `${opts.top}px` },
  })
  const grab = h('div', { class: 'overlay__grab' }, sheetHoles())
  const body = h('div', { class: 'overlay__body' }, opts.content)
  const sheet = h(
    'section',
    {
      class: 'overlay__sheet',
      role: 'dialog',
      'aria-modal': 'true',
      'aria-label': opts.label,
      tabindex: '-1',
      style: { top: `${opts.top}px` },
    },
    grab,
    body,
    opts.footer ?? null,
  )
  const layer = h('div', { class: 'overlay' }, veil, sheet)
  const behind = [...host.children] as HTMLElement[]
  host.append(layer)
  behind.forEach((el) => el.setAttribute('inert', ''))

  const reduce = prefersReducedMotion()
  if (!reduce) {
    sheet.animate([{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }], {
      duration: 350,
      easing: 'cubic-bezier(.2,.8,.2,1)',
    })
    veil.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350 })
  }
  sheet.focus({ preventScroll: true })

  // Deslizar hacia abajo (desde los agujeros, o desde el contenido si está arriba del todo).
  let startY = 0
  let dy = 0
  let dragging = false
  const onDown = (e: PointerEvent) => {
    const fromGrab = grab.contains(e.target as Node)
    if (!fromGrab && (body.scrollTop > 0 || (e.target as HTMLElement).closest('button, a, input'))) return
    dragging = true
    startY = e.clientY
    dy = 0
  }
  const onMove = (e: PointerEvent) => {
    if (!dragging) return
    dy = Math.max(0, e.clientY - startY)
    if (dy > 6) sheet.style.transform = `translateY(${dy}px)`
  }
  const onUp = () => {
    if (!dragging) return
    dragging = false
    if (dy > 90) close()
    else sheet.style.transform = ''
  }
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      close()
    }
  }
  sheet.addEventListener('pointerdown', onDown)
  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', onUp)
  window.addEventListener('pointercancel', onUp)
  document.addEventListener('keydown', onKey)
  veil.addEventListener('click', () => close())

  let closed = false
  function close() {
    if (closed) return
    closed = true
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
    window.removeEventListener('pointercancel', onUp)
    document.removeEventListener('keydown', onKey)
    const finish = () => {
      layer.remove()
      behind.forEach((el) => el.removeAttribute('inert'))
      previousFocus?.focus?.({ preventScroll: true })
      opts.onClose?.()
    }
    if (reduce) return finish()
    const from = sheet.style.transform || 'translateY(0)'
    veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' })
    sheet
      .animate([{ transform: from }, { transform: 'translateY(100%)' }], {
        duration: 250,
        easing: 'cubic-bezier(.4,0,1,1)',
        fill: 'forwards',
      })
      .finished.then(finish)
  }

  return { element: sheet, close }
}

/** Confirmación con dos acciones, con el mismo patrón de hoja. */
export function confirmSheet(opts: {
  title: string
  text: string
  confirmLabel: string
  cancelLabel: string
  extra?: HTMLElement
}): Promise<boolean> {
  return new Promise((resolve) => {
    let result = false
    const confirmBtn = h('button', { type: 'button', class: 'btn-secondary confirm__btn confirm__btn--danger' }, opts.confirmLabel)
    const cancelBtn = h('button', { type: 'button', class: 'btn-secondary confirm__btn' }, opts.cancelLabel)
    const content = h(
      'div',
      { class: 'overlay__content' },
      h('h2', { class: 'overlay__title' }, opts.title),
      h('p', { class: 'confirm__text' }, opts.text),
      h('div', { class: 'confirm__actions' }, opts.extra ?? null, confirmBtn, cancelBtn),
    )
    const sheet = openSheet({
      top: Math.max(100, window.innerHeight - 380),
      label: opts.title,
      content,
      onClose: () => resolve(result),
    })
    confirmBtn.addEventListener('click', () => {
      result = true
      sheet.close()
    })
    cancelBtn.addEventListener('click', () => sheet.close())
  })
}
