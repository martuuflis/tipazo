import { go } from '../app/router.ts'
import { DEFAULT_FONT_NAME, store } from '../app/store.ts'
import { fileNameFor } from '../font/build-font.ts'
import { currentFontFile, loadPreviewFont } from '../font/preview.ts'
import { h, isTouchDevice } from '../ui/dom.ts'
import { attachKeyboardBar } from '../ui/keyboard-bar.ts'
import { confirmSheet } from '../ui/sheet.ts'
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

function canShareFiles() {
  try {
    const probe = new File([new Uint8Array(4)], 'tipazo.otf', { type: 'font/otf' })
    return !!navigator.canShare?.({ files: [probe] })
  } catch {
    return false
  }
}

const formatSize = (bytes: number) => (bytes < 1024 ? `${bytes} B` : `${Math.round(bytes / 1024)} KB`)
const arrow = (s: string) => h('span', { 'aria-hidden': 'true' }, s)

/**
 * Descarga. En móvil: design/pantallas/08-descarga.html (y 09, 10 al editar el nombre).
 * En escritorio: el fondo de 11-instalar-mac.html.
 */
export function renderDownload(root: HTMLElement) {
  const mobile = isTouchDevice() && canShareFiles()

  const input = h('input', {
    id: 'n',
    class: 'name-field__input',
    value: store.state.fontName,
    placeholder: DEFAULT_FONT_NAME,
    enterkeyhint: 'done',
    autocomplete: 'off',
    spellcheck: false,
    maxlength: 40,
  })
  const previewText = h('p', { class: 'download__preview-text' })
  const fileLine = h('p', { class: 'download__file' })

  const primary = h('button', { type: 'button', class: 'btn-primary' })
  const shareBtn = h('button', { type: 'button', class: mobile ? 'btn-secondary download__half' : 'btn-secondary download__share-wide' }, 'Compartir', arrow('↗'))
  const createLink = h('button', { type: 'button', class: 'link-mono', onclick: createAnother }, 'Crear otra fuente')
  const installLabel = mobile ? ['¿Cómo instalo?', arrow('▲')] : ['¿Cómo la instalo? ▲']
  const installBtn = h('button', { type: 'button', class: mobile ? 'btn-secondary download__half' : 'link-mono' }, ...installLabel)

  let actions: HTMLElement
  if (mobile) {
    primary.replaceChildren('Enviármela al ordenador', arrow('↗'))
    actions = h(
      'div',
      { class: 'download__actions' },
      h('div', { style: { display: 'flex' } }, primary),
      h('div', { class: 'download__row' }, shareBtn, installBtn),
      h(
        'div',
        { class: 'download__links' },
        h('button', { type: 'button', class: 'link-mono', onclick: () => downloadFile(getFile()) }, 'Descargar aquí ↓'),
        createLink,
      ),
    )
  } else {
    primary.replaceChildren('Descargar', arrow('↓'))
    actions = h(
      'div',
      { class: 'download__actions' },
      fileLine,
      h('div', { style: { display: 'flex' } }, primary),
      shareBtn,
      h('div', { class: 'download__links' }, createLink, installBtn),
    )
  }

  const screen = h(
    'main',
    { class: `screen download${mobile ? '' : ' download--desktop'}` },
    h('h1', { class: 'download__title' }, mobile ? 'Menudo tipazo tienes' : 'Tu letra ya es una fuente'),
    h(
      'p',
      { class: 'download__lead' },
      mobile
        ? 'Glifos en su sitio y espaciado ajustado. Ponle nombre y empieza a escribir con ella.'
        : '111 caracteres hechos a mano y ya espaciados. Ponle nombre y llévatela.',
    ),
    actions,
    h('div', { class: 'download__preview' }, previewText, h('p', { class: 'download__note' }, '¡en exclusiva!')),
    h(
      'div',
      { class: 'name-field' },
      h('label', { for: 'n', class: 'name-field__label' }, 'Nombre de la fuente'),
      input,
    ),
    h('div', { class: 'download__footer' }, h('span', null, '© Marta Gracia · Todos los derechos reservados')),
  )
  root.replaceChildren(screen)

  // --- Acciones ---
  const getFile = () => currentFontFile().file
  primary.addEventListener('click', async () => {
    const file = getFile()
    if (!mobile) return downloadFile(file)
    try {
      await navigator.share({ files: [file], title: store.fontName })
    } catch (e) {
      if (!isAbort(e)) downloadFile(file)
    }
  })

  // «Compartir»: una imagen con el nombre escrito en su letra y la URL de la app, no el .otf.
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
    const ok = await confirmSheet({
      title: 'Crear otra fuente',
      text: 'Se borrará la fuente que tienes ahora y empezarás de cero. Si no la has descargado, descárgala antes.',
      confirmLabel: 'Borrar y empezar otra',
      cancelLabel: 'Quedarme con esta',
      extra: h('button', { type: 'button', class: 'btn-secondary confirm__btn', onclick: () => downloadFile(getFile()) }, 'Descargar la actual ↓'),
    })
    if (ok) {
      store.reset()
      go('intro')
    }
  }

  // --- Nombre y vista previa ---
  let sizeLabel = ''
  function fitPreview() {
    previewText.style.fontSize = ''
    let size = 80
    while (previewText.scrollWidth > previewText.clientWidth + 1 && size > 28) {
      size -= 4
      previewText.style.fontSize = `${size}px`
    }
  }
  function refreshName() {
    // Nombre vacío (10): se ve «Tipazo Sans» en gris, que es el que se usará.
    previewText.textContent = store.fontName
    previewText.classList.toggle('download__preview-text--placeholder', !store.state.fontName.trim())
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
  const detachBar = attachKeyboardBar(screen, input)

  let alive = true
  refreshName()
  loadPreviewFont().then(({ family, font }) => {
    if (!alive) return
    previewText.style.fontFamily = `"${family}", var(--font-hand)`
    sizeLabel = ` · ${formatSize(font.buffer.byteLength)}`
    refreshName()
  })
  window.addEventListener('resize', fitPreview)

  return () => {
    alive = false
    detachBar()
    window.removeEventListener('resize', fitPreview)
  }
}
