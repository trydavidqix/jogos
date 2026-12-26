from casa import *

def paredes(i):
    usar('parede_1')
    for s in [-1,1]:
        if i==2:
            for j in range(6):
                for e in [-1,1]:
                    pedra((e*(3.46+.12*(j%2)),.232+.43*j,s*(2.54+.12*((j+1)%2))),(.69+.26*((j+1)%2),.458,.693+.21*(j%2)),j*13+3*e+7*s)
        elif i==3:
            for e in [-1,1]:
                viga((e*3.48,.022,s*2.636),(e*3.39,H,s*2.638),.358,P,.351,.049,curva=(-e*.041,0,s*.044),talhe=True)
                viga((e*3.41,.2,s*2.71),(e*2.981,.904,s*2.81),.139,MEL,.17)
            viga((-3.563,.137,s*2.838),(3.569,.153,s*2.838),.21,ESC,.249,curva=(0,-.041,0),talhe=True)
            viga((s*3.76,.126,-2.698),(s*3.76,.153,2.699),.22,P,.22,curva=(s*.038,.051,0))
        else:
            for x in [-2.947,2.947]:
                viga((x,0,s*2.807),(x*.987,H-.17,s*2.749),.196,AZ,.201,.032,curva=(.052,0,0))
                caixa((x*.986,H-.265,2.802*s),(.37,.256,.406),P,.042)
            for j in range(-4,5):
                x=.766*j
                viga((x,.114,2.542*s),(x,.228,3.015*s),.16,P,.166)
            viga((-3.33,.115,2.847*s),(3.33,.112,2.847*s),.22,MEL,.325,curva=(0,-.042,0))
            viga((s*3.76,.096,-2.718),(s*3.76,.13,2.724),.168,MEL,.225)

def empena2():
    usar('empena_1',s=(1,.76,1))
    for k in [-1,1]:
        viga((k*3.742,.05,0),(k*3.683,2.452,0),.166,P,.193,curva=(0,0,.053),talhe=True)
        for e in [-1,1]:
            viga((k*3.72,.05,.058*e),(k*3.735,1.14,1.06*e),.137,MEL,.136)
def telhado2():
    usar('telhado_1',s=(1.07,.76,1))
    # Beiral duplo de madeira pintada com cachorros que sobressaem.
    for e in [-1,1]:
        for x in [-4.25,-2.12,0,2.12,4.25]:
            viga((x,-.35,e*3.6),(x,-.402,e*4.06),.19,P,.203,talhe=True)
        viga((-4.729,-.367,3.683*e),(4.756,-.35,3.683*e),.154,AZ,.164,.022,curva=(0,-.142,0))
def telhado3():
    usar('telhado_1')
    # Trapeira com óculo e uma água curta que penetra a maior.
    p=V((.616,.0,2.29))
    filas=[]
    for z in [1.207,2.488]:
        filas.append([(.616+u,y,z) for u,y in [(-1.045,.24),(1.045,.24),(1.044,1.582),(0,2.151),(-1.045,1.582)]])
    perfil(filas,CREME,.063,mat=0,quina=False)
    def f(x,z): return 1.4+.88*(1-(abs(x-.616)/1.326)**1.37)+.15*(z-2.407)**2
    telhas(.616,2.746,7,5,2.964,f,1,.124)
    tubo((.616,1.268,2.463),(.616,1.268,2.552),.416,SOMBRA,N=n(20,14,9))
    argola((.616,1.268,2.557),.409,.094,P,N=n(22,16,9))
    for d in [X,Y]:
        viga(V((.616,1.268,2.58))-d*.372,V((.616,1.268,2.58))+d*.372,.061,MEL,.065)
    for s in [-1,1]:
        viga((.616+s*.876,.437,2.512),(.616+s*.936,1.704,2.512),.148,P,.186,talhe=True)
        viga((.616+s*1.38,1.313,2.872),(.616,2.158,2.872),.155,P,.226,curva=(0,.127,0))
        torno((s*4.47,3.79,0),[(0,.16),(.137,.25),(.33,.171),(.606,.053)],'c74725',9,.019)
    col((.616,1.186,2.066),(1.965,1.317,1.01))

