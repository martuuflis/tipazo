import { h, prefersReducedMotion, sheetHoles } from './dom.ts'

export interface SheetOptions {
  /** Distancia desde arriba a la que empieza la hoja (deja ver la pantalla de debajo). */
  top: number
  label: string
  title: string
  subtitle?: string
  body: HTMLElement
  footer?: HTMLElement
  onClose?: () => void
}

export interface SheetHandle {
  close: () => void
  element: HTMLElement
}

/**
 * Hoja lisa que sube desde abajo (design/IMPLEMENTACION.md §4).
 * Se cierra con su botón, tocando el velo, deslizando hacia abajo o con Esc.
 */
export function openSheet(opts: SheetOptions): SheetHandle {
  const previousFocus = document.activeElement as HTMLElement | null
  const host = document.querySelector<HTMLElement>('#app')!

  const veil = h('button', {
    class: 'sheet-veil',
    type: 'button',
    'aria-label': 'Cerrar',
    style: { height: `${opts.top}px` },
  })
  const titleId = `sheet-title-${Math.random().toString(36).slice(2, 8)}`
  const header = h(
    'div',
    { class: 'sheet-dialog__grab' },
    sheetHoles(),
  )
  const content = h(
    'div',
    { class: 'sheet-dialog__content' },
    h('h2', { class: 'sheet-dialog__title', id: titleId }, opts.title),
    opts.subtitle ? h('p', { class: 'sheet-dialog__subtitle' }, opts.subtitle) : null,
    opts.body,
  )
  const dialog = h(
    'section',
    {
      class: 'sheet sheet-dialog',
      role: 'dialog',
      'aria-modal': 'true',
      'aria-labelledby': titleId,
      tabindex: '-1',
      style: { top: `${opts.top}px` },
    },
    header,
    content,
    opts.footer ? h('div', { class: 'sheet-dialog__footer' }, opts.footer) : null,
  )
  const layer = h('div', { class: 'sheet-layer' }, veil, dialog)
  host.append(layer)

  // Lo de debajo queda inerte mientras la hoja está abierta.
  const siblings = [...host.children].filter((el) => el !== layer) as HTMLElement[]
  siblings.forEach((el) => el.setAttribute('inert', ''))

  const reduce = prefersReducedMotion()
  if (!reduce) {
    dialog.animate([{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }], {
      duration: 350,
      easing: 'cubic-bezier(.2,.8,.2,1)',
    })
    veil.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350 })
  }
  dialog.focus({ preventScroll: true })

  let closed = false
  const close = () => {
    if (closed) return
    closed = true
    document.removeEventListener('keydown', onKey)
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
    window.removeEventListener('pointercancel', onUp)
    const finish = () => {
      layer.remove()
      siblings.forEach((el) => el.removeAttribute('inert'))
      previousFocus?.focus?.({ preventScroll: true })
      opts.onClose?.()
    }
    if (reduce) return finish()
    const current = getComputedStyle(dialog).transform
    dialog
      .animate([{ transform: current === 'none' ? 'translateY(0)' : current }, { transform: 'translateY(100%)' }], {
        duration: 250,
        easing: 'cubic-bezier(.4,0,1,1)',
        fill: 'forwards',
      })
      .finished.then(finish)
    veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' })
  }

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      close()
    }
  }
  document.addEventListener('keydown', onKey)
  veil.addEventListener('click', close)

  // Deslizar hacia abajo desde la franja de agujeros (o el contenido, si está arriba del todo).
  let startY = 0
  let dragging = false
  let dy = 0
  const onDown = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    const fromHeader = header.contains(e.target as Node)
    if (!fromHeader && content.scrollTop > 0) return
    if (!fromHeader && (e.target as HTMLElement).closest('button, a, input, textarea')) return
    startY = e.clientY
    dragging = true
    dy = 0
  }
  const onMove = (e: PointerEvent) => {
    if (!dragging) return
    dy = Math.max(0, e.clientY - startY)
    if (dy > 6) dialog.style.transform = `translateY(${dy}px)`
  }
  const onUp = () => {
    if (!dragging) return
    dragging = false
    if (dy > 90) close()
    else {
      dialog.style.transform = ''
    }
  }
  dialog.addEventListener('pointerdown', onDown)
  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', onUp)
  window.addEventListener('pointercancel', onUp)
  return { element: dialog, close }
}

/** Hoja de confirmación sencilla con dos acciones. */
export function confirmSheet(opts: {
  title: string
  text: string
  confirmLabel: string
  cancelLabel?: string
  extra?: HTMLElement
}): Promise<boolean> {
  return new Promise((resolve) => {
    let result = false
    const confirmBtn = h('button', { type: 'button', class: 'button-secondary button-secondary--danger' }, opts.confirmLabel)
    const cancelBtn = h('button', { type: 'button', class: 'button-secondary' }, opts.cancelLabel ?? 'Cancelar')
    const body = h('div', { class: 'confirm-body' }, h('p', { class: 'confirm-body__text' }, opts.text), opts.extra ?? null)
    const footer = h('div', { class: 'stack' }, confirmBtn, cancelBtn)
    const sheet = openSheet({
      top: Math.max(120, window.innerHeight - 420),
      label: opts.title,
      title: opts.title,
      body,
      footer,
      onClose: () => resolve(result),
    })
    confirmBtn.addEventListener('click', () => {
      result = true
      sheet.close()
    })
    cancelBtn.addEventListener('click', () => sheet.close())
  })
}
