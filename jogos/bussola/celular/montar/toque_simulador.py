#!/usr/bin/env python3
"""Toque, pressão longa e tecla Escape no Simulator, via Quartz. Sem pacotes extra."""
from __future__ import annotations

import subprocess
import sys
import time


def osa(script: str) -> str:
    return subprocess.check_output(["osascript", "-e", script], text=True).strip()


def ativar() -> None:
    subprocess.check_call(["osascript", "-e", 'tell application "Simulator" to activate'])
    time.sleep(0.4)


def geometria() -> tuple[float, float, float, float]:
    """Devolve x, y, largura, altura da janela do Simulator em pontos."""
    bruto = osa(
        'tell application "System Events" to tell process "Simulator" '
        "to get {position, size} of window 1"
    )
    # formato: x, y, w, h
    nums = [float(p.strip()) for p in bruto.replace("{", "").replace("}", "").split(",")]
    if len(nums) != 4:
        raise SystemExit(f"geometria inesperada: {bruto}")
    return nums[0], nums[1], nums[2], nums[3]


def ecra_para_rato(nx: float, ny: float) -> tuple[float, float]:
    """nx, ny em 0..1 no ecrã do aparelho (origem no canto superior esquerdo)."""
    x, y, w, h = geometria()
    # A janela tem barra de título; o conteúdo fica abaixo.
    barra = 28.0
    margem = 8.0
    cx = x + margem + nx * max(w - 2 * margem, 1.0)
    cy = y + barra + ny * max(h - barra - margem, 1.0)
    return cx, cy


def rato(tipo: str, x: float, y: float) -> None:
    # CGEvent via python3 + Quartz, presente no macOS com pyobjc do sistema? Nem sempre.
    # Fallback: osascript click at, e para pressão longa repetimos o clique.
    if tipo == "move":
        osa(
            "tell application \"System Events\" to tell process \"Simulator\" "
            f"to set position of mouse to {{{int(x)}, {int(y)}}}"
        )
        return
    subprocess.check_call(
        [
            "osascript",
            "-e",
            "tell application \"System Events\" to tell process \"Simulator\" "
            f'to click at {{{int(x)}, {int(y)}}}',
        ]
    )


def quartz_disponivel() -> bool:
    try:
        import Quartz  # type: ignore

        return True
    except Exception:
        return False


def evento(tipo, x, y) -> None:
    import Quartz  # type: ignore

    ponto = Quartz.CGPointMake(x, y)
    ev = Quartz.CGEventCreateMouseEvent(None, tipo, ponto, Quartz.kCGMouseButtonLeft)
    Quartz.CGEventPost(Quartz.kCGHIDEventTap, ev)


def tocar(nx: float, ny: float, segundos: float = 0.05) -> None:
    ativar()
    x, y = ecra_para_rato(nx, ny)
    if quartz_disponivel():
        import Quartz  # type: ignore

        evento(Quartz.kCGEventMouseMoved, x, y)
        evento(Quartz.kCGEventLeftMouseDown, x, y)
        time.sleep(segundos)
        evento(Quartz.kCGEventLeftMouseUp, x, y)
    else:
        rato("click", x, y)
        if segundos > 0.2:
            time.sleep(segundos)


def escape() -> None:
    ativar()
    subprocess.check_call(
        [
            "osascript",
            "-e",
            'tell application "System Events" to key code 53',
        ]
    )


def rodar() -> None:
    ativar()
    # Device > Orientation / Rotate no Simulator (inglês) ou equivalente.
    tentativas = [
        'tell application "System Events" to tell process "Simulator" to click menu item "Landscape Left" of menu 1 of menu item "Orientation" of menu "Device" of menu bar 1',
        'tell application "System Events" to tell process "Simulator" to click menu item "Landscape Right" of menu 1 of menu item "Orientation" of menu "Device" of menu bar 1',
        'tell application "System Events" to tell process "Simulator" to click menu item "Rotate Left" of menu "Device" of menu bar 1',
        'tell application "System Events" to tell process "Simulator" to click menu item "Rodar para a esquerda" of menu "Dispositivo" of menu bar 1',
        'tell application "System Events" to keystroke (ASCII character 28) using command down',
        'tell application "System Events" to key code 123 using command down',
    ]
    ultimo = None
    for script in tentativas:
        try:
            osa(script)
            return
        except subprocess.CalledProcessError as erro:
            ultimo = erro
            print(f"rodar falhou: {erro}", file=sys.stderr)
    # Sem menu: Cmd-Left no Simulator, via System Events.
    try:
        ativar()
        osa(
            'tell application "System Events" to tell process "Simulator" '
            "to key code 123 using command down"
        )
        return
    except subprocess.CalledProcessError as erro:
        ultimo = erro
    raise SystemExit(f"não consegui rodar o simulador: {ultimo}")


def main() -> int:
    if len(sys.argv) < 2:
        print("uso: toque_simulador.py tocar nx ny [s] | escape | rodar", file=sys.stderr)
        return 2
    cmd = sys.argv[1]
    if cmd == "tocar":
        nx = float(sys.argv[2])
        ny = float(sys.argv[3])
        seg = float(sys.argv[4]) if len(sys.argv) > 4 else 0.08
        tocar(nx, ny, seg)
        return 0
    if cmd == "escape":
        escape()
        return 0
    if cmd == "rodar":
        rodar()
        return 0
    print(f"comando desconhecido: {cmd}", file=sys.stderr)
    return 2


if __name__ == "__main__":
    raise SystemExit(main())
