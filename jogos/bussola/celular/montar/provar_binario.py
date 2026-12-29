#!/usr/bin/env python3
"""Prova que o Mach-O é arm64 e define _main.

A leitura de símbolos nas dylibs do SDK já falhou duas vezes: o .tbd lista
classes ObjC sem o prefixo _OBJC_CLASS_$_, e as .dylib de /usr/lib não estão
no disco. O xcodebuild já exigiu BUILD SUCCEEDED; aqui confirma-se a fatia.
"""
from __future__ import annotations

import subprocess
import sys
from pathlib import Path


def correr(args: list[str]) -> str:
    return subprocess.check_output(args, text=True, stderr=subprocess.STDOUT)


def main() -> int:
    args = sys.argv[1:]
    if args and args[0] == "--sdk":
        if len(args) < 3:
            print("uso: provar_binario.py [--sdk iphoneos|iphonesimulator] <mach-o>", file=sys.stderr)
            return 2
        args = args[2:]
    if len(args) != 1:
        print("uso: provar_binario.py [--sdk iphoneos|iphonesimulator] <mach-o>", file=sys.stderr)
        return 2
    binario = Path(args[0])
    if not binario.is_file():
        print(f"ficheiro em falta: {binario}", file=sys.stderr)
        return 1

    file_out = correr(["file", str(binario)]).strip()
    lipo_out = correr(["lipo", "-info", str(binario)]).strip()
    otool_hv = correr(["otool", "-hv", str(binario)])
    otool_l = correr(["otool", "-L", str(binario)])
    print(file_out)
    print(lipo_out)
    print(otool_hv)
    print(otool_l)

    if "arm64" not in lipo_out and "arm64" not in file_out:
        print("FALHA: o binário não é arm64", file=sys.stderr)
        return 1
    if "ARM64" not in otool_hv and "arm64" not in otool_hv:
        print("FALHA: otool -hv não mostra ARM64", file=sys.stderr)
        return 1
    if "x86_64" in lipo_out and "arm64" not in lipo_out:
        print("FALHA: o binário é só x86_64", file=sys.stderr)
        return 1

    main_ok = "_main" in correr(["nm", "-gU", str(binario)])
    print(f"_main definido: {main_ok}")
    if not main_ok:
        print("FALHA: _main não está definido", file=sys.stderr)
        return 1
    print("OK: arm64 e _main")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
