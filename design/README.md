# Tipazo — diseño para implementar

Web app para crear tu propia fuente tipográfica dibujando cada carácter a mano. Al final se descarga un archivo `.otf` listo para instalar.

Esta carpeta contiene el diseño final de la pestaña **Final** del lienzo de diseño:

- `index.html`: vista general con todas las pantallas una al lado de otra.
- `pantallas/`: cada pantalla como un HTML independiente de 390 × 844 (móvil). Los enlaces entre pantallas ya apuntan entre sí, así que se puede navegar el flujo abriendo `pantallas/01-intro.html`.

Los HTML son **maquetas estáticas** con estilos en línea. Sirven de referencia visual exacta, pero no son el código final: la app hay que construirla limpia, con componentes y tokens.

---

## Requisitos del producto

- **Sin cuentas ni backend.** Todo ocurre en el navegador. El progreso se guarda en el dispositivo (IndexedDB o localStorage).
- **Móvil primero**, en vertical. Debe funcionar con el dedo en el móvil y con Apple Pencil en iPad.
- **Un solo peso** de fuente.
- **Automatizar todo lo automatizable**: espaciado entre letras, letras acentuadas compuestas (á, é, í, ó, ú, ü… a partir de la letra base y la tilde dibujada), el espacio y la exportación.
- **Resultado**: un `.otf` (por ejemplo con opentype.js) con el nombre que elija la persona, como `TipazoSans-Regular.otf`.

## Juego de caracteres (99 por dibujar, 111 en la fuente)

| Grupo | Caracteres | Total |
|---|---|---|
| Mayúsculas | A–Z + Ñ | 27 |
| Minúsculas | a–z + ñ | 27 |
| Números | 0–9 | 10 |
| Signos | `. , ; : ! ? ¡ ¿ ' " ( ) - @ & / % € $ + = * #` | 23 |
| Tildes | ´ ¨ | 2 |
| Ligaduras (obligatorias) | fi fl ff ll rr ch qu de la es | 10 |

Las 12 letras acentuadas restantes se generan automáticamente combinando la letra base con la tilde dibujada. El espacio también es automático.

## Flujo y pantallas

| Archivo | Pantalla | Notas |
|---|---|---|
| `01-intro.html` | Intro | Animación en bucle de unos 29 s: se dibuja «Tipazo» letra a letra en cuadrados de cuadrícula que se deslizan a la izquierda, como pósits. Al final se escribe «Tipazo» a máquina, con cursor parpadeante, sobre renglones. Botón «Empezar a dibujar ►». |
| `02-dibujar-vacio.html` | Dibujar, primera letra (A) | Lienzo cuadriculado con guías. «deshacer» y «borrar» desactivados mientras no hay trazo. |
| `03-dibujar-con-trazo.html` | Dibujar con trazo (g) | Igual que la anterior, pero con trazo dibujado. Abajo, «Siguiente: … ►» y el progreso. «índice ▲» abre el índice. |
| `04-indice.html` | Índice | Hoja lisa que sube por encima del dibujo. Tabla por grupos con las letras hechas (en rojo, a mano), la actual (rodeada) y las pendientes. Se cierra con «◄ Volver a la g» o tocando la franja de arriba. |
| `05-probar-entrada.html` | Probar, al entrar | El teclado está cerrado y la frase de prueba ya está escrita con la fuente. Abajo, espaciado (− 0 +), «Descargar» y «Seguir dibujando». |
| `06-probar-escribiendo.html` | Probar, escribiendo | Al tocar el texto se abre el teclado y solo queda un enlace «Listo» encima. No hay ajustes mientras se escribe. |
| `07-probar-listo.html` | Probar, después de Listo | Se cierra el teclado y vuelven las acciones: ajustar el espaciado o descargar. |
| `08-descarga.html` | Descarga | Nombre de la fuente (por defecto «Tipazo Sans»), vista previa en rojo y nota «¡en exclusiva!». Botones: «Enviármela al ordenador», «Compartir», «¿Cómo instalo?», «Descargar aquí», «Crear otra fuente». |
| `09-nombre-editando.html` | Editando el nombre | Teclado abierto con tecla «OK» y enlace «Listo». La vista previa se actualiza mientras se escribe. |
| `10-nombre-vacio.html` | Nombre vacío | Si se borra el nombre, el campo muestra el valor por defecto como placeholder y se usará ese. |
| `11-instalar-mac.html` | Cómo instalarla: Mac | Hoja lisa con selector Mac / Windows y 4 pasos numerados. |
| `12-instalar-windows.html` | Cómo instalarla: Windows | Igual que la anterior, con los pasos de Windows. |

