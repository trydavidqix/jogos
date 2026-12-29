"""Ferramentas da oficina. Coordenadas de desenho como na aldeia (Y alto, Z para o passeio).
O BMesh usa Z alto. A rotação de meia volta para a frente -Z entra na saída."""
import bpy, bmesh, json, struct, random
from math import *
from mathutils import Vector as V, Matrix
from pathlib import Path
import numpy as np
from types import SimpleNamespace
from functools import lru_cache

ROOT=Path(__file__).resolve().parents[1]
import os
OUT=Path(os.environ.get('SAIDA',ROOT/'pecas'))
OUT.mkdir(parents=True,exist_ok=True)
CAL='ffe6bf'; CREME='ebbd92'; AZ='25518c'; ANIL='173257'; MEL='b56a36'
P='854122'; ESC='552c21'; OURO='e7a545'; FE='353343'; PANO='fff0c7'; SOMBRA='342536'
BARRO=['c44d28','db6031','e2793c','ce5526','c74725','ea793a']
PEDRA=['958176','ad9281','846f68','72666b','c1a590','998376','736571']
PISO=['dcbb98','f1d4ae','eac59d','d7b093','d1b195','e2be97','f3cd9c','b29079','b9987d','b69477','d0af8d']
X=V((1,0,0)); Y=V((0,1,0)); Z=V((0,0,1)); O=V((0,0,0)); T=tau
D=SimpleNamespace()
catalogo={}
cache={}
def n(a,b,c): return (a,b,c)[D.l]
def vari(i): return sin(i*31.78+1)*.64+sin(i*14.19+8)*.36
def rot(a): return Matrix.Rotation(a,3,'Y')
def cor(c,v=1):
    if type(c)==tuple: return (c[0],c[1]*v)
    return (c,v)
@lru_cache(None)
def linear(c):
    def f(x): return x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4
    return tuple(f(x/255.) for x in bytes.fromhex(c))
def fibra(d):
    return [13,2,14][max(range(3),key=lambda i:abs(d[i]))]
def tipo(c,e):
    if c in [CAL,CREME]: return 0
    if c in PEDRA: return 1
    if c in BARRO or c in ['873621','cb522c','c56033']: return 3
    if c in PISO: return 4
    if c in [FE,OURO,SOMBRA,'ffc55b','ffdc83','504757','427887','736770']: return 5
    if c in [PANO,'d33526','fff3d4','ed2058']: return 6
    return fibra(e)
def col(p,t,a=0):
    D.cols.append(['b',*p,*t,a])
def casco(ps):
    D.cols.append(['h',*[list(p) for p in ps]])
def cilindro(p,r,h):
    D.cols.append(['c',*p,r,h])
def bloco_col():
    lo,hi=limites(D.parts)
    col((lo+hi)*.5,(hi-lo)*.94)
def limites(parts):
    return (np.minimum.reduce([i[0].min(axis=0) for i in parts]),np.maximum.reduce([i[0].max(axis=0) for i in parts]))

