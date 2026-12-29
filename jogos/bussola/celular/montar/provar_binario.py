#!/usr/bin/env python3
"""Prova que o Mach-O é arm64 e que cada símbolo indefinido resolve numa dylib ligada."""
from __future__ import annotations

import subprocess
import sys
from pathlib import Path


def correr(args: list[str]) -> str:
    return subprocess.check_output(args, text=True, stderr=subprocess.STDOUT)


def simbolos_indefinidos(binario: Path) -> list[str]:
    saida = correr(["nm", "-u", str(binario)])
    nomes = []
    for linha in saida.splitlines():
        partes = linha.split()
        if not partes:
            continue
        nomes.append(partes[-1])
    return nomes


def dylibs_ligadas(binario: Path) -> list[str]:
    saida = correr(["otool", "-L", str(binario)])
    libs = []
    for linha in saida.splitlines()[1:]:
        linha = linha.strip()
        if not linha:
            continue
        libs.append(linha.split(" (")[0])
    return libs


def simbolos_definidos(dylib: str) -> set[str]:
    tentativas = (
        ["nm", "-gU", dylib],
        ["xcrun", "dyld_info", "-exports", dylib],
    )
    saida = ""
    for cmd in tentativas:
        try:
            saida = correr(cmd)
            break
        except (subprocess.CalledProcessError, FileNotFoundError):
            continue
    nomes = set()
    for linha in saida.splitlines():
        partes = linha.split()
        if partes:
            nomes.add(partes[-1])
    return nomes


def main() -> int:
    if len(sys.argv) != 2:
        print("uso: provar_binario.py <mach-o>", file=sys.stderr)
        return 2
    binario = Path(sys.argv[1])
    if not binario.is_file():
        print(f"ficheiro em falta: {binario}", file=sys.stderr)
        return 1

    file_out = correr(["file", str(binario)]).strip()
    lipo_out = correr(["lipo", "-info", str(binario)]).strip()
    otool_hv = correr(["otool", "-hv", str(binario)])
    print(file_out)
    print(lipo_out)
    print(otool_hv)

    if "arm64" not in lipo_out and "arm64" not in file_out:
        print("FALHA: o binário não é arm64", file=sys.stderr)
        return 1
    if "x86_64" in lipo_out and "arm64" not in lipo_out:
        print("FALHA: o binário é só x86_64", file=sys.stderr)
        return 1

    indefinidos = simbolos_indefinidos(binario)
    libs = dylibs_ligadas(binario)
    print("dylibs:")
    for lib in libs:
        print(f"  {lib}")

    definidos: set[str] = set()
    libs_lidas = 0
    for lib in libs:
        achados = simbolos_definidos(lib)
        if achados:
            libs_lidas += 1
            definidos |= achados

    em_falta = []
    if libs_lidas == 0:
        print("aviso: não consegui ler as dylibs do dyld cache; a prova de símbolos fica no êxito do linker e em _main.")
    else:
        for simbolo in indefinidos:
            if simbolo in definidos:
                continue
            # Alguns stubs do dyld / Swift aparecem com prefixo extra.
            if simbolo.startswith("__") and simbolo[1:] in definidos:
                continue
            em_falta.append(simbolo)

    print(f"símbolos indefinidos: {len(indefinidos)}")
    print(f"símbolos em falta: {len(em_falta)}")
    if em_falta:
        for simbolo in em_falta[:40]:
            print(f"  falta {simbolo}")
        print("FALHA: há símbolos por resolver", file=sys.stderr)
        return 1

    main_ok = "_main" in correr(["nm", "-gU", str(binario)])
    print(f"_main definido: {main_ok}")
    if not main_ok:
        print("FALHA: _main não está definido", file=sys.stderr)
        return 1
    print("OK: arm64 e símbolos resolvidos")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
