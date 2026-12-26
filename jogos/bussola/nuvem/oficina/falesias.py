"""Paredoes de rocha em camadas, com degraus, fendas e musgo no topo. uso: blender -b --python falesias.py -- semente"""
import sys,os,bpy,random
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from talha import *
from mathutils import noise
s=int(sys.argv[sys.argv.index('--')+1]); r=random.Random(s*97+5)
os.environ['PARTE']='falesia%d'%s
L=r.uniform(11,15); A=r.uniform(9,17); F=r.uniform(4.5,6.5)
# blocos encostados: uns altos, outros a servir de degrau
def ob(p,t,g):
    bpy.ops.mesh.primitive_cube_add(size=1,location=p,rotation=g); o=bpy.context.object; o.scale=t; return o
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete()
x=-L/2; os_=[]
while x<L/2:
    w=r.uniform(2.2,4.6); h=A*r.uniform(.62,1.); f=F*r.uniform(.72,1.)
    os_.append(ob((x+w/2,f*.1*r.uniform(-1,1),h/2-.6),(w*1.16,f,h+1.2),(r.uniform(-.09,.05),r.uniform(-.09,.09),r.uniform(-.34,.34))))
    if r.random()<.75:
        k=h*r.uniform(.2,.6); os_.append(ob((x+w*r.uniform(.3,.7),-f*.55,k/2-.6),(w*r.uniform(.6,1.1),f*r.uniform(.3,.55),k+1.2),(0,r.uniform(-.07,.07),r.uniform(-.4,.4))))
    x+=w*.86
bpy.ops.object.select_all(action='DESELECT')
for o in os_: o.select_set(True)
bpy.context.view_layer.objects.active=os_[0]; bpy.ops.object.join(); o=bpy.context.object
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
def mod(tipo_,**k):
    m=o.modifiers.new('m',tipo_)
    for a,b in k.items(): setattr(m,a,b)
    bpy.ops.object.modifier_apply(modifier='m')
mod('REMESH',mode='VOXEL',voxel_size=.11); mod('SMOOTH',factor=.6,iterations=4)
o.data.calc_loop_triangles()
ds=V((s*13.7,s*5.1,0))
# camadas de espessura desigual, cada uma mais saida ou mais recuada
bordas=[-2.]
while bordas[-1]<A+4: bordas.append(bordas[-1]+r.choice((.7,1.1,1.9,2.8,3.7))*r.uniform(.8,1.2))
sai=[r.uniform(-.34,.34) for _ in bordas]
def camada(z):
    for i in range(len(bordas)-1):
        if z<bordas[i+1]:
            t=min(1,max(0,(z-bordas[i])/.30)); t=t*t*(3-2*t)
            return sai[i-1]*(1-t)+sai[i]*t
    return 0
def faceta(q,esc,alt,forca):
    # talha: cada celula corta a pedra num plano inclinado proprio
    u=V((q.x*esc,q.y*esc,q.z*esc*alt)); d,pts=noise.voronoi(u); c=pts[0]
    n=noise.cell_vector(c*7.31+V((3.1,s,1.7)))-V((.5,.5,.5)); return (u-c).dot(n)*forca+(n.x)*forca*.45
me=o.data; me.update(); novo=[]
for v in me.vertices:
    p=v.co; nr=v.normal; q=p+ds; lado=max(0,1-max(0,nr.z)*1.5)
    w=q+noise.noise_vector(q*.45)*.55
    d=camada(p.z+.95*noise.noise(V((q.x*.13,q.y*.13,2.)))+.09*p.x)*lado
    d+=(faceta(w,.42,.55,.95)+faceta(w,1.05,.7,.26))*lado+noise.noise(q*2.3)*.035
    novo.append(p+nr*max(-.75,min(.7,d)))
for v,p in zip(me.vertices,novo): v.co=p
me.update(); mod('SMOOTH',factor=.35,iterations=2)
base_=me.copy(); lods=[]
for l,alvo in enumerate((9000,2400,620)):
    o.data=base_.copy(); mod('DECIMATE',ratio=min(1,alvo/(len(base_.polygons)*2))); m=o.data
    mod('TRIANGULATE'); m=o.data; m.update()
    ps=[];ns_=[];cs=[]
    for v in m.vertices:
        p=v.co; nz=v.normal; q=p+ds
        k=.86+.22*noise.noise(q*.5)+.10*sin(q.z*2.6+noise.noise(q*.3)*3)
        rgb=[a*k for a in linear('b3a08a')]
        m_=max(0,min(1,(nz.z-.52+.22*noise.noise(q*1.1))*4.2)); mus=[.150,.235,.045]
        rgb=[a*(1-m_)+b*m_*(.9+.25*noise.noise(q*.8)) for a,b in zip(rgb,mus)]
        ps.append((-p.x,p.z,p.y)); ns_.append((-nz.x,nz.z,nz.y)); cs.append([max(0,min(255,round(a*255))) for a in rgb]+[8])
    ix=[i for f in m.polygons for i in f.vertices]
    lods.append(((np.array(ps,'<f4'),np.array(ns_,'<f4'),np.zeros((len(ps),2),'<f4'),np.array(cs,'u1'),np.array(ix,'<u4')),[],1))
# frente do desenho e -Y do Blender: no kit (Z para fora) fica -Z, por isso roda meia volta
lods=[((g[0]*np.array([-1,1,-1],'<f4'),g[1]*np.array([-1,1,-1],'<f4'),*g[2:]),c,i) for g,c,i in lods]
lo,hi=limites([lods[0][0]]); anc=(lo+hi)*.5; anc[1]=0
glb('falesia_%d'%s,lods,anc)
catalogo['falesia_%d'%s]=dict(tris=[len(g[4])//3 for g,_,_ in lods],tamanho=(hi-lo).tolist()); concluir(); print('FALESIA',s,catalogo['falesia_%d'%s],flush=True)