def portal(i):
    duplo=i==2
    w=.926 if duplo else .585
    caixa((0,1.082,-.087),(2*w+.178,2.163,.358),SOMBRA,.037)
    for s in [-1,1]:
        if duplo:
            for j in range(5): pedra((s*1.06,.181+j*.362,.106),(.324,.38,.508),j+4*s)
        else:
            viga((s*.745,.01,.095),(s*.697,2.277,.081),.23,P,.424,.054,talhe=True)
            caixa((s*.737,.274,.104),(.337,.531,.498),MEL,.055)
        for y in [.448,1.478]:
            viga((s*(w+.014),y,.205),(s*w*.302,y-.022,.21),.106,FE if duplo else ANIL,.079,.014)
            if D.l==0:
                for u in [.35,.823]: tubo((s*u*w,y-.013,.227),(s*u*w,y-.013,.269),.033,OURO,.026,7)
        if duplo or s>0:
            tubo((s*.213,1.119,.148),(s*.213,1.119,.281),.067,FE,.044)
            if D.l<2: argola((s*.213,1.036,.273),.092,.022,OURO)
    if duplo:
        arco(0,1.769,.067,w,.423,.241,.413,'998376')
        for k in range(9):
            a=pi*(k+.5)/9
            linhas=[]
            for t in [a-.161,a+.161]:
                linhas.append([((w+u)*cos(t),1.764+(.42+u)*sin(t),z) for u,z in [(-.019,-.118),(.275,-.118),(.275,.346),(-.019,.346)]])
            perfil(linhas,PEDRA[(k*2)%7],.027,mat=1)
    else:
        viga((-.993,2.253,.081),(.978,2.254,.075),.254,MEL,.495,.046,curva=(0,-.06,0),talhe=True)
        for j in range(-2,3): viga((.182*j,1.733,.129),(.182*j+.177,2.109,.121),.048,MEL,.056,.01)
        viga((-.644,1.711,.15),(.631,1.699,.146),.113,P,.129)
    N=8 if duplo else 5
    for j in range(N):
        x=w*((j+.5)/N*2-1)
        h=1.77+.441*sqrt(1-(x/w)**2) if duplo else 1.712
        viga((x,.098,.117),(x*.991,h,.118),1.925*w/N,cor(P if duplo else AZ,1.08+.22*vari(j)),.138,.016,talhe=True)
    pedra((0,.078,.243),(2*w+.53,.154,.773),5)
    col((0,1.079,.082),(w*2+.346,2.153,.409))

def janela_extra(i):
    alta=i==2
    w=.538 if alta else .769
    h=1.35 if alta else 1.085
    caixa((0,.17+h*.5,-.036),(w*2+.046,h,.363),SOMBRA,.034)
    for s in [-1,1]:
        viga((w*s,.145,.131),((w+.012)*s,h+.259,.158),.16,MEL,.268,.025,talhe=True)
        a=-s*(.669 if alta else .4); m=rot(a)
        p=V(((w+.061)*s,.0,.249))
        for j in range(n(3,3,1)):
            dx=.189 if D.l<2 else .564
            caixa(p+m@V((s*(j+.5)*dx,h*.5+.176,0)),(dx-.005,h-.03*vari(j),.105),cor(AZ if alta else MEL,.945+.136*vari(j)),.018,m,.007)
        for j in range(2 if alta else n(6,4,2)):
            y=.338+j*(h-.33)/(1 if alta else n(5,3,1))
            caixa(p+m@V((s*.284,y,.07)),(.564,.105,.069),ANIL if alta else P,.014,m)
        viga((s*w*.375,.191,.167),(s*w*.4,h+.124,.166),.055,P,.071,.011)
        if not alta:
            caixa((w*s,.117,.354),(.154,.235,.521),P,.032)
    viga((-.19-w,.164,.212),(.19+w,.165,.191),.173,CREME if alta else MEL,.531,.038,talhe=True)
    viga((-w,h*.667+.173,.171),(w,h*.667+.16,.174),.076,MEL,.074)
    if alta:
        # Rebaixo escuro segue o arco e fecha a bandeira.
        perfil([[(w*cos(pi*k/12),h+.124+.239*sin(pi*k/12),z) for k in range(13)] for z in [-.151,.074]],SOMBRA)
        arco(0,h+.153,.098,w,.255,.148,.346,P)
        arco(0,h+.149,.063,w-.049,.179,.088,.245,MEL)
        viga((-w,h+.152,.099),(w,h+.152,.096),.203,ANIL,.178)
    else:
        viga((-w-.264,h+.223,.147),(w+.264,h+.206,.144),.177,P,.424,.041,curva=(0,.051,0),talhe=True)
        caixa((0,.316,.471),(1.633,.239,.295),AZ,.045,ruido=.018)
        caixa((0,.438,.46),(1.734,.093,.379),ANIL,.02)
        caixa((0,.481,.47),(1.555,.023,.274),ESC,.008)
    col((0,.171+h*.5,.109),(2*w+.28,h+.216,.453))