# Uma ilha fechada por operação. Escultura no perfil e, opcionalmente, após o bisel.
def malha(vs,fs,c,b=0,mat=None,suave=.72,eixos=None,pincel=None,tingir=None,quina=True,seg=1):
    bm=bmesh.new()
    vs=[V(v) for v in vs]
    verts=[bm.verts.new((-x,z,y)) for x,y,z in vs]
    for f in fs: bm.faces.new([verts[j] for j in f])
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    if bm.calc_volume(signed=True)<0: bmesh.ops.reverse_faces(bm,faces=list(bm.faces))
    bm.normal_update()
    if b and D.l==0:
        arestas=[e for e in bm.edges if e.calc_face_angle()>.69]
        if arestas:
            bmesh.ops.bevel(bm,geom=arestas,offset=b,segments=seg,affect='EDGES',clamp_overlap=True,profile=.55)
    if pincel:
        for v in bm.verts:
            x,y,z=pincel(-v.co.x,v.co.z,v.co.y)
            v.co=(-x,z,y)
    if mat==8:
        # Elimina lascas menores que a precisão do importador de posições.
        bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.002)
    bm.normal_update()
    bmesh.ops.triangulate(bm,faces=list(bm.faces),quad_method='BEAUTY',ngon_method='EAR_CLIP')
    bm.normal_update()
    if not all(e.is_contiguous and e.is_manifold for e in bm.edges) or bm.calc_volume(signed=True)<=1e-12 or any(f.calc_area()<1e-12 for f in bm.faces):
        raise ValueError((D.nome,D.l,'ilha inválida',vs[:3]))
    D.ilhas+=1
    bm.verts.index_update()
    def volta(p): return V((-p.x,p.z,p.y))
    coords=[volta(v.co) for v in bm.verts]
    m=eixos or Matrix.Identity(3)
    loc=[m.transposed()@v for v in coords]
    lo=V(map(min,zip(*loc))); hi=V(map(max,zip(*loc)))
    meio=(lo+hi)*.5; t=(hi-lo)*.5
    q=[tuple(max(-1,min(1,(v[i]-meio[i])/max(.00001,t[i]))) for i in range(3)) for v in loc]
    c,valor=cor(c)
    if mat is None: mat=tipo(c,m@t)
    rgb=linear(c)
    cores=[]
    for i,p in enumerate(coords):
        k=valor*(1+.035*q[i][1])
        u=[x*k for x in rgb]
        if tingir: u=tingir(p,u)
        cores.append(tuple(max(0,min(255,round(x*255))) for x in u)+(mat,))
    # Normais ponderadas por ângulo e área. Preservam o plano das faces largas.
    ns=[]
    for v in bm.verts:
        g=V((0,0,0))
        for loop in sorted(v.link_loops,key=lambda e:tuple(e.link_loop_next.vert.co)):
            g+=loop.face.normal*(loop.calc_angle()*loop.face.calc_area()**.34)
        ns.append(volta(g.normalized()))
    pts=[]; norm=[]; uv=[]; color=[]; ind=[]; ids={}
    # O bisel do BMesh não garante ordem de criação das faces.
    # Ordenar sem inverter o enrolamento preserva byte a byte o GLB regenerado.
    def chave(f):
        return tuple(sorted(tuple(v.co) for v in f.verts))
    for f in sorted(bm.faces,key=chave):
        normal=volta(f.normal)
        d=m.transposed()@normal
        axis=max(range(3),key=lambda i:abs(d[i]))
        a,j=[(2,1),(0,2),(0,1)][axis]
        anel=list(f.verts)
        primeiro=min(range(3),key=lambda j:tuple(anel[j].co))
        for v in anel[primeiro:]+anel[:primeiro]:
            k=v.index
            sm=suave if ns[k].dot(normal)>.12 else 0
            nt=normal.lerp(ns[k],sm).normalized()
            tex=(q[k][a],q[k][j]) if quina else (0.,0.)
            key=(k,tex,tuple(nt))
            if key not in ids:
                ids[key]=len(pts)
                pts.append(tuple(coords[k])); norm.append(tuple(nt)); uv.append(tex); color.append(cores[k])
            ind.append(ids[key])
    D.parts.append((np.array(pts,'<f4'),np.array(norm,'<f4'),np.array(uv,'<f4'),np.array(color,'u1'),np.array(ind,'<u4')))
    bm.free()

