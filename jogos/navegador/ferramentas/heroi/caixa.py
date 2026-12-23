"""Caixa do personagem no desenho de frente. caixa.py idade pasta"""
import sys, cv2
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent)); from dados import IDADES; from recorte import mascara, caixa
print(",".join(str(int(x)) for x in caixa(mascara(cv2.imread(str(Path(sys.argv[2]) / (IDADES[int(sys.argv[1])]["nome"] if sys.argv[1].isdigit() else sys.argv[1]) / "conceito.png"))))))
