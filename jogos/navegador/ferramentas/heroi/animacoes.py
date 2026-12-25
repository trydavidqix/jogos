# Executado no contexto de monta.py. Metros, frente -Y, cima +Z.
# Os clipes são in-place. Só o jogo desloca a raiz no mundo.
# O exportador glTF só amostra quadros inteiros. A base de 60 preserva
# os 0,35 s da freada e todas as chaves originalmente marcadas a 30 Hz.
FPS = math.lcm(FPS, 20)
sc.render.fps = FPS
REP = {b.name: b.bone.matrix_local.to_3x3() for b in arm.pose.bones}
_IDENT = Quaternion()
_B = arm.data.bones
_LADOS = (("E", 1), ("D", -1))


def giro(x=0, y=0, z=0):
    """Graus nos eixos do desenho, antes da mudança de base do osso."""
    return (Quaternion((0, 0, 1), math.radians(z))
            @ Quaternion((0, 1, 0), math.radians(y))
            @ Quaternion((1, 0, 0), math.radians(x)))


def _cor(n):
    return COR.get(n, _IDENT)


# Mãos livres: os mesmos clipes sem cana, com o braço direito solto. Cada um só
# grava o braço direito (nome_livre); o jogo junta-o ao clipe normal.
LIVRE = False
_ESP = ("fechoE", "fechoD", "pesca", "dedos")


def pose(d, desl=(0, 0, 0)):
    r = {}
    for n, ang in d.items():
        if n in _ESP:
            continue
        if n in REP:
            r[n] = giro(*ang)
        else:
            r[n + "E"] = giro(*ang)
            r[n + "D"] = giro(ang[0], -ang[1], -ang[2])
    for b in arm.pose.bones:
        n = b.name
        if n not in r and n.startswith(("mola_", "dedos", "polegar")):
            r[n] = Quaternion()
            continue
        pai = b.parent.name if b.parent else ""
        q = _cor(pai).inverted() @ r.get(n, _IDENT) @ _cor(n)
        m = REP[n]
        r[n] = (m.inverted() @ q.to_matrix() @ m).to_quaternion()
    if callable(globals().get("curvar")):
        dedos = d.get("dedos")
        r.update(curvar("E", dedos or d.get("fechoE", .35)))
        r.update(curvar("D", dedos or d.get("fechoD", .35), agarra=not LIVRE))
    global _PESCA2
    _PESCA2 = d.get("pesca", 0)
    if _PESCA2:
        for n, q in curvar("E", agarra=True).items():
            r[n] = r[n].slerp(q, _PESCA2)
    return r, desl


_PESCA2 = 0
FALTA = {}


def _dois_ossos(lado, pulso, cot):
    """Cotovelo e pulso possiveis para um pulso pedido; `cot` diz para onde dobra."""
    ombro = arm.pose.bones["braco"+lado].matrix.translation.copy()
    L1, L2 = _B["braco"+lado].length, _B["antebraco"+lado].length
    eixo = pulso - ombro
    dist = min(eixo.length, (L1+L2)*.985)
    eixo.normalize()
    x = (L1*L1 - L2*L2 + dist*dist) / (2*dist)
    polo = cot - ombro + Vector((.10 if lado == "E" else -.10, .02, -.12))*_L
    polo = (polo - eixo*polo.dot(eixo)).normalized()
    return ombro, ombro + eixo*x + polo*math.sqrt(max(0, L1*L1-x*x)), ombro + eixo*dist


def _aplica(rot, lado, ombro, cotovelo, fim, mao, peso):
    P = arm.pose.bones
    cot0 = P["antebraco"+lado].matrix.translation.copy()
    pul0 = P["mao"+lado].matrix.translation.copy()

    def mundo(n, antes, depois):
        return antes.normalized().rotation_difference(depois.normalized()) @ P[n].matrix.to_quaternion()
    qs = {"braco"+lado: mundo("braco"+lado, cot0-ombro, cotovelo-ombro),
          "antebraco"+lado: mundo("antebraco"+lado, pul0-cot0, fim-cotovelo), "mao"+lado: mao}
    pai, pq = "ombro"+lado, P["ombro"+lado].matrix.to_quaternion()
    for n, q in qs.items():
        local = (pq @ (REP[pai].inverted() @ REP[n]).to_quaternion()).inverted() @ q
        if local.dot(rot[n]) < 0:
            local = -local
        rot[n] = rot[n].slerp(local, peso)
        pai, pq = n, q


def _segura_cabo(rot, nome):
    """As duas maos no cabo: a esquerda procura-o e, se o braco nao chega, a direita aproxima-se."""
    P = arm.pose.bones
    g = PEG["E"]
    for volta in range(3):
        bpy.context.view_layer.update()
        md = P["maoD"].matrix @ _B["maoD"].matrix_local.inverted()
        alvo = md @ Vector(noc({1: -.050, 2: -.066, 3: -.076, 4: -.080}[IDADE]))
        ta = (md.to_3x3() @ Vector(DIR)).normalized()
        cot = P["antebracoE"].matrix.translation.copy()
        fa = alvo - cot
        for _ in range(4):
            fa = (fa - ta*fa.dot(ta)).normalized()
            novo = Matrix((fa, ta, fa.cross(ta)*g["lado"])).transposed()
            rm = novo @ Matrix((g["f"], g["t"], g["p"])).transposed().inverted()
            pulso = alvo - rm @ Vector(g["c"] - g["O"])
            ombro, cotovelo, fim = _dois_ossos("E", pulso, cot)
            fa = fa*.4 + (fim - cotovelo).normalized()*.6
        falta = pulso - fim
        if falta.length < .002 or volta == 2:
            break
        pd = P["maoD"].matrix.translation.copy() - falta*1.08*_PESCA2**2
        o2, c2, f2 = _dois_ossos("D", pd, P["antebracoD"].matrix.translation.copy())
        _aplica(rot, "D", o2, c2, f2, P["maoD"].matrix.to_quaternion(), 1)
        for n in ("bracoD", "antebracoD", "maoD"):
            P[n].rotation_quaternion = rot[n]
    if _PESCA2 > .85:
        FALTA[nome] = max(FALTA.get(nome, 0), falta.length)
    _aplica(rot, "E", ombro, cotovelo, fim, (rm @ REP["maoE"]).to_quaternion(), min(1, _PESCA2*1.06))


