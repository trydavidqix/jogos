"""Liga compressao VRAM (ASTC/ETC2) e mipmaps nas texturas 3D. O ceu HDR fica como esta.
Uso: python ferramentas/otimizar_texturas.py jogos/base3d  (depois: godot --headless --path ... --import)"""
import re, sys
from pathlib import Path

n = 0
for f in Path(sys.argv[1], "arte").rglob("*.import"):
    t = f.read_text(encoding="utf-8")
    if 'importer="texture"' not in t or ".hdr" in f.name:
        continue
    normal = 1 if "_nor_gl" in f.name else 0
    novo = re.sub(r"compress/mode=\d", "compress/mode=2", t)
    novo = re.sub(r"mipmaps/generate=\w+", "mipmaps/generate=true", novo)
    novo = re.sub(r"compress/normal_map=\d", f"compress/normal_map={normal}", novo)
    novo = re.sub(r"detect_3d/compress_to=\d", "detect_3d/compress_to=0", novo)
    if novo != t:
        f.write_text(novo, encoding="utf-8", newline="\n")
        n += 1
print(f"{n} texturas alteradas")
