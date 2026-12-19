/**
 * Comprobación visual de design/IMPLEMENTACION.md §0.
 *
 * Abre cada maqueta de design/pantallas/ y la app en el mismo estado con Playwright a 390 × 844,
 * saca las dos capturas y un diff de píxeles, y las guarda en design/check/:
 *   NN-maqueta.png, NN-app.png y NN-diff.png
 *
 * Uso: npm run check:design            (compila y comprueba las 12)
 *      npm run check:design -- 03 04   (solo esas)
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import pixelmatch from 'pixelmatch'
import { chromium } from 'playwright'
import { PNG } from 'pngjs'
import { preview } from 'vite'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const MOCKUPS = resolve(ROOT, 'design/pantallas')
const OUT = resolve(ROOT, 'design/check')
const VIEWPORT = { width: 390, height: 844 }
const KEYBOARD = 270 // altura del teclado dibujado en 06, 09 y 10
const INTRO_TIME = 8 // segundo de la animación de la intro que se congela en las dos capturas

mkdirSync(OUT, { recursive: true })

// ---------- Datos de prueba ----------
const UPPER = [...'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ']
const LOWER = [...'abcdefghijklmnñopqrstuvwxyz']
const ALL = [...UPPER, ...LOWER, ...'0123456789', ...'.,;:!?¡¿\'"()-@&/%€$+=*#', '´', '¨', 'fi', 'fl', 'ff', 'll', 'rr', 'ch', 'qu', 'de', 'la', 'es']

const line = (x1, y1, x2, y2, n = 12) => Array.from({ length: n + 1 }, (_, i) => [x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n])
const arc = (cx, cy, rx, ry, a0, a1, n = 24) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]
  })

/** Trazos sencillos para rellenar caracteres (en la app serían los de la persona). */
function fakeStrokes(c) {
  if (c === '´') return [line(-20, 440, 30, 520)]
  if (c === '¨') return [[[-40, 470]], [[40, 470]]]
  if (c === 'i') return [line(0, 0, 0, 375), [[0, 500]]]
  if ([...c].length > 1) return [line(-150, 0, -150, 600), arc(80, 180, 110, 180, 0, Math.PI * 2)]
  if (/[A-ZÑ0-9]/.test(c)) return [line(-130, 0, 0, 625), line(0, 625, 130, 0), line(-80, 220, 80, 220)]
  if (/[a-zñ]/.test(c)) return [arc(0, 190, 130, 190, 0, Math.PI * 2), line(130, 0, 130, 375)]
  return [line(0, 100, 0, 500), [[0, 0]]]
}

const SAMPLE = 'El veloz murciélago hindú comía feliz cardillo y kiwi.'
const SAMPLE_HOLA = `${SAMPLE} ¡Hola!`

function state({ chars, current, sampleText = SAMPLE, fontName = 'Tipazo Sans', extra = {} }) {
  const glyphs = {}
  for (const c of chars) glyphs[c] = fakeStrokes(c)
  Object.assign(glyphs, extra)
  return { glyphs, current, tracking: 0, fontName, sampleText, updatedAt: new Date().toISOString() }
}

/**
 * El trazo de la «g» de la maqueta 03, pasado a unidades de la fuente.
 * El SVG de la maqueta mide 366 × 597 con viewBox "-1.35 -83 358.7 585.1"; la base está a 363 px
 * y el centro del lienzo (364 px de ancho) a 182 px. 1 casilla de 26 px = 62,5 unidades.
 */
async function mockupGStrokes(page) {
  return page.evaluate(() => {
    const svg = document.querySelector('svg[aria-label="Tu trazo de la g"]')
    const sx = 366 / 358.7
    const sy = 597 / 585.1
    return [...svg.querySelectorAll('path')].map((p) => {
      const len = p.getTotalLength()
      const n = Math.max(8, Math.round(len / 4))
      return Array.from({ length: n + 1 }, (_, i) => {
        const pt = p.getPointAtLength((len * i) / n)
        const px = (pt.x + 1.35) * sx
        const py = (pt.y + 83) * sy
        return [Math.round(((px - 182) / 26) * 62.5 * 10) / 10, Math.round(((363 - py) / 26) * 62.5 * 10) / 10]
      })
    })
  })
}