def acao(nome, dur, f, ciclo=True, so=None):
    ac = bpy.data.actions.new(nome)
    ad = arm.animation_data_create()
    ad.action = ac
    passos = max(2, round(dur * FPS))
    ant = {}
    for i in range(passos + 1):
        rot, ds = pose(*f(0 if ciclo and i == passos else i / passos))
        if _PESCA2:
            for b in arm.pose.bones:
                b.rotation_quaternion = rot[b.name]
            arm.pose.bones["anca"].location = REP["anca"].inverted() @ Vector(ds)
            _segura_cabo(rot, nome)
        for b in arm.pose.bones:
            q = rot[b.name]
            if b.name in ant and q.dot(ant[b.name]) < 0:
                q = -q
            ant[b.name] = q
            b.rotation_quaternion = q
            if so is None or b.name in so:
                b.keyframe_insert("rotation_quaternion", frame=i)
        an = arm.pose.bones["anca"]
        an.location = REP["anca"].inverted() @ Vector(ds)
        if so is None:
            an.keyframe_insert("location", frame=i)
    ad.action = None
    tr = ad.nla_tracks.new()
    tr.name = nome
    tr.strips.new(nome, 0, ac)
    tr.mute = True


def _idade(*valores):
    return valores[IDADE - 1]


def _p(n):
    return _B[n].head_local.copy()


def _graus(q):
    return tuple(map(math.degrees, q.to_euler("XYZ")))


def _local(d, n, pai, mundo):
    # Inverso exato da conversão em pose(). O roll do Blender fica em REP.
    nome_pai = _B[n].parent.name
    d[n] = _graus(_cor(nome_pai) @ pai.inverted() @ mundo @ _cor(n).inverted())


def _s(t):
    return math.sin(math.tau * t)


def _c(t):
    return math.cos(math.tau * t)


def _hermite(u, a, b, va=0, vb=0):
    return a + (b-a)*u*u*(3-2*u) + u*(1-u)*((1-u)*va-u*vb)


def _curva(t, *chaves):
    """Tangentes nulas nas pausas, contínuas nos trechos de passagem."""
    if t <= chaves[0][0]:
        return chaves[0][1]
    for i, (x, y) in enumerate(chaves[1:], 1):
        if t <= x:
            a, b = chaves[i-1]
            def tang(j):
                if j == 0 or j == len(chaves)-1:
                    return 0
                x0, y0 = chaves[j-1]
                x1, y1 = chaves[j]
                x2, y2 = chaves[j+1]
                l, r = (y1-y0)/(x1-x0), (y2-y1)/(x2-x1)
                return 2*l*r/(l+r) if l*r > 0 else 0
            return _hermite((t-a)/(x-a), b, y, (x-a)*tang(i-1), (x-a)*tang(i))
    return chaves[-1][1]


def _gesto(t, a, b, c, e):
    return _curva(t, (a, 0), (b, 1), (c, 1), (e, 0))


_BAL = _idade(1.32, 1.12, .94, .78)
_L = sum(_B[n+s].length for s, _ in _LADOS for n in ("coxa", "perna"))/2
_PIVO = _p("anca")
_BAIXO = Vector((0, 0, -1))
_SOLO, _BICO, _CALCANHAR = {}, {}, {}
for _lado, _sg in _LADOS:
    _torno = _p("pe"+_lado)
    # A sola do desenho não é perfeitamente simétrica.
    _sapato = v[(v[:, 0]*_sg > 0) & (v[:, 2] < _torno.z)]
    _solo = float(_sapato[:, 2].min())
    _BICO[_lado] = _torno.y-float(_sapato[:, 1].min())
    _CALCANHAR[_lado] = float(_sapato[:, 1].max())-_torno.y
    _SOLO[_lado] = Vector((_p("coxa"+_lado).x + _sg*_L*.086,
                           _p("coxa"+_lado).y, _torno.z - _solo + .00015))


_PLANTA = False  # em bicos dos pés os dedos ficam assentes e o pé roda sobre a planta


def _bico(s, ang):
    r = _p("pe"+s) - _p("ponta"+s)
    return _SOLO[s] + giro(ang) @ r - r, ang


def _pernas(d, desloc, pes):
    """Alvos absolutos de tornozelo e inclinação do sapato, sem esticar ossos."""
    base = giro(*d["anca"])
    ds = Vector(desloc)
    juntas = {}
    for s, sg in _LADOS:
        alvo = pes[s][0]
        topo = _PIVO + base @ (_p("coxa"+s)-_PIVO)
        a, b = _B["coxa"+s].length, _B["perna"+s].length
        # Abaixar a bacia inteira antes de resolver as duas pernas preserva
        # os dois apoios. O limite suave mantém uma reserva de flexão.
        h = topo + ds - alvo
        limite = math.sqrt(max(0, ((a+b)*.992)**2 - h.x*h.x - h.y*h.y))
        dif = limite - h.z
        zona = _L*.025
        ds.z += min(0, dif) - max(0, zona-abs(dif))**2/(4*zona)
        juntas[s] = topo, a, b
    for s, sg in _LADOS:
        topo, a, b = juntas[s]
        alvo, ang, *dedo = pes[s]
        d["ponta"+s] = (-(dedo[0] if dedo else (1 if _PLANTA else .6)*max(0, ang)), 0, 0)
        eixo = alvo - (topo + ds)
        dist = eixo.length
        eixo.normalize()
        polo = Vector((sg*.105, -1, 0))
        frente = (polo - eixo*eixo.dot(polo)).normalized()
        proj = (a*a - b*b + dist*dist)/(2*dist)
        joelho = eixo*proj + frente*math.sqrt(max(0, a*a-proj*proj))
        coxa = (_p("perna"+s)-_p("coxa"+s)).rotation_difference(joelho)
        perna = (_p("pe"+s)-_p("perna"+s)).rotation_difference(eixo*dist-joelho)
        _local(d, "coxa"+s, base, coxa)
        _local(d, "perna"+s, coxa, perna)
        _local(d, "pe"+s, perna, giro(ang))
    return d, tuple(ds)


