from talha import *

# Cada maciço vem de uma ou mais lajes com plano de fratura e inclinação próprios.
GRANDES=[
 [(0,0,4.87,2.52,3.54,.23),(-1.73,.27,2.52,1.44,2.81,-.44)],
 [(0,0,2.72,4.18,2.899,-.293),(1.041,.41,1.711,2.514,2.206,.877),(-1.1,.3,1.623,1.196,1.95,.38)],
 [(0,0,5.741,1.702,3.392,-.573),(1.604,.437,3.141,1.083,3.302,.481)],
 [(0,0,4.148,3.447,4.106,.87),(-1.61,.111,2.38,1.88,2.711,.184),(1.163,1.293,2.74,1.097,2.261,.235)],
 [(0,0,3.625,2.203,3.317,.33),(1.573,-.44,3.317,2.858,2.889,.174)]]
PEQUENAS=[(1.364,.841,.92),(.96,.72,1.161),(.83,.423,.712),(1.71,.685,1.258),(.678,.53,.456),(.931,1.092,.859)]

def laje(x,z,w,h,d,a,i):
    N=n(10+i%3,9,7)
    m=rot(a)
    declive=.218*vari(i*3+12)
    def topo(u,v): return h*(.957+u*declive+v*.112*vari(i+5))
    def vert(j,t,k):
        ang=T*(j+.157*vari(i+5*j))/N
        r=(abs(cos(ang))**3.8+abs(sin(ang))**3.8)**(-1/3.8)
        k*=1+.128*vari(i+j*11)+.077*vari(i+j*3+t)
        u=cos(ang)*k*r+.174*t*vari(i*4)
        v=sin(ang)*k*r+.117*t*vari(i+7)
        y=topo(u,v)*t+(.081*h*vari(i+j*3+t) if 0<t<1 else 0)
        return V((x,0,z))+m@V((u*w*.5,y,v*d*.5))
    perf=[(0,.944),(.307,1.057),(.695,.965),(.834,.889),(1,.711)] if not D.l else ([(0,.947),(.44,1.023),(.779,.944),(1,.723)] if D.l==1 else [(0,1),(.62,.974),(1,.714)])
    filas=[[vert(j,t,k) for j in range(N)] for t,k in perf]
    def pintura(p,c):
        q=m.transposed()@(p-V((x,0,z)))
        alto=q.y/topo(q.x*2/w,q.z*2/d)
        falha=.047*sin(q.x*4+q.z*7+i)+.083*sin(q.z*5-q.x)
        mistura=max(0,min(1,(alto-.822+falha)*6.82))
        return [v*(1-.906*mistura)+musgo*mistura*(.83+.138*sin(q.z*7+i)) for v,musgo in zip(c,[.196,.248,.055])]
    def cinzel(px,py,pz):
        q=m.transposed()@(V((px,py,pz))-V((x,0,z)))
        y=q.y/h; u=q.x/w; v=q.z/d
        # Depressão da junta e lasca lateral, em escala local.
        fr=.109*exp(-((y-.615-.107*u)**2*85+(u-.314)**2*35))
        fr+=.077*exp(-((y-.396-.18*v)**2*223+(v+.157)**2*16))
        return V((x,0,z))+m@V((q.x*(1-fr),q.y,q.z*(1-fr)))
    perfil(filas,cor('998376',.998+.117*vari(i)),min(w,h,d)*.078,mat=8,quina=False,suave=.598,pincel=cinzel,tingir=pintura,seg=2)
    casco([cinzel(*p) for fila in (filas[0],filas[1],filas[-1]) for p in fila[::2]])

def macico(lajes,i):
    for j,args in enumerate(lajes): laje(*args,i*5+j)
def rochas():
    for i,ls in enumerate(GRANDES): peca('rocha_grande_'+str(i+1),macico,ls,i+1,guardar=False)
    for i,(w,h,d) in enumerate(PEQUENAS): peca('rocha_pequena_'+str(i+1),laje,0,0,w,h,d,.751*i,51+i,guardar=False)