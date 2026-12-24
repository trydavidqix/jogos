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
cp "$IOS/web/toque.js" "$IOS/web/toque.css" "$IOS/web/qualidade.js" "$WEB/ios/"
cp "$IOS/web/inicio.html" "$WEB/inicio.html"

python3 - "$WEB" <<'PY'
from pathlib import Path
import re
import sys

raiz = Path(sys.argv[1])
paginas = ["mundo.html", "fase1.html", "fase2.html", "fase3.html", "fase4.html", "fase5.html", "fase6.html", "fase7.html"]
injecao = (
    '<link rel="stylesheet" href="/ios/toque.css">\n'
    '<script src="/ios/toque.js"></script>\n'
)
qualidade = '<script src="/ios/qualidade.js"></script>\n'
for nome in paginas:
    pagina = raiz / nome
    if not pagina.is_file():
        raise SystemExit(f"faltou {nome} no jogo compilado")
    html = pagina.read_text(encoding="utf-8")
    html = html.replace(
        'content="width=device-width, initial-scale=1"',
        'content="width=device-width, initial-scale=1, viewport-fit=cover, maximum-scale=1, user-scalable=no"',
    )
    if "/ios/qualidade.js" not in html:
        html = html.replace("<head>", "<head>\n" + qualidade, 1)
    if "/ios/toque.js" not in html:
        html = html.replace("</body>", injecao + "</body>")
    pagina.write_text(html, encoding="utf-8")

# Sombras menores só na cópia do app. O visual do PC continua no jogo de navegador.
for ficheiro in (raiz / "assets").glob("*.js"):
    texto = ficheiro.read_text(encoding="utf-8")
    novo = texto
    for antigo in (
        "shadow.mapSize.set(4096,4096)",
        "shadow.mapSize.set(4096, 4096)",
        "shadow.mapSize.set(3072,3072)",
        "shadow.mapSize.set(3072, 3072)",
        "shadow.mapSize.set(2560,2560)",
        "shadow.mapSize.set(2560, 2560)",
        "shadow.mapSize.set(2048,2048)",
        "shadow.mapSize.set(2048, 2048)",
        "shadow.mapSize.set(1536,1536)",
        "shadow.mapSize.set(1536, 1536)",
    ):
        novo = novo.replace(antigo, "shadow.mapSize.set(1024,1024)")
    if novo != texto:
        ficheiro.write_text(novo, encoding="utf-8")

# Fases 6 e 7 medem o canvas pela vista, sem ler devicePixelRatio.
# No iPad, qualidade.js pede uma escala menor só na cópia do app.
medida = re.compile(
    r"([\w$]+)=innerWidth,([\w$]+)=innerHeight,([\w$]+)\.setSize\(\1,\2,!1\)"
)
for ficheiro in (raiz / "assets").glob("fase*.js"):
    texto = ficheiro.read_text(encoding="utf-8")
    novo, n = medida.subn(
        r"\1=Math.max(320,innerWidth*(window.__escalaIos||1)|0),"
        r"\2=Math.max(200,innerHeight*(window.__escalaIos||1)|0),"
        r"\3.setSize(\1,\2,!1)",
        texto,
    )
    if n:
        ficheiro.write_text(novo, encoding="utf-8")
PY

# O Xcode às vezes não recopía a pasta Web se só o conteúdo mudou.
find "$WEB" -exec touch {} +

echo "Jogo web preparado em $WEB"
