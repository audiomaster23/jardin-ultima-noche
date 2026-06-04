#!/bin/zsh
set -e

cd "$(dirname "$0")"

PORT="${PORT:-8787}"
URL="http://localhost:${PORT}/index.html"

if command -v node >/dev/null 2>&1; then
  PORT="$PORT" node server.js >/tmp/jardin-ultima-noche-server.log 2>&1 &
elif command -v python3 >/dev/null 2>&1; then
  echo "Node no está instalado; se abrirá sin leaderboard general compartido."
  python3 -m http.server "$PORT" >/tmp/jardin-ultima-noche-server.log 2>&1 &
elif command -v python >/dev/null 2>&1; then
  echo "Node no está instalado; se abrirá sin leaderboard general compartido."
  python -m SimpleHTTPServer "$PORT" >/tmp/jardin-ultima-noche-server.log 2>&1 &
else
  echo "No se encontró Node ni Python. Abre index.html directamente con Google Chrome."
  exit 1
fi

sleep 1

if [ -d "/Applications/Google Chrome.app" ]; then
  open -a "Google Chrome" "$URL"
else
  echo "Google Chrome no está instalado. Abre esta URL manualmente: $URL"
fi

echo "Jardín Última Noche está corriendo en $URL"
echo "Si Node está instalado, el leaderboard general se guarda en scores-global.json."
echo "Cierra esta ventana para terminar el servidor."
wait
