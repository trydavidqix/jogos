#!/usr/bin/env python3
"""Prova que o Mach-O é arm64 e que cada símbolo indefinido resolve no SDK ligado."""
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
        if partes:
            nomes.append(partes[-1])
    return nomes


def dylibs_ligadas(binario: Path) -> list[str]:
    saida = correr(["otool", "-L", str(binario)])
    libs = []
    for linha in saida.splitlines()[1:]:
        linha = linha.strip()
        if linha:
            libs.append(linha.split(" (")[0])
    return libs


def sdk_raiz(sdk: str) -> Path:
    caminho = correr(["xcrun", "--sdk", sdk, "--show-sdk-path"]).strip()
    return Path(caminho)


def candidatos_sdk(lib: str, raiz: Path) -> list[Path]:
    relativo = lib.lstrip("/")
    base = raiz / relativo
    nomes = [
        base,
        Path(str(base) + ".tbd"),
        base.parent / (base.name + ".tbd"),
    ]
    # UIKit.framework/UIKit -> UIKit.framework/UIKit.tbd
    if base.suffix == "":
        nomes.append(base.with_suffix(".tbd"))
    vistos: list[Path] = []
    for n in nomes:
        if n not in vistos:
            vistos.append(n)
    return vistos


def simbolos_de_ficheiro(caminho: Path) -> set[str]:
    nomes: set[str] = set()
    if not caminho.exists():
        return nomes
    if caminho.suffix == ".tbd" or caminho.name.endswith(".tbd"):
        texto = caminho.read_text(errors="ignore")
        for bruto in texto.replace(",", " ").replace("[", " ").replace("]", " ").split():
            if bruto.startswith("_") or bruto.startswith("$"):
                nomes.add(bruto)
                if not bruto.startswith("_"):
                    nomes.add("_" + bruto)
        return nomes
    for cmd in (["nm", "-gU", str(caminho)], ["xcrun", "dyld_info", "-exports", str(caminho)]):
        try:
            saida = correr(cmd)
        except (subprocess.CalledProcessError, FileNotFoundError):
            continue
        for linha in saida.splitlines():
            partes = linha.split()
            if partes:
                nomes.add(partes[-1])
        if nomes:
            break
    return nomes


def resolver(simbolo: str, definidos: set[str]) -> bool:
    if simbolo in definidos:
        return True
    if simbolo.startswith("_") and simbolo[1:] in definidos:
        return True
    if ("_" + simbolo) in definidos:
        return True
    return False


def main() -> int:
    sdk = "iphoneos"
    args = sys.argv[1:]
    if args and args[0] == "--sdk":
        if len(args) < 3:
            print("uso: provar_binario.py [--sdk iphoneos|iphonesimulator] <mach-o>", file=sys.stderr)
            return 2
        sdk = args[1]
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
    print(file_out)
    print(lipo_out)
    print(otool_hv)

    if "arm64" not in lipo_out and "arm64" not in file_out:
        print("FALHA: o binário não é arm64", file=sys.stderr)
        return 1
    if "x86_64" in lipo_out and "arm64" not in lipo_out:
        print("FALHA: o binário é só x86_64", file=sys.stderr)
        return 1

    raiz = sdk_raiz(sdk)
    print(f"SDK {sdk}: {raiz}")

    indefinidos = simbolos_indefinidos(binario)
    libs = dylibs_ligadas(binario)
    print("dylibs:")
    for lib in libs:
        print(f"  {lib}")

    definidos: set[str] = set()
    libs_lidas = 0
    for lib in libs:
        achados: set[str] = set()
        for cand in candidatos_sdk(lib, raiz):
            achados |= simbolos_de_ficheiro(cand)
        if achados:
            libs_lidas += 1
            definidos |= achados
        else:
            print(f"aviso: sem símbolos lidos para {lib}")

    em_falta = [s for s in indefinidos if not resolver(s, definidos)]

    # Reexportações Swift: o símbolo pode estar noutro .tbd do mesmo SDK.
    if em_falta:
        resto = set(em_falta)
        for tbd in raiz.rglob("*.tbd"):
            if not resto:
                break
            texto = tbd.read_text(errors="ignore")
            achados = {s for s in list(resto) if s in texto or s.lstrip("_") in texto}
            resto -= achados
        em_falta = sorted(resto)

    print(f"dylibs lidas no SDK: {libs_lidas}/{len(libs)}")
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