def _pes():
    return {s: (_SOLO[s].copy(), 0) for s, _ in _LADOS}


def _arco(s, y, altura, ang=0, x=0):
    # Ângulo positivo desce a ponta. Dar folga ao sapato grande na saída.
    a = math.radians(ang)
    borda = _BICO[s] if ang > 0 else _CALCANHAR[s]
    folga = abs(math.sin(a))*borda - (1-math.cos(a))*_p("pe"+s).z
    return _SOLO[s] + Vector((x*_L, y*_L, max(altura*_L, folga))), ang


def _rola(s, ang, dedo):
    """Quanto o tornozelo muda para o ponto de apoio ficar parado no chão.

    `ang` < 0: apoia o calcanhar. `ang` > 0: apoia a planta e os dedos dobram `dedo` graus."""
    pe = _p("pe"+s)
    chao = _SOLO[s].z - .00015  # altura do tornozelo sobre a própria sola
    r = giro(ang)
    junta = _p("ponta"+s) - pe
    sola = Vector((0, 0, -(chao + junta.z)))
    ponta = Vector((0, -max(0, _BICO[s]+junta.y), sola.z))
    pontos = [(Vector((0, _CALCANHAR[s], -chao)), r @ Vector((0, _CALCANHAR[s], -chao)))]
    pontos += [(junta+q, r @ junta + giro(ang-dedo) @ q) for q in (sola, ponta)]
    sobe = max(-b.z for _, b in pontos) - chao
    a, b = pontos[0] if ang < 0 else pontos[1]
    return Vector((0, a.y-b.y, sobe))


# Braços em referenciais do peito. Frente e abertura são independentes.
# O giro do antebraço distribui parte da pronação até o cotovelo.
_NEUTRO = {}
for _suf, _sg in _LADOS:
    for _n in ("braco", "antebraco", "mao"):
        _os = _B[_n+_suf]
        _eixo = _os.tail_local - _os.head_local
        if _n == "mao":
            _eixo.y = 0
        _NEUTRO[_os.name] = _eixo.rotation_difference(_BAIXO)
        if _n == "mao":  # a mao e modelada ja com a palma virada para a coxa
            _NEUTRO[_os.name] = _NEUTRO[_os.name] @ Quaternion(_eixo.normalized(), math.radians(-TORCE*_sg))


def _braco(d, s, peito, cima, baixo, giro_mao, pulso, cana=None, pesca=0):
    sg = 1 if s == "E" else -1
    pai = peito @ giro(*d["ombro"+s])
    sup = pai @ giro(*cima) @ _NEUTRO["braco"+s]
    eixo = pai @ giro(*baixo)
    inf = eixo @ giro(0, 0, -sg*giro_mao*.20) @ _NEUTRO["antebraco"+s]
    mao = eixo @ giro(*pulso) @ giro(0, 0, -sg*giro_mao) @ _NEUTRO["mao"+s]
    if pesca and not cana:
        # A mão de apoio atravessa a frente do peito para envolver o cabo.
        eixo = pai @ giro(0, 0, -_idade(49, 42, 38, 35)) @ giro(-67)
        sup = sup.slerp(pai @ giro(-_idade(73, 58, 52, 50), 4, -12) @ _NEUTRO["bracoE"], pesca)
        inf = inf.slerp(eixo @ giro(0, 0, -16) @ _NEUTRO["antebracoE"], pesca)
        mao = mao.slerp(eixo @ giro(0, 0, -85) @ _NEUTRO["maoE"], pesca)
    if cana:
        # Preservar a abertura do cotovelo ao passar da vertical. O plano
        # do arremesso fica inclinado para fora mesmo no ponto mais alto.
        elev, lado = cana
        arma = _gesto(elev, 51, 101, 160, 180)
        ocupa = _idade(1, .32, .16, 0)
        plano = giro(0, -arma*(28+ocupa*12), -lado) @ giro(-elev)
        mao = plano @ giro(0, 25+ocupa*12-18*arma) @ giro(0, 0, 90) @ _NEUTRO["maoD"]
        # Uma parte da rotação do tórax chega ao braço, a outra é
        # compensada pelo ombro para manter o cabo fora da coxa.
        incl = _IDENT.slerp(pai, .33)
        abre = 9+ocupa*20
        sup = incl @ giro(cima[0]-10-ocupa*8) @ giro(0, cima[1]+abre-9*arma) @ _NEUTRO["bracoD"]
        inf = (incl @ giro(baixo[0]-4) @ giro(0, baixo[1]+abre*.68)
               @ giro(0, 0, 16) @ _NEUTRO["antebracoD"])
        if pesca:
            sup = sup.slerp(pai @ giro(-_idade(76, 62, 54, 53), 8, 2) @ _NEUTRO["bracoD"], pesca)
            inf = inf.slerp(pai @ giro(0, 0, 19) @ giro(-78) @ giro(0, 0, 16)
                            @ _NEUTRO["antebracoD"], pesca)
            perto = plano @ giro(0, 4) @ giro(0, 0, 90) @ _NEUTRO["maoD"]
            mao = mao.slerp(perto, pesca)
    _local(d, "braco"+s, pai, sup)
    _local(d, "antebraco"+s, sup, inf)
    _local(d, "mao"+s, inf, mao)


