from talha import *

# Encaixe do pavimento 7,40 × 5,60 m, passo vertical 2,80 m.
H=2.8
L=3.7
F=2.8
B=3.78

def parede():
    # Cal arredondada com ombros, base aberta e afundamentos localizados de colher.
    linhas=[]
    for y,r in [(0,.18),(.22,.15),(.64,.057),(1.54,.013),(2.28,-.022),(2.74,.005),(2.8,.015)][::1 if D.l<2 else 2]:
        pts=[]
        for i in range(n(64,40,24)):
            a=T*i/n(64,40,24); u=cos(a); v=sin(a)
            k=(abs(u)**10+abs(v)**10)**(-.1)
            pts.append(((L*k+r)*u,y,(F*k+r)*v))
        linhas.append(pts)
    def moldar(x,y,z):
        k=sin(x*2.18+z+y*.82)*.023+cos(3*z-y)*.022
        k-=.067*exp(-((x+.85)**2+(y-1.6)**2)*1.5)
        k+=.039*sin(y*1.65+z-x*.6)
        return x+k*x/L,y,z+k*z/F
    perfil(linhas,CAL,.05,suave=1,quina=False,pincel=moldar,seg=2)
    col((0,H/2,0),(7.39,H,5.6))

def alicerce(centro=-1.18,vao=.751,sx=1,sz=1):
    # Camadas desencontradas, retornos de canto e pedras de amarração.
    for j in range(4):
        a=j*pi/2; m=rot(a)
        w,d=(L*sx,F*sz) if j%2==0 else (F*sz,L*sx)
        for k in range(n(3,3,2)):
            count=round(w*2/[.85,1.02,1.18][k]) if D.l<2 else 5
            bordas=[(i/count-.5)*2*w+(.16*vari(15*i+5*k+j) if 0<i<count else 0)+(.08 if k==1 else -.07) for i in range(count+1)]
            for i,(l,r) in enumerate(zip(bordas,bordas[1:])):
                if j==0 and l<centro+vao and r>centro-vao:
                    if l<centro-vao: r=centro-vao
                    else: l=centro+vao
                    if r-l<.138: continue
                x=(l+r)/2
                if k==2 and (w-abs(x)>1.05 or (i+j)%3==0): continue
                if k==1 and i not in (0,count-1) and vari(4*i+j)<-.25: continue
                h=[.4,.32,.28][k]+.06*vari(11*i+5*k+j)
                dep=d+.047-.043*k-.18*(abs(x)/w)**7
                y=[.193,.51,.79][k]+.028*sin(i*7+j)
                pedra(m@V((x,y,dep)),(r-l+.018,h,.52-.052*k),i+19*k+31*j,a=a)
        col(m@V((0,.24,d)),(w*2,.48,.46),a)

def agua(x,z):
    t=max(0,1-abs(z)/B)
    return 2.52+3.38*(.19*t+.81*t**1.62)+(.17+.37*t)*(abs(x)/4.5)**2.4+.047*sin(x*1.27+.6)+.036*sin(z*1.1+x*.53)
def empena():
    filas=[]
    nx=n(14,10,6); nz=n(20,14,10)
    for i in range(nx+1):
        u=(2*i/nx-1)
        anel=[]
        for j in range(nz+1):
            z=2.765*(2*j/nz-1)
            x=u*(L-.406*(z/2.765)**8)
            anel.append((x,agua(x,z)-H-.077,z))
        filas.append(anel+[(x,-.091,z) for x,y,z in reversed(anel)])
    perfil(filas,CAL,.033,quina=False,suave=.87,segmentar=True)
    # Caibros entalhados e tirantes.
    for s in [-1,1]:
        x=s*3.71
        viga((x,.035,-2.61),(x,.048,2.61),.155,ESC,.18,curva=(0,-.045,0),talhe=True)
        for e in [-1,1]:
            viga((x,.04,1.18*e),(x,.89,1.65*e),.137,P)
        viga((3.49*s,2.93,0),(4.62*s,3.21,0),.32,P,.3,.052,talhe=True)
    casco([(x,y,z) for x in [-3.6,3.6] for y,z in [(0,-2.64),(0,2.64),(3.1,0)]])