def varanda(i):
    w=1.712 if i==1 else 2.71
    for s in [-1,1]:
        x=s*(w-.144)
        viga((x,-.923,-.06),(x,-.153,1.066),.202,P,.193,curva=(0,.007,-.103),talhe=True)
        viga((x,-.181,-.131),(x,-.174,1.413),.192,ESC,.204)
        viga((x,.852,-.035),(x,.845,1.17),.125,MEL,.147)
        for z in [.123,1.193]:
            viga((x,-.123,z),(x*1.018,1.019,z),.164,P,.16,.026,talhe=True)
            caixa((x*1.018,1.019,z),(.211,.108,.223),MEL,.022)
        col((x,.405,.603),(.12,.846,1.14))
    for j in range(6 if not D.l else 2):
        dz=1.41/(6 if not D.l else 2)
        viga((-w,-.046,(j+.5)*dz-.071),(w,-.04,(j+.5)*dz-.071),.123,cor(MEL,.851+.157*vari(j)),dz-.006,.012,curva=(0,-.037,0))
    for y in [.157,.883]:
        viga((-w,y,1.191),(w,y-.027,1.19),.143,P,.16,.026,curva=(0,-.044,.037),talhe=True)
    N=9 if i==1 else 6
    for j in range(N):
        x=(w-.156)*((j+.5)*2/N-1)
        if i==1:
            viga((x,.162,1.193),(x*.994,.868,1.217),.089,AZ,.103,.015,curva=(0,.016,.034))
        else:
            for e in [-1,1]:
                viga((x-e*.397,.183,1.188),(x+e*.392,.82,1.21),.083,MEL,.088,.016)
    col((0,-.084,.614),(w*2,.166,1.388))
    col((0,.415,1.206),(w*2,.844,.129))

def chamine_extra(i):
    if i==2:
        caixa((0,1.248,0),(.843,2.492,.819),CREME,.113,ruido=.065,seg=2)
        for j in range(4):
            pedra((.352-.16*(j%2),1.73+.178*j,.313),(.357,.201,.278),j)
        for y in [2.216,2.47]: caixa((0,y,0),(1.048,.163,1.013),'c74725',.046,ruido=.012)
        for e in [-1,1]:
            viga((.584*e,2.78,0),(0,3.112,0),.144,BARRO[2],1.143)
            for s in [-1,1]: caixa((e*.367,2.716,s*.331),(.154,.441,.176),CAL,.024)
        tubo((0,3.15,-.622),(0,3.157,.622),.144,BARRO[1])
    else:
        torno(O,[(0,.613),(1.523,.47),(1.649,.629),(1.899,.63)],CAL,oval=.76,ond=.04,b=.035)
        for s in [-1,1]:
            torno((s*.276,1.836,0),[(0,.239),(.843+.15*s,.196),(.883+.15*s,.258),(1.04+.15*s,.258)],BARRO[1 if s==1 else 3],b=.027)
            torno((s*.276,2.872+.15*s,0),[(0,.189),(.01,.179)],SOMBRA)
    col((0,1.367,0),(.868,2.734,.822))

def escada():
    for j in range(12):
        y=(j+1)*H/12
        z=(11-j)*.296
        caixa((0,y*.5,z),(1.502,y,.31),PEDRA[(j*3)%7],.033,ruido=.014)
        caixa((0,y-.042,z+.043),(1.61,.088,.356),PISO[j%11],.024,ruido=.009)
    for s in [-1,1]:
        for j in [0,5,11]:
            z=(11-j)*.296
            viga((s*.745,j*H/12,z),(s*.765,j*H/12+1.139,z),.129,P,.133,talhe=True)
        viga((s*.762,1.061,3.411),(s*.773,3.851,-.114),.138,MEL,.149,curva=(0,-.042,0))
    casco([(x,y,z) for x in [-.756,.756] for y,z in [(0,-.197),(H,-.197),(.204,3.432),(0,3.432)]])

def mao():
    viga((0,0,.019),(0,1.13,0),.18,ESC,.192,.032,talhe=True)
    viga((0,.137,.005),(0,1.036,.989),.182,P,.188,.041,curva=(0,.088,-.109),talhe=True)
    viga((0,1.07,-.044),(0,1.089,1.224),.202,MEL,.214,.036,talhe=True)
    casco([(x,y,z) for x in [-.099,.099] for y,z in [(0,-.062),(1.151,-.062),(1.151,1.138)]])
