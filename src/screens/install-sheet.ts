import { h, isMacLike } from '../ui/dom.ts'
import { openSheet } from '../ui/sheet.ts'

type System = 'mac' | 'windows'

function steps(system: System, fileName: string): (string | Node)[][] {
  const file = () => h('em', null, fileName)
  const strong = (t: string) => h('strong', null, t)
  return system === 'mac'
    ? [
        ['Abre la carpeta Descargas.'],
        ['Haz doble clic en ', file(), '.'],
        ['Pulsa ', strong('Instalar fuente'), '.'],
        ['Listo: ya la tienes en Pages, Keynote, Figma y el resto de apps.'],
      ]
    : [
        ['Abre la carpeta Descargas.'],
        ['Haz clic derecho en ', file(), '.'],
        ['Elige ', strong('Instalar'), '.'],
        ['Listo: ya la tienes en Word, PowerPoint, Figma y el resto de apps.'],
      ]
}

/** Hoja «Cómo instalarla» con selector Mac / Windows (pantallas 11 y 12). */
export function openInstallSheet(fileName: string) {
  let system: System = isMacLike() ? 'mac' : 'windows'
  const list = h('ol', { class: 'steps' })
  const tabs = (['mac', 'windows'] as System[]).map((s) =>
    h('button', { type: 'button', class: 'segmented__item', onclick: () => select(s) }, s === 'mac' ? 'Mac' : 'Windows'),
  )
  const segmented = h('div', { class: 'segmented', role: 'group', 'aria-label': 'Sistema' }, ...tabs)

  function select(s: System) {
    system = s
    tabs.forEach((t, i) => t.setAttribute('aria-pressed', String((i === 0 ? 'mac' : 'windows') === s)))
    list.replaceChildren(
      ...steps(system, fileName).map((parts, i) =>
        h('li', null, h('span', { class: 'steps__n mono-label' }, String(i + 1).padStart(2, '0')), h('span', { class: 'steps__text' }, ...parts)),
      ),
    )
  }
  select(system)

  const done = h('button', { type: 'button', class: 'button-secondary' }, 'Entendido')
  const sheet = openSheet({
    top: Math.min(300, Math.max(90, window.innerHeight - 560)),
    label: 'Cómo instalarla',
    title: 'Cómo instalarla',
    subtitle: 'Se instala una vez y aparece en todas tus apps.',
    body: h(
      'div',
      null,
      segmented,
      list,
      h('p', { class: 'mono-label install-note' }, '¿Estás en el móvil? Compártela contigo y ábrela en el ordenador.'),
    ),
    footer: done,
  })
  done.addEventListener('click', sheet.close)
}