### Del móvil al ordenador

Las fuentes se instalan en el ordenador, así que en móvil la acción principal es **«Enviármela al ordenador»**. Abre la hoja de compartir del sistema (Web Share API con el archivo `.otf`), desde donde se puede enviar por AirDrop, correo, WhatsApp, Archivos o Drive. Esto no necesita backend. En escritorio, la acción principal es **Descargar**.

«Compartir» es para enseñar la fuente a amigos: comparte una imagen con el nombre escrito con la fuente y un enlace a la app, no el archivo.

## Estilo visual

La metáfora es una **carpeta de anillas**: una hoja de papel con agujeros arriba que sube desde abajo sobre un fondo de papel.

**Colores**
- Fondo de página `#F1F0EC`, con textura de grano de papel suave (SVG `feTurbulence`, ver cualquier pantalla).
- Hoja `#F6F5F2`, sombra hacia arriba `0 -10px 30px rgba(59,54,50,.13)`.
- Cuadrícula de dibujo: fondo `#F8F7F5`, líneas `#E3E0DB` cada 26 px y borde `#D6D2CC`.
- Tinta `#3B3632`; texto secundario `#4A443E` y `#6B645C`; texto gris en mono `#8A837B`.
- Bermellón `#D9472B` para el botón principal y para todo lo que dibuja la persona.
- Agujeros de la hoja `#D9D5CF`; filetes `#D6D2CC`.

**Tipografía**
- Serif para títulos y texto: Libertinus Serif o Crimson Pro.
- Mono en mayúsculas para etiquetas, botones y metadatos: IBM Plex Mono, 10–13 px, `letter-spacing: .12em`.
- Notas escritas a mano dentro de la hoja: Reenie Beanie.
- La letra de la persona (simulada en las maquetas): Caveat, en bermellón.

**Reglas de la interfaz**
- Dentro de la cuadrícula o de los renglones solo va lo que se dibuja o se escribe a mano. Los botones, etiquetas y el progreso van fuera, en el papel de la hoja.
- Botón principal: rojo, mono en mayúsculas, con ► o ↓ a la derecha. Secundarios: con borde `#CFCAC3` sobre `#FFFEFB`.
- Las hojas que suben por encima (índice, instalar, nombre) son lisas: agujeros, línea discontinua, título en serif y tablas con filetes finos.
- Sin iconos decorativos.

## Guías de dibujo

Se miden en casillas de la cuadrícula de 26 px, desde la línea base:

- Mayúsculas: +10 casillas
- Altura de la x: +6 casillas
- Base: 0 (línea continua)
- Descendentes: −6 casillas

Todas las guías caen sobre líneas de la cuadrícula. El conjunto va centrado en el lienzo.

## Pendiente o por decidir

- Pantalla de dibujo real: captura de trazos (Pointer Events), suavizado y conversión a contornos para la fuente.
- Algoritmo de espaciado automático y ajuste de pares (el control − / + es un ajuste global del tracking).
- La hoja «Pásala a tu ordenador» del flujo móvil no está en la pestaña Final. El botón «Enviármela al ordenador» puede abrir directamente la hoja de compartir del sistema.
- Guardar el progreso y retomarlo («Seguir donde lo dejaste»).
