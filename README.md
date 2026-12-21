# Scrum Points for Trello

[English](#english) · [Español](#español)

## Español

**📦 Publicada en la [Chrome Web Store](https://chromewebstore.google.com/detail/scrum-points-for-trello/kffaimmdpfeleelcjibkcnbmnfdnamce)**

Extensión de Chrome (Manifest V3) que añade insignias de puntos de
historia estimados y consumidos a las tarjetas de Trello, con totales por
lista y por tablero.

Es una **reimplementación independiente y no oficial**, escrita desde
cero, basada en la idea original de "Scrum for Trello". No está afiliada
a Trello, Atlassian, Q42 ni a Gareth J M Saunders.

## Origen y atribución

Este proyecto retoma la convención de sintaxis y la idea funcional de:

- [**Q42/TrelloScrum**](https://github.com/Q42/TrelloScrum) — extensión
  original, licencia MIT, `Copyright (c) 2015 Q42`.
- [**garethjmsaunders/scrum-for-trello**](https://github.com/garethjmsaunders/scrum-for-trello) —
  fork de la anterior, también MIT, que mantuvo parcialmente el proyecto
  hasta diciembre de 2023.

El núcleo de esta extensión (`src/`) es código nuevo, escrito en
JavaScript puro sin dependencias, porque el DOM de Trello (React con
CSS-in-JS, clases hasheadas que cambian en cada despliegue) había
cambiado lo suficiente desde 2023 como para que el código heredado ya no
funcionara de forma fiable. El proceso de investigación completo — qué
selectores siguen vivos, cómo guarda Trello el título por GraphQL, y por
qué el selector de puntos pide pulsar Enter — está en
[`DECISIONS.md`](./DECISIONS.md). La licencia MIT del proyecto original
permite este tipo de derivado; ver [`LICENSE`](./LICENSE).

## Qué hace

- **Insignias en el tablero**: si el título de una tarjeta contiene
  `(3)` (puntos estimados) o `[2]` (puntos consumidos), se muestra una
  insignia junto a la tarjeta y el marcador de texto se oculta
  visualmente en el título (el dato sigue existiendo en el título real;
  solo se oculta en pantalla, para que cualquiera sin la extensión lo
  siga viendo).
- **Totales por lista**: suma de puntos estimados y consumidos de todas
  las tarjetas de cada lista, en la cabecera de la lista.
- **Total del tablero**: un panel flotante con la suma de todo el
  tablero, posicionado dinámicamente (no a una altura fija) para no
  solaparse con la barra superior de Trello.
- **Selector en el detalle de tarjeta**: al abrir una tarjeta aparece un
  panel con botones para asignar puntos estimados/consumidos (secuencia
  Fibonacci: 0, 0.5, 1, 2, 3, 5, 8, 13, 21), marcarla como `(?)` sin
  estimar, o quitar el marcador. El botón que corresponde al valor
  actual de la tarjeta se resalta.

## Sintaxis del título

| Marcador | Significado |
|---|---|
| `(3)` | 3 puntos de historia estimados |
| `(?)` | sin estimar |
| `[2]` | 2 puntos consumidos (sin unidad) |
| `(0.5)`, `(.5)` | decimales aceptados |

El marcador se puede escribir a mano en el título con cualquier número;
los botones del selector son solo un atajo para los valores más
comunes de la escala Fibonacci.

## Idioma

Abre el popup de la extensión (icono en la barra de Chrome) y elige
**Automático (idioma del navegador)**, **English** o **Español**.
Automático es el valor inicial: usa el idioma de la interfaz de Chrome
(español para cualquier variante `es`, inglés para los demás idiomas).
La selección manual se guarda en `chrome.storage.sync` y actualiza los
textos de la extensión en los tableros abiertos, sin recargarlos. Es una
preferencia personal del perfil de Chrome, no del tablero. Los nombres
y la descripción que muestra Chrome siguen el idioma del navegador.
No se traducen ni modifican los títulos, los marcadores ni los valores
de las tarjetas al cambiar de idioma.

## Por qué el guardado del selector pide pulsar Enter

Trello guarda el título de la tarjeta vía GraphQL y **descarta
cualquier evento de confirmación generado por script** (`change`,
`blur`, `Enter` simulados). Solo persiste tras recargar la página si el
Enter final lo pulsa una persona de verdad. Por eso el selector no
intenta guardar solo: rellena el campo con `execCommand('insertText')` y
pide al usuario que pulse Enter. Es un paso extra respecto a un selector
de un solo clic, pero es el único método verificado que funciona de
forma fiable. Detalle completo, con la tabla de métodos probados que no
persistían, en [`DECISIONS.md`](./DECISIONS.md).

## Privacidad y seguridad

La extensión no recoge datos de tarjetas ni usa analítica. Solo declara
el permiso `storage` para guardar la preferencia de idioma en
`chrome.storage.sync` (Chrome puede sincronizarla entre dispositivos del
mismo perfil). No realiza peticiones a servidores externos; carga los
catálogos de idioma empaquetados. No usa `eval`/`innerHTML`/`document.write`,
`localStorage` ni cookies. Toda la lógica lee el DOM
ya visible de Trello y pinta elementos propios con `textContent` y
`createElement`, nunca con HTML construido a partir de datos de la
página. Política de privacidad completa:
[`docs/index.html`](./docs/index.html) (publicada vía GitHub Pages).

## Instalación (desarrollo)

1. `chrome://extensions`
2. Activar "Modo de desarrollador"
3. "Cargar descomprimida" → seleccionar la carpeta de este repositorio

## Pruebas

[`test/test-harness.html`](./test/test-harness.html) simula el DOM de
Trello (mismos `data-testid` verificados) y carga el código real de
`src/`, sin necesidad de un tablero real. Desde la raíz del repositorio,
ejecuta `python3 -m http.server 8000` y abre
`http://localhost:8000/test/test-harness.html` para cargar también los
catálogos de idioma. El banco comprueba insignias, totales, el picker y
ambos idiomas con una simulación de `chrome.storage`. Ejecuta
`node --test test/i18n.test.js` para las pruebas unitarias de localización.

## Estructura

```
.
├── manifest.json
├── _locales/            catálogos en/es de Chrome
├── src/
│   ├── i18n.js           idioma y traducciones
│   ├── popup.*           selector de idioma
│   ├── parser.js         parsear (3) / [2] / (?) del título
│   ├── dom-utils.js       helpers idempotentes de DOM
│   ├── badges.js          insignias en tarjetas del tablero
│   ├── totals.js          totales por lista y por tablero
│   ├── picker.js          selector en el detalle de tarjeta
│   ├── observer.js        MutationObserver acotado + debounce
│   └── main.js            arranque
├── styles.css
├── icons/
├── test/
│   ├── test-harness.html  banco de pruebas (no se empaqueta)
│   └── i18n.test.js       pruebas unitarias (Node.js)
├── docs/
│   └── index.html         política de privacidad (GitHub Pages)
├── publishing/            borradores para la Chrome Web Store
├── LICENSE
├── DECISIONS.md           investigación y decisiones de diseño
└── README.md
```

## Licencia

MIT — ver [`LICENSE`](./LICENSE). Conserva el aviso de copyright de Q42
2015 y añade el del autor de esta versión.

---

## English

**Available on the [Chrome Web Store](https://chromewebstore.google.com/detail/scrum-points-for-trello/kffaimmdpfeleelcjibkcnbmnfdnamce).**

A dependency-free Chrome extension (Manifest V3) that shows estimated and
spent points on Trello cards, with list and board totals. This is an independent,
unofficial reimplementation inspired by [Q42/TrelloScrum](https://github.com/Q42/TrelloScrum)
and [Gareth J M Saunders' fork](https://github.com/garethjmsaunders/scrum-for-trello).
It is not affiliated with Trello, Atlassian or either original project.
See [DECISIONS.md](./DECISIONS.md) for the design background and
[LICENSE](./LICENSE) for the MIT license and author attribution.

### Features and card syntax

Point badges display beside cards; the markers are hidden visually but
remain in the real card titles. List headers and the floating board panel
show the totals. Open a card to use the Estimated Points / Spent Points
picker (0, 0.5, 1, 2, 3, 5, 8, 13, 21), mark it unestimated, or clear a marker.

| Marker | Meaning |
|---|---|
| `(3)` | 3 estimated points |
| `(?)` | Not estimated |
| `[2]` | 2 spent points |
| `(0.5)`, `(.5)`, `[1.5]` | Decimal points |

Points are unitless. You can type any supported numeric value directly in
a card title. The picker is only a shortcut. After choosing a value in the
picker, **press Enter** to save the title through Trello's normal editing
flow. Script-generated confirmation events do not reliably persist in Trello.

### Language settings

Open the extension's toolbar popup and choose **Auto (Browser language)**,
**English**, or **Español**. Auto is the default for new and existing users;
Chrome's UI language (`chrome.i18n.getUILanguage()`) selects Spanish for
`es` and its regional variants, otherwise English. The manual choice takes
precedence over the browser and Trello language. It is saved via
`chrome.storage.sync` and takes effect in the popup and open Trello tabs
without reloading. It is personal to your Chrome profile and can sync to your
other signed-in Chrome installations; it is never shared through Trello boards.
Chrome-managed metadata follows the browser language, with English as the
manifest fallback. Changing language does not edit titles, markers or values,
change decimal notation, or alter list/board calculations.

### Privacy

The only stored preference is the language. The `storage` permission is
needed for Chrome's built-in sync. No card data is stored or sent to a server
by the extension; it reads the visible Trello DOM and loads packaged
translation files. No analytics, tracking, advertising or remote code.
See the [privacy policy](./docs/index.html).

### Install for development and test

1. Open `chrome://extensions` and enable Developer mode.
2. Choose Load unpacked and select this repository's root directory.
3. Open a Trello board with sample cards (e.g. `Task (0.5) [1.5]`). Try all
   three popup options, reopen the popup and verify that existing tabs update.
   Check the card picker, tooltips, decimal values, and list and board totals.
4. Run `node --test test/i18n.test.js` for the localization unit tests.
5. Run `python3 -m http.server 8000` from the root and open
   `http://localhost:8000/test/test-harness.html` in a browser for the
   existing DOM harness and localization regression checks. The harness
   uses simulated storage and Trello DOM; it does not test live Trello saves.
