# Jardín Última Noche

Tower defense web para teléfono y escritorio. El jugador coloca defensas vegetales en un tablero de 5 carriles por 9 columnas, recolecta chispas de energía, mejora o vende plantas y resiste oleadas infinitas que suben por ronda y capítulo.

## Cómo jugar

1. Da doble clic en `start.command`.
2. Se abrirá Google Chrome en `http://localhost:8787/index.html`.
3. Escribe tu nombre y presiona `Jugar`.
4. Toca una defensa en la barra lateral.
5. Toca una celda vacía del tablero para sembrarla.
6. Toca chispas amarillas para ganar energía.
7. Toca una defensa sembrada para mejorarla o venderla.

También puedes abrir `index.html` directamente en Google Chrome. Si lo abres directo como archivo, el juego funciona, pero el leaderboard general compartido requiere ejecutar `start.command`.

## Qué incluye

- Juego infinito por rondas y capítulos.
- Cinco defensas originales: Nopalito Punzón, Maíz Chispero, Flor Bocina, Chile Relámpago y Hongo Velador.
- Cinco tipos de enemigos, incluidos variantes rápidas, de apoyo, con escudo y jefe.
- Sistema de energía con regeneración pasiva, chispas táctiles, sobrecarga, generadores y mejoras.
- Cuatro fondos seleccionables que se ven más tensos conforme avanza la ronda.
- Leaderboard local con `localStorage`.
- Leaderboard general real para jugadores conectados al mismo servidor local.
- Botón para compartir reto con Web Share API cuando el navegador lo soporte, y fallback al portapapeles.
- PWA básica con manifest y service worker cuando se ejecuta por `localhost`.

## Leaderboard general

Para cuatro personas jugando un rato, el leaderboard general ya queda incluido sin cuentas externas:

1. En tu Mac, ejecuta `start.command`.
2. La ventana mostrará una URL local y, si tu red lo permite, una URL tipo `http://192.168.x.x:8787/index.html`.
3. Tus amigos deben estar en la misma WiFi y abrir esa URL en Google Chrome desde sus teléfonos.
4. Todos los puntajes enviados desde esa URL se guardan en `scores-global.json`.

Este modo cuesta $0 y funciona mientras tu Mac siga encendida, el servidor esté abierto y todos estén en la misma red. No es un servicio público de internet; para jugar desde redes distintas sí haría falta publicar el servidor o usar un servicio externo.

La integración sigue aceptando un servidor externo si después quieres publicarlo:

```html
<script>
  window.JARDIN_GLOBAL_SCORE_ENDPOINT = "https://tu-servidor.example.com/scores";
</script>
<script src="game.js"></script>
```

El endpoint debe:

- Responder `GET` con `{ "scores": [{ "name": "Ana", "score": 1230, "round": 9, "date": "2026-06-03T00:00:00.000Z" }] }` o con un arreglo equivalente.
- Aceptar `POST` con `{ "name": "...", "score": 123, "round": 4, "date": "..." }`.

Sin servidor HTTP, el panel general no comparte datos entre teléfonos y el leaderboard local seguirá funcionando en cada navegador.

## Compartir con amigos

La forma más sencilla para jugar los cuatro al mismo tiempo es no mandar el ZIP durante la partida: una persona ejecuta `start.command` y comparte la URL local que aparece en la terminal. Para mandar el juego completo después, comparte `JardinUltimaNoche.zip`.

## Publicar en GitHub Pages

También puede publicarse como sitio estático en GitHub Pages. En ese modo tus amigos solo abren el link en Chrome y tu computadora no tiene que quedarse prendida. El leaderboard local funciona en cada teléfono; el leaderboard general compartido queda desactivado salvo que configures un endpoint externo.

Archivos que debe publicar GitHub Pages:

- `index.html`
- `styles.css`
- `game.js`
- `icon.svg`
- `manifest.webmanifest`
- `service-worker.js`
- `.nojekyll`

## Referencias

MDN Web Docs. (2026). *Window: localStorage property*. https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage

MDN Web Docs. (2026). *Web Share API*. https://developer.mozilla.org/en-US/docs/Web/API/Web_Share_API

MDN Web Docs. (2026). *Service Worker API*. https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API

Proyecto Juego. (2026). *Jardín Última Noche source files* [Archivos fuente locales]. `/Users/luisantonionietoalanis/Desktop/current/Juego`
