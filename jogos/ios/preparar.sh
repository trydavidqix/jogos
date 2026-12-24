#!/bin/sh
# Compila o jogo de navegador e copia o resultado para o app iOS.
# Não altera jogos/navegador: só lê essa pasta e escreve em jogos/ios.
set -eu

# O Xcode aberto pelo Dock não herda o PATH do terminal. O Node do Homebrew
# fica em /opt/homebrew/bin (Apple silicon) ou /usr/local/bin (Intel).
PATH="/opt/homebrew/bin:/usr/local/bin:/opt/homebrew/sbin:/usr/local/sbin${PATH:+:$PATH}"
export PATH

if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo "Não encontrei o Node. Instale o Node (por exemplo com Homebrew) e compile de novo." >&2
  exit 1
fi

IOS=$(CDPATH= cd -- "$(dirname "$0")" && pwd)
NAV=$(CDPATH= cd -- "$IOS/../navegador" && pwd)
WEB="$IOS/MarDeAmbar/Web"

if [ ! -x "$NAV/node_modules/.bin/vite" ]; then
  (cd "$NAV" && npm ci)
fi

(cd "$NAV" && npm run build)

rm -rf "$WEB"
mkdir -p "$WEB/ios"
cp -R "$NAV/dist/." "$WEB/"
cp "$IOS/web/toque.js" "$IOS/web/toque.css" "$WEB/ios/"

python3 - "$WEB/mundo.html" <<'PY'
from pathlib import Path
import sys

pagina = Path(sys.argv[1])
html = pagina.read_text(encoding="utf-8")
html = html.replace(
    'content="width=device-width, initial-scale=1"',
    'content="width=device-width, initial-scale=1, viewport-fit=cover, maximum-scale=1, user-scalable=no"',
)
injecao = (
    '<link rel="stylesheet" href="/ios/toque.css">\n'
    '<script src="/ios/toque.js"></script>\n'
)
if "/ios/toque.js" not in html:
    html = html.replace("</body>", injecao + "</body>")
pagina.write_text(html, encoding="utf-8")
PY

# O Xcode às vezes não recopía a pasta Web se só o conteúdo mudou.
find "$WEB" -exec touch {} +

echo "Jogo web preparado em $WEB"