def _corpo(anca=(1, 0, -2), tronco=(1, 0, 1), peito=(-1, 0, 1),
           olhar=(0, 0, 0), esq=(6, 14, -2, -15, 75), dir=(1, -22, -61, -8),
           cana=(44, 21), ombros=(0, 0), mao=(0, 0, 0), fecho=.35,
           flexao=0, pesca=0, solta=None, dedos=None):
    d = dict(anca=anca, tronco=tronco, peito=peito, fechoE=fecho, fechoD=fecho,
             pesca=pesca, dedos=dedos,
             ombroE=(0, -ombros[0], 0),
             ombroD=(0, ombros[0] if LIVRE and not solta else ombros[1], 0))
    torax = giro(*anca) @ giro(*tronco) @ giro(*peito)
    # O olhar é um alvo absoluto. O pescoço absorve parte da correção.
    q = torax.inverted() @ giro(*olhar)
    d["pescoco"] = _graus(_IDENT.slerp(q, .32))
    d["cabeca"] = _graus(_IDENT.slerp(q, .68))
    x, ab, ex, ea, rot = esq
    _braco(d, "E", torax, (x, -ab, 0), (ex, -ea, 0), rot, mao, pesca=pesca)
    if LIVRE:
        # `solta`: braço direito próprio; sem ele espelha o esquerdo.
        if solta:
            d["fechoD"] = .35
        x, ab, ex, ea, rot = solta or esq
        _braco(d, "D", torax, (x, ab, 0), (ex, ea, 0), rot, (0, 0, 0) if solta else (mao[0], -mao[1], -mao[2]))
        return d
    x, ab, ex, ea = dir
    _braco(d, "D", torax, (x, -ab, 0), (ex, -ea, 0), 83, (0, 0, 0), cana, pesca)
    # Flexão em torno do eixo transversal à vara, crescente até a ponta.
    for j, peso in enumerate((0, .17, .32, .51)):
        d["cana"+str(j)] = (flexao*peso, 0, 0)
    return d


def _fixo(d, x=0, y=0, z=-.043):
    return _pernas(d, (x*_L, y*_L, z*_L), _pes())


def parado(t):
    # O peso fica numa perna, demora-se e só depois passa para a outra. A
    # respiração tem o seu próprio ritmo; cabeça e braços chegam atrasados.
    def lado(x):
        x = (x+.07) % 1 - .07
        return _curva(x, (-.07, -.9), (.07, 1), (.13, .94), (.43, .94), (.57, -.96), (.63, -.9), (.93, -.9))
    troca, segue, fim = lado(t), lado(t-.018), lado(t-.034)
    ar, ar2 = _s(2*t), _s(2*t-.09)
    vaga = .6*_s(t+.2) + .4*_s(3*t)
    d = _corpo((1, -2.6*troca, -2+2.6*troca), (1+.8*ar, 2.9*segue, 1-1.2*segue),
               (-1-1.5*ar2, 1.1*segue, 1-1.4*fim),
               (-1.2*ar2+.8*vaga, -2.2*fim, 3.4*fim+1.6*vaga),
               (5+1.6*ar2+1.2*fim, 14+.8*ar, -12+2*ar2-1.6*fim, 9, 73),
               (1, -22, -61-2*ar2, -8),
               (44+1.6*ar2, 21+1.2*fim), (1.5*ar, ar))
    return _fixo(d, .062*troca*_BAL, .007*ar, _idade(-.026, -.018, -.012, -.006)
                 +.005*ar*_BAL-.010*(1-troca*troca))


# Duração quantizada ANTES de calcular a distância de apoio. Para a criança
# de 3 anos, usar estas nominais também no jogo (pernas de apenas 19,8 cm).
_QUADROS = tuple(round(n*FPS/30) for n in (_idade(20, 18, 22, 26), _idade(16, 16, 18, 20)))
_NOMINAL = (_idade(.65, 1.3, 1.3, 1.3), _idade(1.6, 3.2, 3.2, 3.2))
# A andar, cada pé fica 60% do ciclo no chão: há sempre um instante com os dois.
_APOIO = (.6, round(_idade(4, 3, 4, 4)*FPS/30)/_QUADROS[1])


def _quadril(t, corrida):
    f = t + .5*(.5-_APOIO[corrida])
    balan, torce = _s(f), _c(f)
    if corrida:
        p = _APOIO[1]
        z = _curva(t % .5, (0, -.186), (p*.47, -.176), (p, -.201),
                   ((p+.5)*.5, -.042/_BAL), (.5, -.186))
        return (7, -2*balan, -13*torce), Vector((.04*_BAL*balan, -.015, z))*_L
    contato = _idade(-.172, -.195, -.175, -.158)
    z = _curva(t % .5, (0, contato), (.065, -.164), (.29, -.042), (.5, contato))
    return (2, -2*balan, -13*torce), Vector((.068*_BAL*balan, 0, z))*_L


def _topo(s, t, corrida):
    ang, ds = _quadril(t, corrida)
    return _PIVO + ds + giro(*ang) @ (_p("coxa"+s)-_PIVO)