def telhas(x0,w,nx,nz,mf,f,s,raio=.14):
    passo=w/nx
    # Tábua curva do forro espessa. As peças de barro são conchas fechadas.
    for lado in [s]:
        g=n(12,9,6)
        linhas=[]
        for i in range(n(13,9,6)+1):
            x=x0+w*(i/n(13,9,6)-.5)
            topo=[(x,f(x,z),lado*z-(.016 if lado==1 and not z else 0)) for z in [mf*j/g for j in range(g+1)]]
            linhas.append(topo+[(x,y-.175,z) for x,y,z in reversed(topo)])
        perfil(linhas,ESC,mat=14,suave=.68,quina=False,segmentar=True)
    for i in range(nx):
        xi=x0+(i+.5-nx*.5)*passo
        if D.l==2:
            if i%2: continue
            # Canal contínuo no nível distante.
            zt=[mf*1.02,mf*.69,mf*.33,-.011 if s==1 else 0]
            filas=[]
            for z in zt:
                filas.append([(xi+u*passo,f(xi+u*passo,z)+h,s*z) for u,h in [(-.55,-.03),(-.39,.086),(0,.14),(.39,.086),(.55,-.03)]])
            perfil(filas,cor(BARRO[(i+3)%6],.97),suave=.85,quina=False)
            continue
        for j in range(nz):
            if D.l and j%2: continue
            k=91*i+13*j+17*s
            tom=cor(BARRO[(i*3+j//3+int(2.5*vari(k))+7)%6],.994+.167*vari(k))
            z0=mf*(1-j/nz)+.092+.048*vari(k+5)
            z1=max(-.035,mf*(1-(j+n(1.19,2.21,2.21))/nz))
            perf=[]
            m=n(6 if j==0 else 4,3,2)
            for t in ([0,.072,1] if j==0 and not D.l else [0,1]):
                fila=[]
                for l in range(2 if not j and not D.l else 1):
                    for g in range(m+1):
                        u=g/m if not l else 1-g/m
                        a=pi*(u-.5)
                        dx=sin(a)*(.525-.06*t-.096*l)
                        z=z0+(z1-z0)*t+(.018*cos(a)+.012*vari(k+g))*(1-t)
                        x=xi+dx*passo+.013*vari(k+3)
                        y=f(x,min(z,mf))+.003+.084*(1-t)+(.012 if t==.072 else 0)
                        y+=raio*cos(a)*(1-.078*t-.32*l)+.015*vari(k+1)-.034*l
                        fila.append((x,y,s*z))
                # Fundo chato enterrado na água. Mantém as telhas de fiada fechadas.
                if j or D.l:
                    fila+=[(x,y-.068,z) for x,y,z in [fila[-1],fila[0]]]
                perf.append(fila)
            perfil(perf,tom,suave=.78,quina=False)

def telhado():
    f=lambda x,z:agua(x,z)-H
    for s in [-1,1]:
        telhas(0,9.02,19,8,B,f,s,.158)
        for e in [-1,1]:
            x=e*4.394
            filas=[]
            for j in range(n(13,8,5)+1):
                z=B*(1-j/n(13,8,5)); y=f(x,z)
                if not z and s==1: z=-.013
                filas.append([(x+u,y+v,s*z) for u,v in [(-.112,-.04),(.112,-.04),(.112,-.347),(-.112,-.347)]])
            perfil(filas,P,.038,mat=14,suave=.74)
        for i in range(-4,5):
            if D.l==2 and i%2: continue
            x=i*.99+.038*sin(i*2)
            viga((x,f(x,2.6)-.28,2.56*s),(x,f(x,B)-.218,3.88*s),.173,P,.208,.036,curva=(0,-.053,0),talhe=not D.l)
        filas=[]
        for j in range(10):
            x=(j/9-.5)*9
            filas.append([(x,f(x,B)+y,s*(B+z)) for y,z in [(-.08,-.14),(-.08,.04),(-.258,.04),(-.258,-.14)]])
        perfil(filas,cor(P,.86),.026,mat=13)
        for z in [1.32,2.47]:
            for e in [-1,1]:
                viga((3.31*e,f(3.31,z)-.48,z*s),(4.54*e,f(4.54,z)-.29,z*s),.215,ESC,.205,.032,talhe=True)
    N=n(14,11,6)
    for i in range(N):
        x=(i/N-.5)*9.16; x2=x+9.16/N+.07
        p=(x,f(x,0)+.084,0)
        q=(x2,f(x2,0)+.075,0)
        tubo(p,q,.248,cor(BARRO[(i*5)%6],1.04),.211,n(12,9,6),b=.018)
        if not D.l: tubo(p,V(p).lerp(V(q),.12),.265,'c56033',.263,12,b=.012)
    for s in [-1,1]:
        casco([(x,f(x,z)+dy,z*s) for x in [-4.47,4.47] for z in [0,1.9,B] for dy in [-.22,.04]])

def arco(x,y,z,w,h,b,d,c):
    filas=[]
    for i in range(n(16,10,6)+1):
        a=pi*i/n(16,10,6)
        filas.append([(x+(w+u)*cos(a),y+(h+u)*sin(a),z+v) for u,v in [(0,-d*.5),(b,-d*.5),(b,d*.5),(0,d*.5)]])
    perfil(filas,c,.025,mat=13 if c in [P,ESC,MEL,AZ] else None,suave=.85)

def porta():
    caixa((0,1.07,-.074),(1.6,2.14,.36),SOMBRA,.055)
    for j in [-1,1]:
        x=j*.772
        viga((x*1.06,0,.074),(x*.95,1.84,.086),.246,MEL,.43,.048,curva=(.029*j,0,0),talhe=True)
        pedra((x,.203,.127),(.376,.405,.46),j+3)
        caixa((x*.97,1.79,.084),(.369,.174,.47),P,.039)
    arco(0,1.78,.082,.625,.368,.224,.403,MEL)
    arco(0,1.78,.18,.598,.33,.067,.145,ESC)
    for i in range(5):
        x=(i-2)*.248
        h=1.77+.355*sqrt(1-(x/.635)**2)
        viga((x,.11,.115),(x*.994,h,.115),.239,cor(P,1.02+.18*vari(i)),.117,.015,talhe=not D.l)
    for y in [.483,1.566]:
        viga((-.62,y,.198),(.52,y+.018,.196),.111,ESC,.079)
        for i in [-1,1]:
            if not D.l: tubo((i*.437,y,.22),(i*.437,y,.252),.029,OURO,.021)
    if D.l<2:
        caixa((.337,1.096,.191),(.155,.219,.079),FE,.021)
        tubo((.337,1.14,.217),(.337,1.14,.303),.044,OURO)
        argola((.337,1.044,.297),.098,.023,OURO)
    pedra((0,.085,.324),(1.827,.17,.887),7,'ad9281')
    col((0,1.117,.054),(1.743,2.23,.428))
    col((0,.08,.364),(1.82,.16,.75))

def janela():
    # Vão escuro recuado, moldura talhada, par de portadas aberto em ângulos diferentes.
    caixa((0,.735,-.056),(1.213,1.294,.381),SOMBRA,.053)
    for e in [-1,1]:
        x=.601*e
        viga((x*1.02,.087,.164),(x*.956,1.408,.148),.169,P,.316,.034,talhe=True)
        viga((x*.77,.037,-.044),(x*.77,.189,.433),.128,ESC,.148)
        a=-e*(.33 if e>0 else .19); m=rot(a)
        p=V((.652*e,.0,.264))
        for i in range(n(3,3,1)):
            u=e*((i+.5)*.216 if D.l<2 else .324)
            h=1.119+.134*cos(u*3.2)+.052*vari(e*5+i)
            caixa(p+m@V((u,.744,0)),(.215 if D.l<2 else .64,h,.112),cor(AZ,1.05+.19*vari(i+5*e)),.023,m,.009)
        for y in [.37,1.083]:
            caixa(p+m@V((.326*e,y,.07)),(.637,.12,.064),cor(ANIL,1.3),.015,m)
            if not D.l:
                for u in [.096,.56]:
                    q=p+m@V((e*u,y,.102))
                    tubo(q,q+m@Z*.024,.022,OURO,.016,7)
        if D.l<2:
            viga(p+m@V((.1*e,.41,.068)),p+m@V((.54*e,1.037,.068)),.085,AZ,.052,.013)
    viga((-.881,1.401,.153),(.87,1.433,.14),.197,P,.397,.035,curva=(0,.06,0),talhe=True)
    viga((-.858,.169,.207),(.85,.174,.217),.153,MEL,.613,.032,talhe=True)
    viga((0,.217,.168),(.022,1.363,.171),.076,MEL,.081,.013)
    viga((-.55,.87,.17),(.55,.874,.168),.064,MEL,.076,.013)
    col((0,.765,.105),(1.49,1.439,.388))

def lampiao(p,k=1):
    p=V(p)
    torno(p,[(.07*k,.102*k),(.42*k,.149*k)],'ffdc83',6)
    torno(p,[(0,.062*k),(.069*k,.151*k),(.101*k,.146*k)],FE,8)
    torno(p,[(.411*k,.187*k),(.47*k,.2*k),(.565*k,.071*k),(.594*k,.044*k)],FE,8)
    if D.l<2:
        for i in range(6):
            v=V((cos(T*i/6),0,sin(T*i/6)))
            tubo(p+k*(v*.109+Y*.063),p+k*(v*.145+Y*.427),.013*k,FE,N=5)
        argola(p+Y*.63*k,.071*k,.014*k,OURO)

def alpendre():
    for s in [-1,1]:
        x=1.39*s
        pedra((x,.18,1.644),(.444,.393,.49),s+9)
        viga((x,.24,1.643),(x*.93,2.531,1.644),.247,P,.263,.043,curva=(s*.067,0,.025),talhe=True)
        viga((x,1.582,1.612),(.68*s,2.582,1.672),.163,MEL,.184,.023,curva=(s*.082,.026,0))
        viga((x,1.7,1.63),(x*.963,2.473,.804),.141,ESC,.136)
        viga((x,2.917,-.11),(x*.972,2.494,1.918),.176,P,.193,.023,curva=(0,-.052,0))
        caixa((x*.98,1.88,1.632),(.281,.104,.312),MEL,.024)
        col((x,1.12,1.61),(.27,2.24,.29))
    def f(x,z): return 2.983-.37*z+.081*z*z+.39*(cos(x*pi/3.67)**2)
    telhas(0,3.68,9,4,1.983,f,1)
    filas=[]
    for i in range(13):
        x=3.59*(i/12-.5)
        filas.append([(x,f(x,1.722)+y,1.722+z) for y,z in [(-.094,-.126),(-.094,.126),(-.382,.126),(-.382,-.126)]])
    perfil(filas,P,.037,mat=13)
    for s in [-1,1]:
        if not D.l: tubo((s*1.306,2.377,1.84),(s*1.306,2.377,1.894),.041,FE,.035)
    viga((-1.118,2.133,-.1),(-1.098,2.133,.564),.063,FE)
    lampiao((-1.113,1.517,.464),.93)
    col((0,2.68,.948),(3.51,.262,1.9))

def chamine():
    torno(O,[(0,.971),(.38,.969),(1.41,.822), (3.2,.733,.068,.015),(4.98,.609,.117,0),(6.47,.512,.028,-.08),(6.65,.58),(6.86,.572)],CAL,n(22,14,9),.056,ond=.055,suave=1,seg=2)
    for j in range(n(3,2,1)):
        for i in range(8):
            a=T*i/8+j*.42
            if j and vari(i+17*j)<.12: continue
            pedra((sin(a)*.874,.19+.338*j,cos(a)*.874),(.796,.385,.466),i+9*j,a=a)
    for j,(y,r,c) in enumerate([(6.43,.625,CREME),(6.59,.671,'c74725'),(6.78,.693,CREME)]):
        torno((0,y,0),[(0,r),(.092,r+.045),(.183,r)],c,n(16,12,8),.022,ond=.024)
    for i in range(5):
        a=i*T/5+.26
        caixa((cos(a)*.447,7.144,sin(a)*.447),(.212,.462,.232),CREME,.038,-a,.019)
    torno((0,7.32,0),[(0,.737),(.1,.77),(.21,.596),(.398,.28),(.537,.114)],'c74725',n(16,10,7),.032,ond=.031)
    torno((0,7.79,0),[(0,.118),(.118,.137),(.208,.066)],OURO,9)
    cilindro((0,1.5,0),.87,3)
    cilindro((0,5.23,0),.568,4.5)

def primeira():
    usar('parede_1')
    usar('alicerce')
    usar('empena_1',(0,H,0))
    usar('telhado_1',(0,H,0))
    usar('porta_1',(-1.18,0,F+.047))
    usar('alpendre',(-1.18,0,F+.057))
    usar('janela_1',(1.824,.615,F-.006))
    usar('janela_1',(L,.676,.267),pi/2)
    usar('janela_1',(-L,.61,1.092),-pi/2,(.79,.85,.85))
    usar('janela_1',(L-.026,3.05,0),pi/2,(.76,.76,.76))
    usar('janela_1',(.706,.758,-F),pi)
    usar('chamine_1',(-4.035,0,-.65))

def piloto():
    for nome,fn in [('parede_1',parede),('alicerce',alicerce),('empena_1',empena),('telhado_1',telhado),('porta_1',porta),('janela_1',janela),('alpendre',alpendre),('chamine_1',chamine),('casa_1',primeira)]: peca(nome,fn)