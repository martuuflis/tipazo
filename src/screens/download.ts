import { CHARS } from '../app/charset.ts'
import { go } from '../app/router.ts'
import { DEFAULT_FONT_NAME, store } from '../app/store.ts'
import { fileNameFor } from '../font/build-font.ts'
import { currentFontFile, loadPreviewFont } from '../font/preview.ts'
import { h, isTouchDevice } from '../ui/dom.ts'
import { attachKeyboardBar } from '../ui/keyboard-bar.ts'
import { confirmSheet } from '../ui/sheet.ts'
import { openIndexSheet } from './index-sheet.ts'
import { openInstallSheet } from './install-sheet.ts'
import { makeShareImage } from './share-image.ts'

const APP_URL = new URL(import.meta.env.BASE_URL, location.origin).href

function downloadFile(file: File) {
  const url = URL.createObjectURL(file)
  const a = h('a', { href: url, download: file.name, style: { display: 'none' } })
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

const isAbort = (e: unknown) => e instanceof DOMException && e.name === 'AbortError'

function canShareFiles(file: File) {
  try {
    return !!navigator.canShare?.({ files: [file] })
  } catch {
    return false
  }
}

const formatSize = (bytes: number) => (bytes < 1024 ? `${bytes} B` : `${Math.round(bytes / 1024)} KB`)

/** Descarga (pantallas 08, 09 y 10). */
export function renderDownload(root: HTMLElement) {
  const probe = new File([new Uint8Array(4)], 'tipazo.otf', { type: 'font/otf' })
  const mobile = isTouchDevice() && canShareFiles(probe)

  const input = h('input', {
    id: 'font-name',
    class: 'name-field__input',
    value: store.state.fontName,
    placeholder: DEFAULT_FONT_NAME,
    enterkeyhint: 'done',
    autocomplete: 'off',
    autocapitalize: 'words',
    spellcheck: false,
    maxlength: 40,
  })
  const nameField = h(
    'div',
    { class: 'name-field' },
    h('label', { for: 'font-name', class: 'mono-label name-field__label' }, 'Nombre de la fuente'),
    input,
  )

  const previewText = h('p', { class: 'download__preview-text' })
  const preview = h(
    'div',
    { class: 'download__preview', 'aria-live': 'polite' },
    previewText,
    h('p', { class: 'download__note', 'aria-hidden': 'true' }, '¡en exclusiva!'),
  )

  const fileLine = h('p', { class: 'mono-label download__file' })
  const primary = h('button', { type: 'button', class: 'button-primary' })
  const shareBtn = h('button', { type: 'button', class: 'button-secondary button-secondary--split' }, 'Compartir', h('span', { 'aria-hidden': 'true' }, '↗'))
  const installBtn = h(
    'button',
    { type: 'button', class: 'button-secondary button-secondary--split' },
    '¿Cómo instalo?',
    h('span', { 'aria-hidden': 'true' }, '▲'),
  )
  const links = h('div', { class: 'meta-row mono-label meta-row--ink' })
  const actions = h(
    'div',
    { class: 'download__actions' },
    mobile ? null : fileLine,
    primary,
    h('div', { class: 'row' }, shareBtn, installBtn),
    links,
  )

  const screen = h(
    'main',
    { class: 'screen download' },
    h('h1', { class: 'page-title' }, store.allDrawn ? 'Menudo tipazo tienes' : 'Tu letra ya es una fuente'),
    h(
      'p',
      { class: 'page-lead' },
      store.allDrawn
        ? 'Glifos en su sitio y espaciado ajustado. Ponle nombre y empieza a escribir con ella.'
        : `Llevas ${store.drawnCount} de ${CHARS.length} caracteres. Ponle nombre y llévatela, o sigue dibujando.`,
    ),
    nameField,
    preview,
    actions,
    h('footer', { class: 'mono-label page-footer' }, '© Tipazo · Todos los derechos reservados'),
  )
  root.replaceChildren(screen)

  // --- Acciones ---
  const getFile = () => currentFontFile().file

  if (mobile) {
    primary.replaceChildren('Enviármela al ordenador', h('span', { 'aria-hidden': 'true' }, '↗'))
    primary.addEventListener('click', async () => {
      const file = getFile()
      try {
        await navigator.share({ files: [file], title: store.fontName })
      } catch (e) {
        if (!isAbort(e)) downloadFile(file)
      }
    })
    links.append(h('button', { type: 'button', class: 'link-mono', onclick: () => downloadFile(getFile()) }, 'Descargar aquí ↓'))
  } else {
    primary.replaceChildren('Descargar .otf', h('span', { 'aria-hidden': 'true' }, '↓'))
    primary.addEventListener('click', () => downloadFile(getFile()))
  }
  links.append(
    h('button', { type: 'button', class: 'link-mono', onclick: createAnother }, 'Crear otra fuente'),
    h(
      'button',
      { type: 'button', class: 'link-mono', onclick: () => openIndexSheet({ current: store.lastDrawn(), fromDraw: false }) },
      'índice',
    ),
  )

  shareBtn.addEventListener('click', async () => {
    const { family } = await loadPreviewFont()
    const image = await makeShareImage(store.fontName, family, APP_URL)
    const text = `Mira mi fuente «${store.fontName}», hecha a mano con Tipazo. Haz la tuya:`
    try {
      if (navigator.canShare?.({ files: [image] })) await navigator.share({ files: [image], text, url: APP_URL })
      else if (navigator.share) await navigator.share({ text, url: APP_URL })
      else downloadFile(image)
    } catch (e) {
      if (!isAbort(e)) downloadFile(image)
    }
  })

  installBtn.addEventListener('click', () => openInstallSheet(fileNameFor(store.fontName)))

  async function createAnother() {
    const downloadFirst = h(
      'button',
      { type: 'button', class: 'link-mono confirm-body__link', onclick: () => downloadFile(getFile()) },
      'Descargar la actual ↓',
    )
    const ok = await confirmSheet({
      title: 'Crear otra fuente',
      text: 'Se borrará la fuente que tienes ahora y empezarás de cero. Si no la has descargado, descárgala antes.',
      confirmLabel: 'Borrar y empezar otra',
      cancelLabel: 'Quedarme con esta',
      extra: downloadFirst,
    })
    if (ok) {
      store.reset()
      go('intro')
    }
  }

  // --- Nombre y vista previa ---
  function fitPreview() {
    previewText.style.fontSize = ''
    const max = preview.clientWidth
    let size = parseFloat(getComputedStyle(previewText).fontSize)
    while (previewText.scrollWidth > max && size > 28) {
      size -= 4
      previewText.style.fontSize = `${size}px`
    }
  }
  let sizeLabel = ''
  function refreshName() {
    previewText.textContent = store.fontName
    fileLine.textContent = fileNameFor(store.fontName) + sizeLabel
    fitPreview()
  }
  input.addEventListener('input', () => {
    store.update({ fontName: input.value })
    refreshName()
  })
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      input.blur()
    }
  })
  input.addEventListener('focus', () => screen.classList.add('is-editing'))
  input.addEventListener('blur', () => screen.classList.remove('is-editing'))
  const detachBar = attachKeyboardBar(input)

  let alive = true
  refreshName()
  loadPreviewFont().then(({ family, font }) => {
    if (!alive) return
    previewText.style.fontFamily = `"${family}", var(--font-hand)`
    sizeLabel = ` · ${formatSize(font.buffer.byteLength)}`
    refreshName()
  })
  const onResize = () => fitPreview()
  window.addEventListener('resize', onResize)

  return () => {
    alive = false
    detachBar()
    window.removeEventListener('resize', onResize)
  }
}