def _passo(s, t, corrida):
    apoio = _APOIO[corrida]
    fase = (t + (.5 if s == "D" else 0)) % 1
    ritmo = _NOMINAL[corrida]*_QUADROS[corrida]/FPS

    def rolo(f):
        """O pé pousa de calcanhar, assenta, e empurra com a planta até sair."""
        u = f/apoio
        if corrida:
            a = _curva(u, (0, -7), (.22, 0), (.45, 0), (1, 27), (1.3, 45))
        else:
            a = _curva(u, (0, -17), (.17, 0), (.52, 0), (.80, 13), (1, _idade(27, 31, 31, 31)), (1.3, 46))
        return a, max(0, a)

    def contato(f):
        return _SOLO[s] + Vector((0, (f-apoio*.5)*ritmo, 0)) + _rola(s, *rolo(f))
    if fase <= apoio:
        return contato(fase), *rolo(fase)

    # Interpolar o arco livre em coordenadas polares da anca evita
    # atravessar a esfera de alcance na passagem e na extensão da perna.
    u = (fase-apoio)/(1-apoio)
    a, b = _B["coxa"+s].length, _B["perna"+s].length
    def extremo(f):
        v = contato(f)-_topo(s, t-fase+f, corrida)
        ang = math.degrees(math.atan2(v.y, -v.z))
        dobra = math.degrees(math.acos(min(.963, (v.length_squared-a*a-b*b)/(2*a*b))))
        return ang, dobra
    ini, sai = extremo(apoio)
    fim, chega = extremo(0)
    if corrida:
        arco = _curva(u, (0, ini), (.15, ini+13), (.34, 24), (.69, fim-12), (1, fim))
        dobra = _curva(u, (0, sai), (.16, 81), (.34, 111), (.56, 95), (.84, 55), (1, chega))
        ang = _curva(u, (-.12, 12), (0, 27), (.26, 50), (.56, 24), (.83, -10), (1, -7))
    else:
        arco = _curva(u, (0, ini), (.10, ini+3), (.85, fim-3), (1, fim))
        dobra = _curva(u, (0, sai), (.35, 72), (.53, 65), (.84, 39), (1, chega))
        sai_pe = _idade(27, 31, 31, 31)
        ang = _curva(u, (-.12, sai_pe-9), (0, sai_pe), (.14, sai_pe+7), (.50, 6), (.80, -15), (1, -17))
    topo = _topo(s, t, corrida)
    x = _SOLO[s].x + (.04 if s == "E" else -.04)*_L*_s(u*.5)**2
    raio = math.sqrt(a*a+b*b+2*a*b*math.cos(math.radians(dobra))-(x-topo.x)**2)
    alvo = topo + giro(arco) @ (_BAIXO*raio)
    alvo.x = x
    dedo = max(0, ang)*_curva(u, (0, 1), (.45, .25), (1, 0))
    alvo.z = max(alvo.z, _SOLO[s].z + _rola(s, ang, dedo).z + .045*_L*_s(u*.5))
    return alvo, ang, dedo


def _locomocao(t, corrida):
    pes = {s: _passo(s, t, corrida) for s, _ in _LADOS}
    anca, ds = _quadril(t, corrida)
    balan = _s(t+.10*corrida)
    br = _c(t-.045+.10*corrida)
    atraso = _c(t-.107+.10*corrida)
    b = _BAL
    if corrida:
        d = _corpo(anca, (6, 2*_s(t+.05), 9*_c(t+.06)),
                   (4, 3*balan, 12*_c(t+.01)), (5+2.4*b*_c(2*t-.12), 2*balan, 3*_c(t)),
                   (10+39*br, 19, -59+44*atraso, 13, 77),
                   (-8-11*br, -24, -66-7*atraso, -12),
                   (43+6*_s(2*t-.22), 25+4*_s(t)), (4*br, -4*br if LIVRE else -2*br),
                   (5*atraso, 0, 0), .87, solta=(10-39*br, 19, -59-44*atraso, 13, 77))
        d["fechoD"] = .87
        return _pernas(d, ds, pes)
    d = _corpo(anca, (2, 2*_s(t-.04), 7*_c(t-.04)),
               (0, 3*balan, 8*_c(t-.075)), (1+1.6*b*_c(2*t-.12), 2*b*_s(t-.1), 2*_c(t-.09)),
               (5+25*br, 15, -20+32*atraso, 9, 72),
               (-2-8*br, -22, -64-6*atraso, -10),
               (45+4*_s(2*t-.18), 22+3*_s(t)), (2*br, -2*br if LIVRE else -br), (4*atraso, 0, 0),
               solta=(5-25*br, 15, -20-32*atraso, 9, 72))
    return _pernas(d, ds, pes)


def andar(t):
    return _locomocao(t, False)


def correr(t):
    return _locomocao(t, True)


# Entradas e saídas usam a mesma pose de referência. Mesclar antes da IK
# mantém os sapatos no lugar mesmo nas transições de peso mais longas.
_DESCANSO, _POS = parado(0)


def _mistura(a, b, u):
    if u <= 0:
        return a.copy()
    if u >= 1:
        return b.copy()
    d = {n: _graus(giro(*a[n]).slerp(giro(*b[n]), u))
         for n in a if n not in _ESP and n in b}
    d["fechoE"] = a["fechoE"]*(1-u) + b["fechoE"]*u
    d["fechoD"] = a["fechoD"]*(1-u) + b["fechoD"]*u
    d["pesca"] = a.get("pesca", 0)*(1-u) + b.get("pesca", 0)*u
    if a.get("dedos") or b.get("dedos"):
        x, y = (q.get("dedos") or [q["fechoE"]]*5 for q in (a, b))
        d["dedos"] = [i*(1-u) + j*u for i, j in zip(x, y)]
    return d


def _gestual(d, peso, x=0, y=0, z=-.043, pes=None):
    if peso <= 0:
        return _DESCANSO.copy(), _POS
    z += _idade(.008, .015, .020, .025)*max(0, min(1, (z+.18)/.13))
    ds = Vector(_POS).lerp(Vector((x, y, z))*_L, peso)
    return _pernas(_mistura(_DESCANSO, d, peso), ds, pes or _pes())


def saltar(t):
    # A parábola principal é da física do jogo. A pose só acrescenta
    # a impulsão, a tesoura das pernas e a preparação para o impacto.
    ag = _curva(t, (0, 0), (.18, 1), (.37, 0))
    ar = _gesto(t, .16, .44, .65, .98)
    mao = _gesto(t, .15, .48, .57, 1)
    perna = _gesto(t, .24, .52, .61, .97)
    d = _corpo((1+7*ag, 0, -9*ar), (2+10*ag-6*ar, -3*ar, 5*ar),
               (5*ag-6*mao, 0, 8*mao), (8*ag-10*ar+6*_gesto(t,.62,.85,.89,1), 3*ar, 4*ar),
               (6+27*ag-40*mao, 16+82*mao, -9+34*ag-23*mao, 9+104*mao, 65),
               (0, -24-9*ar, -61-12*ar, -10), (44+15*mao, 25), (10*mao, 3*ar), fecho=.66)
    pes = {"E": _arco("E", -.42*perna, .52*perna, 4*perna),
           "D": _arco("D", .42*ar, .23*ar, 42*ar)}
    return _gestual(d, _gesto(t, 0, .14, .80, 1), .024*ar, .09*ag,
                    -.044-.158*ag+.046*ar, pes)


