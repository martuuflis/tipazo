/**
 * Animación de la intro, portada tal cual de design/pantallas/01-intro.html:
 * bucle de 28,92 s con CSS (las letras de «Tipazo» se dibujan en cuadrados que se deslizan
 * y al final se escribe «Tipazo» a máquina). Los estilos están en intro.css.
 */
const STAGE_HTML = `<div class="rx-stage" role="img" aria-label="Animación: se dibuja Tipazo letra a letra y después se escribe Tipazo con la fuente" style="position: absolute; inset: 0">
        <div class="rx-test" aria-hidden="true"><p><i class="rx-k rxk0"></i><span class="rx-c" style="animation: rxc0 28.92s step-end infinite">T</span><i class="rx-k rxk1"></i><span class="rx-c" style="animation: rxc1 28.92s step-end infinite">i</span><i class="rx-k rxk2"></i><span class="rx-c" style="animation: rxc2 28.92s step-end infinite">p</span><i class="rx-k rxk3"></i><span class="rx-c" style="animation: rxc3 28.92s step-end infinite">a</span><i class="rx-k rxk4"></i><span class="rx-c" style="animation: rxc4 28.92s step-end infinite">z</span><i class="rx-k rxk5"></i><span class="rx-c" style="animation: rxc5 28.92s step-end infinite">o</span><i class="rx-k rxk6"></i></p></div>
        <div class="rx-deck">
        <div class="rx-page rxp5" aria-hidden="true">
          <svg viewBox="1.0 20.5 200 200" width="210" height="210" style="position: absolute; left: 50%; top: 50%; margin: -105px 0 0 -105px; overflow: visible"><path pathLength="1" d="M104 92 C74 87 67 149 98 152 C129 155 133 97 104 92" style="animation: rxd5_0 28.92s ease-in-out infinite"></path></svg>
        </div><div class="rx-page rxp4" aria-hidden="true">
          <svg viewBox="2.0 21.0 200 200" width="210" height="210" style="position: absolute; left: 50%; top: 50%; margin: -105px 0 0 -105px; overflow: visible"><path pathLength="1" d="M74 94 Q100 90 127 93 Q100 122 73 151 Q102 147 131 152" style="animation: rxd4_0 28.92s ease-in-out infinite"></path></svg>
        </div><div class="rx-page rxp3" aria-hidden="true">
          <svg viewBox="4.0 21.0 200 200" width="210" height="210" style="position: absolute; left: 50%; top: 50%; margin: -105px 0 0 -105px; overflow: visible"><path pathLength="1" d="M128 104 C112 84 78 90 76 121 C74 152 112 157 127 130" style="animation: rxd3_0 28.92s ease-in-out infinite"></path><path pathLength="1" d="M129 93 Q126 126 133 152" style="animation: rxd3_1 28.92s ease-in-out infinite"></path></svg>
        </div><div class="rx-page rxp2" aria-hidden="true">
          <svg viewBox="5.5 39.0 200 200" width="210" height="210" style="position: absolute; left: 50%; top: 50%; margin: -105px 0 0 -105px; overflow: visible"><path pathLength="1" d="M80 92 Q78 140 77 190" style="animation: rxd2_0 28.92s ease-in-out infinite"></path><path pathLength="1" d="M82 106 C94 86 132 88 133 119 C134 150 100 157 80 141" style="animation: rxd2_1 28.92s ease-in-out infinite"></path></svg>
        </div><div class="rx-page rxp1" aria-hidden="true">
          <svg viewBox="0.5 11.0 200 200" width="210" height="210" style="position: absolute; left: 50%; top: 50%; margin: -105px 0 0 -105px; overflow: visible"><path pathLength="1" d="M101 94 Q99 122 101 152" style="animation: rxd1_0 28.92s ease-in-out infinite"></path><path pathLength="1" d="M100 70 l0.6 0.6" style="animation: rxd1_1 28.92s ease-in-out infinite"></path></svg>
        </div><div class="rx-page rxp0" aria-hidden="true">
          <svg viewBox="1.5 1.0 200 200" width="210" height="210" style="position: absolute; left: 50%; top: 50%; margin: -105px 0 0 -105px; overflow: visible"><path pathLength="1" d="M55 58 Q100 50 148 55" style="animation: rxd0_0 28.92s ease-in-out infinite"></path><path pathLength="1" d="M101 57 Q98 105 101 152" style="animation: rxd0_1 28.92s ease-in-out infinite"></path></svg>
        </div>
        </div>
      </div>`

export function mountIntroAnimation(container: HTMLElement) {
  container.innerHTML = STAGE_HTML
}