def barrote():
    viga((-1.5,.153,0),(1.5,.197,0),.24,MEL,.268,.033,curva=(0,-.076,.042),talhe=True)
    for x in [-1.23,1.22]: caixa((x,.142,.006),(.085,.271,.293),FE,.017)
def montar(i):
    pisos=[1,2,1,3,2,3][i-1]
    largura=[1,1.106,.905,.974,1.013,1.171][i-1]
    fundo=[1,1.088,.941,1.019,.98,1.096][i-1]
    s=(largura,1,fundo)
    l=L*largura; f=F*fundo
    entrada=[0,-1.47,.74,.03,1.278,-.856][i-1]
    vao=1.054 if i in (2,6) else .709
    alicerce(entrada,vao,largura,fundo)
    if not D.l: D.receita.append(['alicerce',[0,0,0],0,list(s),{'centro':entrada,'vao':vao}])
    for j in range(pisos):
        usar('parede_'+str([[1],[2,3],[2],[1,4,3],[2,4],[2,3,4]][i-1][j]),(0,j*H,0),s=s)
        a=j*H
        if not j:
            x=entrada
            usar('porta_2' if i in (2,6) else 'porta_3',(x,.003,f+.051))
            for u in ([-2.09,2.09] if i==4 else [1.569 if x<0 else -1.623]):
                usar('janela_'+str(i%3+1),(u,.64,f),s=(.816,.951,.92) if i==4 else (1,1,1))
        elif (i,j) in [(2,1),(4,2),(5,1),(6,1)]:
            x=0 if i in (4,6) else (1.284 if i==2 else -1.331)
            usar('varanda_2' if not x else 'varanda_1',(x,a,f+.015))
            usar('porta_1' if not x else 'porta_3',(x,a,f+.085))
            for u in ([-1.974,1.974] if not x else [-x*1.29]):
                usar('janela_2',(u,a+.662,f+.042),s=(.752,.82,.836))
        else:
            for e in [-1,1]: usar('janela_3',(1.472*e,a+.667,f+.04))
        for e in [-1,1]:
            if i==5 and e==1:
                if j: usar('porta_3',(l+.061,a,.748),pi/2)
                continue
            usar('janela_'+str((i+j+e)%3+1),(l*e,a+.671,.514*e),e*pi/2)
        usar('janela_'+str(1+j),(.96*(-1)**j,a+.68,-f),pi)
    r=[1,3,2,2,1,3][i-1]
    usar('empena_2' if r==2 else 'empena_1',(0,H*pisos,0),s=s)
    usar('telhado_'+str(r),(0,H*pisos,0),s=s)
    if r!=2: usar('janela_1',(l-.02,H*pisos+.24,0),pi/2,(.731,.731,.731))
    usar('chamine_'+str(2+i%2),((-1)**i*l*.718,H*pisos+(1.038 if r==2 else 1.507),-1.189))
    if i==5:
        usar('escada',(l+.822,.0,-.371),pi)
        caixa((l+.797,H-.12,.839),(1.653,.24,2.24),MEL,.048,ruido=.014)
        for z in [-.166,1.885]:
            viga((l+1.482,0,z),(l+1.512,H+.982,z),.185,P,.185,talhe=True)
            viga((l+1.482,1.897,z),(l+.616,H-.16,z),.169,ESC)
        viga((l+1.512,H+.918,-.236),(l+1.519,H+.922,1.966),.13,MEL,.157)
        viga((l-.064,H+.915,1.924),(l+1.561,H+.926,1.925),.13,MEL,.157)
        col((l+.797,H-.12,.839),(1.653,.24,2.24))
        col((l+1.512,H+.469,.85),(.144,.934,2.23))
def modulos():
    for i in [2,3,4]: peca('parede_'+str(i),paredes,i)
    for nome,fn in [('empena_2',empena2),('telhado_2',telhado2),('telhado_3',telhado3),('escada',escada),('mao_francesa',mao),('viga',barrote)]: peca(nome,fn)
    for i in [1,2]: peca('varanda_'+str(i),varanda,i)
    for i in [2,3]:
        for nome,fn in [('porta',portal),('janela',janela_extra),('chamine',chamine_extra)]: peca(nome+'_'+str(i),fn,i)
    for i in range(2,7): peca('casa_'+str(i),montar,i,guardar=False)