def aterrar(t):
    impacto = _curva(t, (0, 0), (.42, 1), (.87, -.045), (1, 0))
    segue = _curva(t, (0, 0), (.43, 1), (.88, -.12), (1, 0))
    d = _corpo((1+10*impacto, 0, -4), (1+11*impacto, 2, 1),
               (6*segue, 0, 3), (12*segue, 2, -2),
               (8+25*segue, 16+29*impacto, -12+32*segue, 12+22*impacto, 72),
               (0, -27, -66, -13), (44-18*segue, 25))
    return _gestual(d, _gesto(t, 0, .13, .58, 1), -.03*impacto, .1*impacto,
                    -.044-.168*impacto)


def travar(t):
    # 0,72 s. A física para o corpo em 0,17 s (t = .24): até lá derrapa
    # deitado para trás; depois o peso passa para a frente e ele junta os pés.
    # O primeiro quadro coincide com a passada de corrida no contato E.
    trava = _curva(t, (0, 0), (.17, 1), (.29, .94), (.52, 0))
    tomba = _curva(t, (.27, 0), (.50, 1), (.72, -.16), (.92, 0))
    inicio, pos = correr(0)
    d = _corpo((-9, 1, -6), (-12, 0, 6), (-5, -2, 9), (5, 5, 1),
               (-24, 47, -53, 26, 63), (-9, -23, -62, -10), (57, 26))
    d = _mistura(inicio, d, _curva(t, (0, 0), (.18, 1)))
    # a cabeça e os braços chegam depois do tronco
    atras = _curva(t, (.32, 0), (.57, 1), (.80, -.12), (1, 0))
    f = _corpo((1+7*tomba, 0, -2), (1+9*tomba, 0, 1), (-1+6*tomba, 0, 1),
               (9*atras, 0, 0), (6+20*atras, 14+20*atras, -2+16*atras, 15+16*atras, 75),
               (1, -22, -61, -8), (44-8*atras, 21))
    d = _mistura(d, f, _curva(t, (.25, 0), (.52, 1)))
    ds = Vector(pos).lerp(Vector(_POS), _curva(t, (0, 0), (.86, 1)))
    ds += Vector((.03*trava, .062*trava-.055*tomba, -.125*trava-.045*max(0, tomba)))*_L
    pes = _pes()
    for s, _ in _LADOS:
        origem, ang, _dedo = _passo(s, 0, True)
        if s == "D":  # o pé de trás pousa logo e, já parado, junta-se ao outro
            apoio = _SOLO[s] + Vector((0, .20*_L, 0))
            u = _curva(t, (0, 0), (.17, 1))
            v = _curva(t, (.36, 0), (.60, 1))
            alvo = origem.lerp(apoio, u).lerp(_SOLO[s], v)
            alvo.z += _L*.07*_gesto(t, .36, .47, .49, .60)
            pes[s] = alvo, ang*(1-u) + 12*_gesto(t, .33, .42, .44, .57)
        else:  # o da frente trava de calcanhar e bate a ponta quando para
            v = _curva(t, (.58, 0), (.80, 1))
            bico = -7*(1-_curva(t, (0, 0), (.10, 1))) - 13*_gesto(t, 0, .13, .22, .31)
            alvo, _a = _arco(s, 0, 0, bico)
            alvo += (origem-_SOLO[s]-_rola(s, -7, 0))*(1-v)
            alvo.z += _L*.05*_gesto(t, .58, .68, .70, .80)
            pes[s] = alvo, bico
    return _pernas(d, ds, pes)


def acenar(t):
    sobe = _gesto(t, .05, .26, .76, .98)
    cot = _gesto(t, .08, .30, .75, .96)
    onda = _s(4.6*(t-.23))*_gesto(t, .23, .34, .68, .81)
    pulso = _s(4.6*(t-.26))*_gesto(t, .24, .35, .69, .82)
    d = _corpo((2, 1, 3*sobe), (1, -5*sobe, 2), (-4*sobe, -3*sobe, 2),
               (-5*sobe+1.6*pulso, -9*sobe, 4*onda),
               (5-27*sobe, 14+56*sobe, -12-8*cot, 9+119*cot+18*onda, 73-73*cot),
               ombros=(12*sobe, 0), mao=(0, -14*pulso, 0), fecho=.35*(1-cot), solta=(5+6*sobe, 15, -13, 9, 73))
    return _gestual(d, _gesto(t, 0, .14, .83, 1), -.093*sobe, 0, -.05+.014*onda)


def olhar(t):
    # Os olhos lideram o giro e o tronco alcança a cabeça depois.
    def busca(u):
        return _curva(u, (0, 0), (.15, 1), (.30, .93), (.49, -1), (.64, -.93),
                      (.77, -.43), (.87, -.47), (1, 0))
    espia = _gesto(t, .54, .74, .83, .98)
    lado = busca(t)
    d = _corpo((1, 1, 5*busca(t-.10)), (1+7*espia, 4*busca(t-.06), 8*busca(t-.07)),
               (-2+6*espia, 0, 7*busca(t-.04)),
               (-9*lado+16*espia, 8*lado-7*espia, 56*lado),
               (7+10*espia, 15, -12+15*espia, 9, 75),
               (2, -23, -62, -11), (43-8*espia, 23-5*lado))
    return _gestual(d, _gesto(t, 0, .13, .86, 1), .088*busca(t-.07), -.055*espia,
                    -.055-.063*espia)


def espreguicar(t):
    encolhe = _curva(t, (0, 0), (.13, 1), (.34, 0), (.69, 0), (.84, .62), (1, 0))
    sobe = _gesto(t, .12, .43, .64, .9)
    mao = _gesto(t, .17, .45, .68, .89)
    inclina = _gesto(t, .32, .53, .59, .79)
    d = _corpo((1+5*encolhe, 2*inclina, -4*sobe), (1-8*sobe, -7*inclina, -5*sobe),
               (6*encolhe-9*mao, -6*inclina, -4*sobe),
               (10*encolhe-20*mao, -11*inclina, 13*sobe),
               (5-14*sobe, 14+100*sobe, -12-2*mao, 10+123*mao, 72-66*mao),
               (0, -22, -61, -8), (44+4*sobe, 22), (14*sobe, 0),
               (16*mao, -9*mao, 0), .48*(1-mao))
    return _gestual(d, _gesto(t, 0, .12, .86, 1), .08*inclina, .05*encolhe,
                    -.045-.092*encolhe+.025*sobe)