// ---------- Pantallas ----------
const g34 = [...UPPER, ...LOWER.slice(0, 7)] // 34 dibujados: A–Z y a–g

const SCREENS = [
  { id: '01', file: '01-intro.html', state: () => state({ chars: [], current: 0 }), route: '#/', freeze: true },
  { id: '02', file: '02-dibujar-vacio.html', state: () => state({ chars: [], current: 0 }), route: '#/dibujar' },
  { id: '03', file: '03-dibujar-con-trazo.html', state: (g) => state({ chars: g34, current: 33, extra: { g } }), route: '#/dibujar' },
  {
    id: '04',
    file: '04-indice.html',
    state: (g) => state({ chars: g34, current: 33, extra: { g } }),
    route: '#/dibujar',
    act: async (p) => {
      await p.getByRole('button', { name: 'índice ▲' }).click()
      await p.waitForTimeout(600)
    },
  },
  { id: '05', file: '05-probar-entrada.html', state: () => state({ chars: ALL, current: 98 }), route: '#/probar' },
  {
    id: '06',
    file: '06-probar-escribiendo.html',
    state: () => state({ chars: ALL, current: 98, sampleText: SAMPLE_HOLA }),
    route: '#/probar',
    act: async (p) => {
      await p.locator('textarea').focus()
      await openKeyboard(p)
    },
    keyboard: true,
  },
  {
    id: '07',
    file: '07-probar-listo.html',
    state: () => state({ chars: ALL, current: 98, sampleText: SAMPLE_HOLA }),
    route: '#/probar',
    act: async (p) => {
      await p.locator('textarea').focus()
      await p.getByRole('button', { name: 'Listo' }).click()
    },
  },
  { id: '08', file: '08-descarga.html', state: () => state({ chars: ALL, current: 98 }), route: '#/descarga', mobile: true },
  {
    id: '09',
    file: '09-nombre-editando.html',
    state: () => state({ chars: ALL, current: 98 }),
    route: '#/descarga',
    mobile: true,
    act: async (p) => {
      await p.locator('#n').focus()
      await openKeyboard(p)
    },
    keyboard: true,
  },
  {
    id: '10',
    file: '10-nombre-vacio.html',
    state: () => state({ chars: ALL, current: 98 }),
    route: '#/descarga',
    mobile: true,
    act: async (p) => {
      await p.locator('#n').fill('')
      await p.locator('#n').focus()
      await openKeyboard(p)
    },
    keyboard: true,
  },
  {
    id: '11',
    file: '11-instalar-mac.html',
    state: () => state({ chars: ALL, current: 98 }),
    route: '#/descarga',
    act: async (p) => {
      await p.getByRole('button', { name: '¿Cómo la instalo? ▲' }).click()
      await p.getByRole('button', { name: 'Mac', exact: true }).click()
      await p.waitForTimeout(600)
    },
  },
  {
    id: '12',
    file: '12-instalar-windows.html',
    state: () => state({ chars: ALL, current: 98 }),
    route: '#/descarga',
    act: async (p) => {
      await p.getByRole('button', { name: '¿Cómo la instalo? ▲' }).click()
      await p.getByRole('button', { name: 'Windows', exact: true }).click()
      await p.waitForTimeout(600)
    },
  },
]

/** Simula el teclado abierto: la app mide el teclado en --kb (ver src/ui/keyboard-bar.ts). */
async function openKeyboard(page) {
  await page.evaluate((kb) => document.querySelector('#app').style.setProperty('--kb', `${kb}px`), KEYBOARD)
  await page.waitForTimeout(100)
}

const FREEZE_CSS = `*,*::before,*::after{animation-delay:-${INTRO_TIME}s!important;animation-play-state:paused!important;caret-color:transparent!important}`
const NO_CARET = `*{caret-color:transparent!important}`

async function settle(page) {
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(500)
}

