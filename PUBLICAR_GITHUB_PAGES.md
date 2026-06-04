# Publicar Jardín Última Noche en GitHub Pages

Este documento deja el proyecto listo para publicarse como sitio estático en GitHub Pages sin depender de que la computadora local quede prendida.

## Estado actual del proyecto

- El juego está preparado como sitio estático con `index.html`, `styles.css`, `game.js`, `icon.svg`, `manifest.webmanifest` y `service-worker.js`.
- Se agregó `.nojekyll` para que GitHub Pages sirva los archivos estáticos sin procesarlos con Jekyll.
- Se agregó `.gitignore` para no subir ZIPs, capturas, carpetas antiguas, archivos del sistema ni puntajes locales.
- Hay un repositorio Git local inicializado en esta carpeta.
- Existe un commit local inicial: `a1fec77 Publish Jardin Ultima Noche`.
- El leaderboard global queda desactivado automáticamente en GitHub Pages; el leaderboard local sigue funcionando por teléfono/navegador.

## Lo que no debo hacer por ti

No voy a crear una cuenta de GitHub, crear un correo desechable ni guardar contraseñas. Motivos:

- Una cuenta de GitHub representa una identidad y requiere verificación de correo.
- GitHub documenta que los correos de servicios desechables no se pueden verificar.
- Guardar contraseñas o credenciales por ti sería inseguro.

## Crear la cuenta de GitHub

1. Abre `https://github.com/signup`.
2. Crea una cuenta personal gratuita.
3. Usa un correo real al que puedas entrar.
4. Verifica el correo cuando GitHub lo pida.
5. Guarda tus datos en tu gestor de contraseñas, no dentro del proyecto.

## Crear el repositorio

1. En GitHub, crea un repositorio nuevo.
2. Nombre recomendado: `jardin-ultima-noche`.
3. Visibilidad recomendada: `Public`, porque GitHub Pages en repos públicos funciona con GitHub Free.
4. No agregues README, `.gitignore` ni licencia desde GitHub, porque el proyecto ya tiene esos archivos.
5. Copia la URL HTTPS del repo, por ejemplo:

```text
https://github.com/tu_usuario/jardin-ultima-noche.git
```

## Subir desde esta carpeta

Cuando tengas la URL del repo, desde esta carpeta se ejecuta:

```bash
git remote add origin https://github.com/tu_usuario/jardin-ultima-noche.git
git push -u origin main
```

Si Git pide usuario/contraseña:

- Usuario: tu usuario de GitHub.
- Contraseña: GitHub normalmente requiere token personal o autenticación del sistema, no la contraseña normal.

## Activar GitHub Pages

1. Entra al repositorio en GitHub.
2. Abre `Settings`.
3. Entra a `Pages`.
4. En `Build and deployment`, elige:
   - Source: `Deploy from a branch`
   - Branch: `main`
   - Folder: `/(root)`
5. Guarda.
6. Espera a que GitHub publique el sitio.
7. El link quedará con este formato:

```text
https://tu_usuario.github.io/jardin-ultima-noche/
```

## Qué compartir con tus amigos

Comparte el link de GitHub Pages. Tus amigos solo abren el link en Google Chrome desde el teléfono. No descargan nada y tu computadora no necesita estar prendida.

## Limitación aceptada

En GitHub Pages el juego es estático. Eso significa:

- Sí funciona el juego.
- Sí funciona el leaderboard local de cada teléfono.
- No funciona un leaderboard global compartido, porque eso requiere un servidor o base de datos externa.

## Registro de movimientos realizados

- Se revisó que `gh` no está instalado.
- Se revisó que el conector de GitHub no tiene repositorios instalados disponibles.
- Se intentó comprobar automatización con Chrome; Chrome no estuvo disponible para este entorno.
- Se inicializó Git localmente.
- Se creó un commit local con los archivos necesarios para publicación.
- Se ajustó `game.js` para no llamar `/api/scores` cuando el juego esté hospedado en GitHub Pages.

## Referencias

GitHub. (2026). *Creating an account on GitHub*. https://docs.github.com/get-started/quickstart/creating-an-account-on-github

GitHub. (2026). *Adding an email address to your GitHub account*. https://docs.github.com/en/account-and-profile/setting-up-and-managing-your-personal-account-on-github/managing-email-preferences/adding-an-email-address-to-your-github-account

GitHub. (2026). *What is GitHub Pages?* https://docs.github.com/en/pages/getting-started-with-github-pages/about-github-pages

GitHub. (2026). *Creating a GitHub Pages site*. https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site

GitHub. (2026). *Configuring a publishing source for your GitHub Pages site*. https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