def festejar(t):
    # Dois impulsos com durações e alturas distintas. A queda do primeiro
    # alimenta a segunda impulsão, sem voltar ao repouso no meio.
    ag = _curva(t, (0, 0), (.11, .88), (.19, 0), (.39, 0), (.47, 1),
                (.55, 0), (.77, 0), (.85, .72), (1, 0))
    def pulo(a, b):
        u = (t-a)/(b-a)
        return max(0, 4*u*(1-u))
    um, dois = pulo(.18, .4), pulo(.54, .79)
    h = (.28*um+.4*dois)*_L*_BAL
    punho = _gesto(t, .08, .28, .34, .49)*.84 + _gesto(t, .48, .65, .75, .97)
    cot = _gesto(t, .05, .24, .33, .455)*.8 + _gesto(t, .46, .62, .74, .95)
    d = _corpo((6*ag, 2*um, -5*dois), (7*ag-6*cot, -6*cot, -3),
               (-6*punho, -4*punho, -2), (8*ag-15*punho, -8*punho, 8*cot),
               (-9-12*cot, 15+_idade(76, 80, 84, 89)*cot, -48+30*punho, 10+_idade(108, 116, 121, 127)*punho, 68-32*punho),
               (1, -24, -64, -10), (44+9*punho, 26), (12*cot, 1),
               fecho=.35+.65*_gesto(t, 0, .14, .85, .99))
    pes = {"E": _arco("E", -.18*um+.16*dois, .15*um+.12*dois, 12*(um+dois)),
           "D": _arco("D", .16*um-.21*dois, .1*um+.18*dois, 11*(um+dois))}
    for pe, _ in pes.values():
        pe.z += h
    return _gestual(d, _gesto(t, 0, .06, .82, 1), .04*(um-dois), .082*ag,
                    -.042-.14*ag+h/_L, pes)


def mostrar(t):
    oferece = _gesto(t, .12, .38, .73, .94)
    palma = _gesto(t, .08, .30, .78, .96)
    orgulho = _gesto(t, .27, .48, .69, .87)
    olha = _gesto(t, .05, .22, .31, .49) + .64*_gesto(t, .63, .72, .79, .93)
    d = _corpo((1, -2, -5*oferece), (1-4*orgulho, -3, -6*oferece),
               (-5*orgulho, 0, -4*oferece), (25*olha-9*orgulho, 5*oferece, 21*olha),
               (5-65*oferece, 14, -12-83*palma, 10, 73*(1-palma)),
               (0, -24, -62, -12), (45, 28), (5*oferece, 0),
               (15*oferece, 0, 0), .35*(1-palma), solta=(5, 15, -13, 9, 73))
    return _gestual(d, _gesto(t, 0, .15, .82, 1), -.068*oferece, 0,
                    -.055-.045*olha+.024*orgulho)



def esperar(t):
    ar = _s(t) - .22*_s(2*t)
    toque = _gesto(t, .44, .54, .56, .71)
    d = _corpo((3, -1, 7), (3+ar, 1, 4), (1-1.6*_s(t-.04), 0, 3),
               (7+1.6*_s(t-.12)+3*toque, 2*_c(t), -9+3*_s(t)),
               (-17, 7, -57+2*ar, -42, 68), (-19, -15, -73-2*ar, -6),
               (25+2*_s(t-.11)+4*toque, 12), fecho=.55, flexao=3+toque, pesca=.95)
    return _fixo(d, -.04+.023*ar, -.035, -.085+.012*ar)


def lancar(t):
    # Tempo em segundos. O quadril volta antes do cotovelo. A ponta
    # fica atrás da empunhadura e passa por ela após soltar a linha.
    u = t*1.30
    def carga(atraso):
        return _curva(u-atraso, (0, 0), (.09, -.12), (.39, 1),
                      (.68, -.78), (.84, -.68), (1.22, 0))
    an, tr, pe, br = (carga(q) for q in (0, .035, .066, .092))
    arma = _gesto(u, .10, .45, .51, .77)
    solta = _gesto(u, .415, .72, .82, 1.26)
    chicote = _curva(u, (0, 25), (.12, 17), (.49, 126), (.56, 115),
                     (.70, 49), (.80, 14), (.98, 29), (1.15, 23), (1.30, 25))
    flex = _curva(u, (0, 3), (.29, 13), (.49, -10), (.65, -28),
                  (.79, 19), (.96, -5), (1.12, 6), (1.30, 3))
    d = _corpo((3-8*an, -2*an, 7-17*an), (3-9*tr, 1+3*tr, 4-10*tr),
               (1-7*pe, 3*pe, 3-9*pe), (6-8*pe, -5*pe, -8-6*pe),
               (-17-22*br, 7+19*solta, -57-13*br+63*solta, -42+53*solta, 68),
               (-19-27*arma-59*solta, -15-31*arma-4*solta, -73-46*arma-24*solta, -6-28*arma),
               (chicote, 12-9*arma), (3*solta, 7*arma),
               fecho=.55-.4*solta, flexao=flex, pesca=.95*(1-_gesto(u,.06,.36,.91,1.26)))
    peso = _gesto(u, 0, .11, 1.04, 1.30)
    ref, pos = esperar(0)
    ds = Vector(pos).lerp(Vector((-.045-.055*an, -.035+.155*an,
                                  -.085-.064*arma-.105*solta))*_L, peso)
    return _pernas(_mistura(ref, d, peso), ds, _pes())


