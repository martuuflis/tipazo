import './styles/tokens.css'
import './styles/base.css'
import './styles/components.css'
import './intro/intro.css'
import './styles/screens.css'
import { currentRoute } from './app/router.ts'
import { store } from './app/store.ts'
import { renderDownload } from './screens/download.ts'
import { renderDraw } from './screens/draw.ts'
import { renderIntro } from './screens/intro.ts'
import { renderTest } from './screens/test.ts'

const root = document.querySelector<HTMLElement>('#app')!
let cleanup: (() => void) | void

function render() {
  // Cierra cualquier hoja abierta al cambiar de pantalla.
  document.querySelectorAll('.sheet-layer').forEach((el) => el.remove())
  root.querySelectorAll('[inert]').forEach((el) => el.removeAttribute('inert'))
  cleanup?.()

  let route = currentRoute()
  // Probar y Descarga necesitan algo dibujado.
  if ((route === 'probar' || route === 'descarga') && !store.hasProgress) route = 'intro'
  window.scrollTo(0, 0)

  switch (route) {
    case 'dibujar': {
      const enter = sessionStorage.getItem('tipazo:enter') === '1'
      sessionStorage.removeItem('tipazo:enter')
      cleanup = renderDraw(root, { enter })
      break
    }
    case 'probar':
      cleanup = renderTest(root)
      break
    case 'descarga':
      cleanup = renderDownload(root)
      break
    default:
      cleanup = renderIntro(root)
  }
}

// Al volver a abrir la app se muestra la intro, con «Seguir donde lo dejaste» si hay progreso.
await store.load()
if (currentRoute() !== 'intro') history.replaceState(null, '', '#/')
window.addEventListener('hashchange', render)
render()
