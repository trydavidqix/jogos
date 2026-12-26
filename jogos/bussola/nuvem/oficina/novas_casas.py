"""As seis casas noutras tintas. uso: blender -b --python novas_casas.py -- tinta"""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
import talha,casa,modulos
TINTAS={'verde':dict(AZ='3f6b3c',ANIL='2a4a2b',CAL='fff0cf',CREME='e9cf9c'),
 'vinho':dict(AZ='8c3a2c',ANIL='5c241f',CAL='f7d9ae',CREME='e0a878'),
 'ocre':dict(AZ='b9802f',ANIL='7a4f1f',CAL='dfe3d3',CREME='bccab8')}
t=sys.argv[sys.argv.index('--')+1]
for k,v in TINTAS[t].items():
    for m in (talha,casa,modulos): setattr(m,k,v)
guarda=talha.glb
def glb(nome,*a):
    if nome.startswith('casa_'): guarda(nome+'_'+t,*a)
talha.glb=glb
for m in (talha,casa,modulos): m.glb=glb
casa.piloto(); modulos.modulos()
for i in range(2,7): talha.peca('casa_'+str(i),modulos.montar,i)
talha.catalogo.clear() if False else None
import os; os.environ['PARTE']=t
c={k+'_'+t:v for k,v in talha.catalogo.items() if k.startswith('casa_')}; talha.catalogo.clear(); talha.catalogo.update(c); talha.concluir()