def puxar(t):
    forca = _curva(t, (0, .16), (.12, 0), (.37, 1), (.57, .81), (.65, .88),
                   (.9, .25), (1, .16))
    recolhe = _s(t*3-.09)
    d = _corpo((-3-7*forca, 1, 8), (-4-8*forca, 3*_s(t), 4),
               (-3-5*forca, 2*recolhe, 3), (6-10*forca, 3*_s(t-.12), -10),
               (-22-18*forca, 7, -70-20*forca+9*recolhe, -49+6*_c(t*3), 78),
               (-25-17*forca, -17, -83-23*forca, -8),
               (32+30*forca+3*recolhe, 15), (3, 5*forca), fecho=.88,
               flexao=20+27*forca+3*_s(3*t-.24), pesca=.94-.08*forca+.025*recolhe)
    return _fixo(d, -.048+.024*_s(t), .08+.117*forca, -.185+.044*forca)


def bracos(t):
    """Abre os braços até à cruz, sobe-os, fecha-os num abraço e volta."""
    cruz = _curva(t, (0, 0), (.20, 1), (.36, 1), (.50, 1), (.62, 1), (.80, 0), (1, 0))
    alto = _gesto(t, .32, .47, .52, .66)
    abraco = _gesto(t, .62, .76, .84, .98)
    d = _corpo((1, 0, -2*(1-cruz)), (1-3*cruz+5*abraco, 0, 1), (-1-6*cruz-4*alto+8*abraco, 0, 1),
               (-3*cruz-12*alto+8*abraco, 0, 0),
               (6-52*abraco, 14+74*cruz+36*alto+8*abraco, -12-74*abraco, 9+77*cruz+42*alto-62*abraco, 73-65*cruz),
               ombros=(6*cruz+12*alto-6*abraco, 6*cruz+12*alto-6*abraco), fecho=.35*(1-cruz)+.12*abraco)
    return _gestual(d, _gesto(t, 0, .12, .88, 1), 0, 0, -.045+.022*alto-.03*abraco)


def dedos(t):
    """Mãos à frente: abre, dedo a dedo em onda, conta até cinco, fecha o punho."""
    ergue = _gesto(t, .02, .14, .88, .99)
    f = []
    for i, k in enumerate((1, 2, 3, 4, 0)):      # indicador..mínimo, polegar primeiro
        onda = .55*_gesto(t, .16+.03*k, .20+.03*k, .21+.03*k, .26+.03*k) + .55*_gesto(t, .30+.03*k, .34+.03*k, .35+.03*k, .40+.03*k)
        punho = _gesto(t, .47, .53, .56+.045*k, .60+.045*k)
        fim = _gesto(t, .83, .87, .89, .95)
        f.append(min(1, .35*(1-ergue)+onda+punho+fim*.9))
    vira = _gesto(t, .14, .20, .86, .93)
    d = _corpo((1, 0, -2), (2*ergue, 0, 1), (2*ergue, 0, 1), (13*ergue, 0, 0),
               (6-22*ergue, 14+30*ergue, -12-118*ergue, 9+24*ergue, 73+92*vira),
               fecho=.35, dedos=f)
    return _gestual(d, 1, 0, 0, _idade(-.026, -.018, -.012, -.006)-_idade(.008, .015, .020, .025))


def pes(t):
    """Bicos dos pés, calcanhares, bate o pé e roda o tornozelo."""
    bico = _gesto(t, .06, .16, .24, .33)
    calc = _gesto(t, .36, .43, .47, .54)
    bate = max(0, _s(5.5*(t-.60)))*_gesto(t, .58, .62, .76, .80)
    ergue = _gesto(t, .58, .64, .92, .98)
    roda = _gesto(t, .79, .83, .90, .95)
    olha = _gesto(t, .03, .12, .88, .98)
    d = _corpo((1+2*calc, -3*ergue, -2), (1-4*bico+7*calc, 3*ergue, 1), (3*olha, 0, 1), (24*olha-14*bico, 0, 6*ergue),
               (6-10*calc, 14+18*bico+24*calc, -12-14*calc, 9+14*bico, 73-20*bico), fecho=.35-.2*bico)
    q = {}
    for s, sg in _LADOS:
        ang = 34*bico - 20*calc
        q[s] = _bico(s, ang) if ang > 0 else _arco(s, 0, 0, ang)
    a, ang = q["E"]
    q["E"] = _arco("E", -.16*ergue, .015*ergue+.10*roda, ang-26*ergue+24*bate+30*roda*_s(3*t))
    global _PLANTA
    _PLANTA = bico > 0
    d, ds = _gestual(d, 1, -.10*ergue, -.05*bico+.05*calc, -.03+.10*bico-.03*calc, q)
    _PLANTA = False
    return d, ds


# Gravação das faixas NLA. Durações em segundos, inclusive as ações únicas.
CLIPES = [("parado", 7, parado, True), ("andar", _QUADROS[0]/FPS, andar, True),
          ("correr", _QUADROS[1]/FPS, correr, True), ("saltar", .70, saltar, False),
          ("acenar", 2, acenar, False), ("aterrar", .30, aterrar, False),
          ("travar", .72, travar, False), ("olhar", 3, olhar, False),
          ("espreguicar", 2.6, espreguicar, False), ("festejar", 1.8, festejar, False),
          ("mostrar", 2.2, mostrar, False)]
for _n, _d, _f, _cic in CLIPES:
    acao(_n, _d, _f, _cic)
acao("lancar", 1.30, lancar, False)
acao("esperar", 3.2, esperar)
acao("puxar", 1.2, puxar)
LIVRE = True
_DESCANSO, _POS = parado(0)
_BRD = [b.name for b in arm.pose.bones if b.name in ("ombroD", "bracoD", "antebracoD", "maoD") or b.name.endswith("D") and b.name.startswith(("dedos", "polegar"))]
for _n, _d, _f, _cic in CLIPES:
    acao(_n+"_livre", _d, _f, _cic, _BRD)
acao("bracos", 4.2, bracos, False)
acao("dedos", 5.0, dedos, False)
acao("pes", 4.6, pes, False)

for b in arm.pose.bones:
    b.rotation_quaternion = (1, 0, 0, 0)
    b.location = (0, 0, 0)
