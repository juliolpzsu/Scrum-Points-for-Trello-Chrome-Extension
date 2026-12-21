# Política de privacidad — Scrum Points for Trello

**Fecha de entrada en vigor:** 14 de agosto de 2026

## Resumen

Scrum Points for Trello **no recoge ni transmite datos de las tarjetas**.
Solo almacena la preferencia de idioma. No tiene servidor propio. No usa
analítica, ni rastreo, ni publicidad.

## Categorías de datos recogidas

La única preferencia almacenada es el idioma de la extensión. El permiso
`storage` permite guardarla con `chrome.storage.sync`. No se realizan
peticiones a servidores externos: los catálogos de idioma se cargan
desde la propia extensión.

## Cómo funciona

Toda la lógica se ejecuta localmente, en el navegador del usuario, leyendo
únicamente el título de las tarjetas ya visibles en la página de Trello
que el propio usuario tiene abierta, para mostrar insignias y totales.
Esa información nunca sale del navegador ni se guarda en ningún sitio
(ni `localStorage`, ni `chrome.storage`, ni cookies propias).

## Con quién se comparte

La extensión no comparte datos de tarjetas. Chrome puede sincronizar la
preferencia de idioma entre dispositivos del mismo perfil, si está habilitada la sincronización.

## Almacenamiento

Solo se guarda la preferencia de idioma (automático, inglés o español)
en `chrome.storage.sync`. No se guarda información de los tableros.

## Cambios en esta política

Si en el futuro la extensión añadiera alguna función que implique
recoger o almacenar datos, esta página se actualizará antes de publicar
esa versión y se reflejará también en la ficha de la Chrome Web Store.

## Contacto

Para dudas o incidencias, abre un issue en el repositorio del proyecto:
https://github.com/juliolpzsu/Scrum-Points-for-Trello-Chrome-Extension/issues

---

*Este archivo es el borrador de la política. Antes de enviar la
extensión a revisión debe publicarse en una URL pública sin necesidad
de iniciar sesión (por ejemplo, GitHub Pages) y enlazarse desde el
dashboard del Chrome Web Store, con el mismo contenido en los tres
sitios: aquí, el dashboard y el comportamiento real del código.*