def perfil(filas,c,b=0,fechado=False,segmentar=False,**kw):
    l=len(filas); k=len(filas[0])
    faces=[]
    for i in range(l if fechado else l-1):
        for j in range(k):
            a=i*k; h=(i+1)%l*k; f=(j+1)%k
            faces.append((a+j,a+f,h+f,h+j))
    if segmentar:
        for i in [0,k*(l-1)]:
            for j in range(k//2-1): faces.append([i+j,i+j+1,i+k-2-j,i+k-1-j])
    elif not fechado: faces.extend([list(range(k)),list(range(k*(l-1),k*l))])
    malha([p for fila in filas for p in fila],faces,c,b,**kw)

def caixa(p,t,c,b=.022,a=0,ruido=0,**kw):
    m=rot(a) if type(a)!=Matrix else a
    x,y,z=V(t)*.5
    def vert(u,v,w):
        k=u*11+v*5+w+sum(p)
        return V(p)+m@V((u*x+ruido*vari(k),v*y+ruido*vari(k+5),w*z+ruido*vari(k+9)))
    perfil([[vert(u,v,w) for u,w in [(-1,-1),(1,-1),(1,1),(-1,1)]] for v in [-1,1]],c,min(b,min(t)*.35),eixos=m,**kw)

def base(d):
    y=V(d).normalized()
    x=y.cross(Z if abs(y.z)<.92 else X).normalized()
    return Matrix((x,y,x.cross(y))).transposed()
def viga(a,h,w,c=P,d=None,b=.024,curva=O,talhe=False):
    a=V(a); h=V(h); d=d or w; m=base(h-a)
    linhas=[]
    ts=[0,.24,.68,1] if D.l<2 and (talhe or V(curva).length) else [0,1]
    if talhe and not D.l: ts=[0,.17,.22,.29,.72,1]
    for i,t in enumerate(ts):
        fila=[]
        for j,(u,v) in enumerate([(-1,-1),(1,-1),(1,1),(-1,1)]):
            k=.5+.032*vari(j+i*2+a.z)
            if t==.22 and j==2: k=.29
            fila.append(a.lerp(h,t)+m@V((u*w*k,0,v*d*k))+V(curva)*sin(pi*t))
        linhas.append(fila)
    perfil(linhas,c,min(b,min(w,d)*.32),eixos=m,mat=tipo(c[0] if type(c)==tuple else c,h-a))

def torno(p,pr,c,N=None,b=0,dir=Y,oval=1,ond=0,fechado=False,**kw):
    m=base(dir); N=N or n(16,10,7)
    filas=[]
    for j,item in enumerate(pr):
        h,r,*off=item
        dx,dz=off or (0,0)
        fila=[]
        for i in range(N):
            a=T*i/N; k=r*(1+ond*(sin(3*a+.4*h)+.38*cos(5*a-h)))
            fila.append(V(p)+m@V((dx+cos(a)*k,h,dz+sin(a)*k*oval)))
        filas.append(fila)
    perfil(filas,c,b,fechado,eixos=m,quina=False,**kw)
def tubo(a,h,r,c=P,r2=None,N=None,**kw):
    d=V(h)-V(a)
    torno(a,[(0,r),(d.length,r2 or r)],c,N or n(9,7,5),dir=d,mat=tipo(c[0] if type(c)==tuple else c,d),**kw)
def corda(pts,r,c,N=None,fechado=False,**kw):
    N=N or n(7,5,4)
    ps=list(map(V,pts))
    filas=[]; u=None
    for i,p in enumerate(ps):
        d=(ps[(i+1)%len(ps)] if fechado or i<len(ps)-1 else p)-(ps[i-1] if fechado or i else p)
        d.normalize()
        if u is None: u=d.cross(Y if abs(d.y)<.9 else Z)
        u=(u-d*u.dot(d)).normalized(); v=d.cross(u)
        filas.append([p+r*(u*cos(T*k/N)+v*sin(T*k/N)) for k in range(N)])
    perfil(filas,c,fechado=fechado,quina=False,**kw)
def argola(p,r,b,c=FE,dir=Z,N=None):
    m=base(dir)
    N=N or n(16,10,7)
    corda([V(p)+m@V((r*cos(T*i/N),0,r*sin(T*i/N))) for i in range(N)],b,c,fechado=True,suave=1)
def pedra(p,t,i=0,c=None,a=0):
    x,y,z=V(t)*.5
    m=rot(a)
    filas=[]
    pontos=[(-1,-.58),(-.69,-1),(.72,-1),(1,-.5),(1,.64),(.58,1),(-.74,1),(-1,.52)] if D.l<2 else [(-1,-1),(1,-1),(1,1),(-1,1)]
    for h in [-1,1]:
        fila=[]
        for j,(u,v) in enumerate(pontos):
            k=i*9+4*j+h
            fila.append(V(p)+m@V((x*(u+.092*vari(k)),y*(h+.12*vari(k+2)),z*(v+.1*vari(k+3)))))
        filas.append(fila)
    perfil(filas,c or PEDRA[(i*7+i//2)%len(PEDRA)],min(.064,min(t)*.155),mat=1,eixos=m,suave=.84)

def juntar(partes):
    offs=0; ix=[]
    for p in partes:
        ix.append(p[4]+offs); offs+=len(p[0])
    return tuple(np.concatenate(a) for a in list(zip(*partes))[:4])+(np.concatenate(ix),)

def usar(nome,p=(0,0,0),a=0,s=(1,1,1),fisica=True):
    # Reutiliza a geometria aprovada, inclusive o nível de distância correspondente.
    ge,cs,ilhas=cache[nome][D.l]
    r=np.array(rot(a),'<f4'); p=np.array(p,'<f4'); s=np.array(s,'<f4')
    xyz=(ge[0]*s)@r.T+p
    norm=(ge[1]/s)@r.T
    norm/=np.linalg.norm(norm,axis=1)[:,None]
    rgba=ge[3]
    if abs(sin(a))>.707:
        rgba=rgba.copy()
        rgba[ge[3][:,3]==13,3]=14
        rgba[ge[3][:,3]==14,3]=13
    D.parts.append((xyz,norm,ge[2],rgba,ge[4]))
    D.ilhas+=ilhas
    if fisica:
        for q in cs:
            if q[0]=='b': col((q[1:4]*s)@r.T+p,q[4:7]*s,q[7]+a)
            if q[0]=='c': cilindro((q[1:4]*s)@r.T+p,q[4]*min(s[0],s[2]),q[5]*s[1])
            if q[0]=='h': casco((q[1:]*s)@r.T+p)
    if not D.l: D.receita.append([nome,p.tolist(),a,s.tolist()])

def glb(nome,lods,ancora):
    # Atributos explícitos: COLOR_0 em UNORM8 linear, sem conversão sRGB no exportador.
    buf=bytearray()
    g=dict(asset=dict(version='2.0',generator='Blender '+bpy.app.version_string+' / Talha'),scene=0,
           scenes=[dict(nodes=[0])],nodes=[dict(name=nome,children=[1,2,3])],meshes=[],accessors=[],bufferViews=[])
    def acc(arr,comp,fmt,normal=False,pos=False):
        i=len(g['accessors'])
        g['bufferViews'].append(dict(buffer=0,byteOffset=len(buf),byteLength=arr.nbytes,target=34963 if fmt=='SCALAR' else 34962))
        buf.extend(arr.tobytes())
        ac=dict(bufferView=i,componentType=comp,count=len(arr),type=fmt)
        if normal: ac['normalized']=True
        if pos: ac.update(min=arr.min(axis=0).tolist(),max=arr.max(axis=0).tolist())
        g['accessors'].append(ac)
        return i
    for l,((p,no,uv,co,ix),cols,ilhas) in enumerate(lods):
        nome_l='SM_'+nome+'_LOD'+str(l)
        sinal=np.array([-1,1,-1],'<f4')
        a=dict(POSITION=acc((p-ancora)*sinal,5126,'VEC3',pos=True),NORMAL=acc(no*sinal,5126,'VEC3'),
               TEXCOORD_0=acc(uv,5126,'VEC2'),COLOR_0=acc(co,5121,'VEC4',True))
        g['meshes'].append(dict(name=nome_l,primitives=[dict(attributes=a,indices=acc(ix,5125,'SCALAR'))]))
        g['nodes'].append(dict(name=nome_l,mesh=l))
    g['buffers']=[dict(byteLength=len(buf))]
    js=json.dumps(g,separators=(',',':')).encode()
    js+=b' '*(-len(js)%4)
    data=struct.pack('<4sIIII',b'glTF',2,28+len(js)+len(buf),len(js),0x4E4F534A)+js+struct.pack('<II',len(buf),0x004E4942)+buf
    file=OUT/(nome+'.glb')
    if not file.exists() or file.read_bytes()!=data: file.write_bytes(data)

def peca(nome,fn,*args,guardar=True):
    lods=[]
    D.receita=[]
    for l in range(3):
        D.nome=nome; D.l=l; D.parts=[]; D.cols=[]; D.ilhas=0
        random.seed(421)
        fn(*args)
        if not D.cols: bloco_col()
        lods.append((juntar(D.parts),D.cols,D.ilhas))
    if guardar: cache[nome]=lods
    lo,hi=limites([lods[0][0]])
    ancora=(lo+hi)*.5; ancora[1]=lo[1]
    glb(nome,lods,ancora)
    def para_godot(v): return ((np.array(v)-ancora)*[-1,1,-1]).round(5).tolist()
    cs=[]
    for c in lods[0][1]:
        if c[0]=='h': cs.append(['h',*map(para_godot,c[1:])])
        else: cs.append([c[0],*para_godot(c[1:4]),*map(float,c[4:])])
    tris=[len(g[4])//3 for g,_,_ in lods]
    catalogo[nome]=dict(tris=tris,ilhas=[i[2] for i in lods],tamanho=(hi-lo).tolist(),encaixe=para_godot(O),colisao=cs,partes=D.receita)
    print(nome,tris,len(cs),'col',flush=True)
def concluir():
    (OUT/('catalogo_'+os.environ.get('PARTE','0')+'.json')).write_text(json.dumps(catalogo,ensure_ascii=False,indent=1),encoding='utf8')
    print('Total',len(catalogo),'GLB',flush=True)