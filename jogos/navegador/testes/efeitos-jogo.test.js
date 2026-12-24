import {readFileSync, readdirSync} from 'node:fs'
import {describe, expect, it, vi} from 'vitest'
import {Pesca} from '../src/sistemas/pesca.js'
import {Confronto, Jornada} from '../src/campanha/confronto.js'
import {avancarPesca, criarEfeitosDoJogo, sonsDeCombate, transicoesDoJogo} from '../src/sistemas/efeitos.js'
import {CombateArmas} from '../src/armas/combate.js'
import {TIPOS_ARMA} from '../src/armas/catalogo.js'

describe('efeitos de Ravi Gael: O Segredo das Oito Ilhas', () => {
  it('o catálogo inteiro usa os novos MP3, sem apontar para o pacote anterior', () => {
    const players = new Map()
    const som = criarEfeitosDoJogo(url => {
      const p = {play: vi.fn(), pause: vi.fn()}
      players.set(url, p)
      return p
    })
    const arquivos = readdirSync('public/mapa/acoes').filter(f => f.endsWith('.mp3'))
    expect(arquivos).toHaveLength(48)
    expect([...players.keys()].sort()).toEqual(arquivos.map(f => '/mapa/acoes/'+f).sort())
    for (const url of players.keys()) {
      const dados = readFileSync('public'+url)
      expect(dados.length).toBeGreaterThan(512)
    }
    for (const tipoArma of TIPOS_ARMA) {
      for (const modo of ['normal', 'forte']) {
        const golpe = {tipo:'disparou', tipoArma, modo}
        const sons = sonsDeCombate([golpe, golpe])
        expect(sons).toHaveLength(1)
        som.tocar(sons[0])
      }
    }
    for (const elemento of ['fogo','gelo','raio','veneno']) {
      const efeito = {tipo:'efeito_elemental', elemento}
      expect(sonsDeCombate([efeito,efeito])).toEqual([elemento])
      som.tocar(elemento)
    }
    som.tocar('ui',true)
    som.tocar('avisoCombate')
    expect(players.get('/mapa/acoes/ui-click.mp3').pause).toHaveBeenCalledOnce()
    expect(players.get('/mapa/acoes/combat-warning.mp3').play).toHaveBeenCalledOnce()
  })

  it('a vara só soa quando a boia sai e não toca se o menino cancelar antes', () => {
    const pesca = new Pesca()
    const cana = {
      soltar(){ this.fase = 'solta' }, largar(){ this.fase = 'voa' }, recolher(){ this.fase = 'recolhe' }
    }
    const avancar = () => avancarPesca(pesca,.05,cana,0,2).evento
    pesca.lancar(cana)
    for (let i=0;i<10;i++) expect(avancar()).toBeUndefined()
    pesca.largar(cana)
    expect(avancar()).toBeUndefined()
    pesca.lancar(cana)
    const eventos = []
    for (let i=0;i<100 && pesca.fase!=='puxar';i++) {
      const fase = cana.fase, evento = avancar()
      if (evento) eventos.push([evento,fase,cana.fase])
    }
    expect(eventos).toEqual([['lancamento','solta','voa'],['mordida','voa','voa']])
  })

  it('separa pisada e defesa perfeita e não duplica o escudo nem a vitória', () => {
    const fase = new Confronto(new Jornada({getItem:()=>null}))
    const atacante = fase.guardas[0]
    const m = {pos:{...atacante.base,y:3},fisica:{...atacante.base},vy:0}
    Object.assign(atacante,{fase:'ataque',golpe:'golpe',mira:m.pos,raio:2,duracao:.3,relogio:.3})
    fase.passo(m,.01,{defender:true})
    expect(fase.aparou).toBe(true)
    const anterior = {campanha:true,avisos:[],atordoados:[],escudo:0,conclusoes:0,inimigosDerrotados:0}
    const agora = {...anterior,escudo:.7,atordoados:[0],aparou:fase.aparou}
    expect(transicoesDoJogo(anterior,agora,['escudo'])).toEqual(['aparo'])
    fase.passo(m,.01,{})
    expect(fase.aparou).toBe(false)
    expect(transicoesDoJogo(anterior,{...agora,aparou:false},[])).toEqual(['escudo'])
    expect(transicoesDoJogo(anterior,{...anterior,conclusoes:1,inimigosDerrotados:1},[])).toEqual(['conclusao'])
  })

  it('não espirra na superfície ao sair do templo no fundo nem freia ao mudar de fase', () => {
    const seco = {nadando:false,submerso:false,derrapa:false}
    expect(transicoesDoJogo(seco,{nadando:true,submerso:true},[])).toEqual(['mergulho'])
    expect(transicoesDoJogo(seco,{nadando:true},[])).toEqual(['aguaEntrada'])
    expect(transicoesDoJogo(seco,{derrapa:true,transicao:true},[])).toEqual([])
    expect(transicoesDoJogo(seco,{derrapa:true},[])).toEqual(['derrapagem'])
  })
})

function disparar(tipo,modo,isca='isca_minhoca') {
  const combate = new CombateArmas({arma:tipo+'_1',isca})
  const alvo = {id:0,x:0,y:0,z:1.55,raio:.48,vida:10000,peso:'leve',vivo:true}
  const sons = []
  combate.atacar(modo)
  for (let quadro=0;quadro<180;quadro++) {
    const {eventos} = combate.passo(1/60,{x:0,y:0,z:0,angulo:0},[alvo])
    for (const nome of sonsDeCombate(eventos)) sons.push({nome,quadro})
  }
  return sons
}

it('a âncora quebra a pedra, o baiacu explode depois do disparo e o escudo sobe sem golpe',()=>{
  expect(disparar('ancora','forte').map(s=>s.nome)).toEqual(['golpePesado','ancora'])
  const peixe = disparar('baiacu','normal')
  expect(peixe.map(s=>s.nome)).toEqual(['arremesso','baiacu'])
  expect(peixe[1].quadro).toBeGreaterThan(peixe[0].quadro)
  expect(disparar('escudo','forte').map(s=>s.nome)).toEqual(['escudo'])
  for (const elemento of ['fogo','gelo','veneno','raio']) {
    expect(disparar('cana','normal','isca_'+elemento).map(s=>s.nome)).toEqual(['golpeLeve',elemento])
  }
})

it.each(TIPOS_ARMA)('%s emite o efeito no início do golpe real nos dois modos',tipo=>{
  for (const modo of ['normal','forte']) {
    const sons = disparar(tipo,modo)
    expect(sons.length).toBeGreaterThan(0)
    expect(sons[0].quadro).toBeGreaterThan(0)
    expect(sons[0].quadro).toBeLessThan(60)
    expect(new Set(sons.map(s=>s.nome+':'+s.quadro)).size).toBe(sons.length)
  }
})