// ---------- Ejecución ----------
const only = process.argv.slice(2)
const server = await preview({ root: ROOT, preview: { port: 4317, strictPort: true }, logLevel: 'silent' })
const appUrl = `http://localhost:4317${server.config.base}`
const browser = await chromium.launch()
const results = []

try {
  for (const screen of SCREENS) {
    if (only.length && !only.includes(screen.id)) continue

    // Maqueta
    const mockCtx = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 1 })
    const mock = await mockCtx.newPage()
    await mock.goto(pathToFileURL(resolve(MOCKUPS, screen.file)).href)
    await mock.addStyleTag({ content: screen.freeze ? FREEZE_CSS : NO_CARET })
    await settle(mock)
    const mockPath = resolve(OUT, `${screen.id}-maqueta.png`)
    await mock.screenshot({ path: mockPath })
    const g = screen.id === '03' || screen.id === '04' ? await mockupGStrokes(await gPage(mockCtx)) : null
    await mockCtx.close()

    // App
    const appCtx = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 1, hasTouch: !!screen.mobile })
    if (screen.mobile) {
      await appCtx.addInitScript(() => {
        const mm = window.matchMedia.bind(window)
        window.matchMedia = (q) => (q.includes('pointer: coarse') ? { ...mm(q), matches: true, media: q } : mm(q))
        navigator.canShare = () => true
        navigator.share = async () => {}
      })
    }
    const app = await appCtx.newPage()
    await app.goto(appUrl + '#/')
    await app.evaluate(async (s) => {
      const db = await new Promise((r) => {
        const q = indexedDB.open('tipazo', 1)
        q.onupgradeneeded = () => q.result.createObjectStore('kv')
        q.onsuccess = () => r(q.result)
      })
      await new Promise((r) => {
        const tx = db.transaction('kv', 'readwrite')
        tx.objectStore('kv').put(s, 'state')
        tx.oncomplete = r
      })
      db.close()
    }, screen.state(g))
    await app.reload()
    await app.waitForSelector('#app main')
    if (screen.route !== '#/') {
      await app.evaluate((r) => (location.hash = r), screen.route)
      await app.waitForTimeout(300)
    }
    await app.addStyleTag({ content: screen.freeze ? FREEZE_CSS : NO_CARET })
    await settle(app)
    if (screen.act) await screen.act(app)
    await settle(app)
    const appPath = resolve(OUT, `${screen.id}-app.png`)
    await app.screenshot({ path: appPath })
    await appCtx.close()

    // Diff
    const a = PNG.sync.read(readFileSync(mockPath))
    const b = PNG.sync.read(readFileSync(appPath))
    const diff = new PNG({ width: a.width, height: a.height })
    const changed = pixelmatch(a.data, b.data, diff.data, a.width, a.height, { threshold: 0.1, alpha: 0.25 })
    writeFileSync(resolve(OUT, `${screen.id}-diff.png`), PNG.sync.write(diff))

    // Sin contar el teclado dibujado (en la app es el del sistema; §0.5)
    let outsideKb = changed
    if (screen.keyboard) {
      const limit = a.height - KEYBOARD
      outsideKb = 0
      for (let y = 0; y < limit; y++)
        for (let x = 0; x < a.width; x++) {
          const i = (y * a.width + x) * 4
          if (diff.data[i] === 255 && diff.data[i + 1] === 0 && diff.data[i + 2] === 0) outsideKb++
        }
    }
    const pct = (n) => ((n / (a.width * a.height)) * 100).toFixed(2)
    results.push({ id: screen.id, file: screen.file, diff: `${pct(changed)} %`, sinTeclado: `${pct(outsideKb)} %` })
    console.log(`${screen.id}  ${screen.file.padEnd(28)} diff ${pct(changed)} %${screen.keyboard ? `  (sin el teclado: ${pct(outsideKb)} %)` : ''}`)
  }
} finally {
  await browser.close()
  server.httpServer.close()
}

async function gPage(ctx) {
  const p = await ctx.newPage()
  await p.goto(pathToFileURL(resolve(MOCKUPS, '03-dibujar-con-trazo.html')).href)
  return p
}
