import { test, expect } from 'vitest'
import { Folha, selos } from '../src/mapa/historia.js'
import { Fase } from '../src/campanha/fase.js'

function partida(feitos = [], vitorias = 0, dados = {}) {
  const fase = new Fase({ getItem: () => null, setItem() {} })
  for (const id of feitos) fase.marcar(id)
  const folha = new Folha(fase, vitorias, dados)
  const passo = (c = {}, dt = .1) => folha.passo(dt, { vitorias, ...c })?.texto
  const proxima = c => passo(c, 9)
  return { fase, folha, passo, proxima }
}

test('o bilhete de abertura vem antes da primeira pista e só aparece uma vez', () => {
  const dados = { getItem(){return this.valor}, setItem(k,v){this.valor=v} }
  const p = partida([], 0, dados)
  p.fase.marcar('cristal1')
  expect(p.passo()).toMatch(/Quem pescou/)
  expect(p.proxima()).toMatch(/Mas ela/)
  p.proxima()
  expect(p.passo()).toMatch(/mordeu/)
  expect(JSON.parse(dados.valor)).toEqual({abertura:true,lidas:['boia'],primeiro:null,
    primeiraConclusao:null,versoVisto:false,gestos:[],segundaPata:false,desvios:p.folha.desvios.estado()})
  expect(partida(['cristal1'], 0, dados).passo()).toBeUndefined()
})

test('a pesca junto do bilhete grava o desenho na hora, mas espera a vez de falar', () => {
  let escritas = 0
  const dados = { getItem(){return this.valor}, setItem(k,v){escritas++;this.valor=v} }
  const {fase,folha} = partida([],0,dados)
  folha.observar(.1,{fase})
  fase.marcar('prova0')
  fase.marcar('cristal1')
  const bilhete = folha.passo(.1, {vitorias:0})
  expect(bilhete.texto).toMatch(/Quem pescou/)
  expect(folha.observar(10,{fase},bilhete)).toBe(bilhete)
  expect(JSON.parse(dados.valor).desvios.feitos).toEqual(['s1'])
  const antes = escritas
  for (const motivo of ['menu','oculto','perigo','pescando']) {
    expect(folha.observar(10,{fase,[motivo]:true})).toBeNull()
  }
  expect(folha.observar(.1,{fase}).texto).toMatch(/mordida/)
  expect(folha.observar(10,{fase})).toBeNull()
  expect(escritas).toBe(antes)
  const volta = partida(['prova0'],0,dados)
  expect(volta.folha.observar(.1,{fase:volta.fase})).toBeNull()
  expect(volta.folha.desvios.tem('s1')).toBe(true)
})

test.each(['luz','nos'])('um primeiro órfão (%s) não escolhe o fundo da partida nova', primeiro => {
  const dados = {getItem:()=>JSON.stringify({primeiro,primeiraConclusao:primeiro==='luz'?'farol':'nos'})}
  const {fase,folha}=partida([],0,dados)
  expect(folha.primeiro).toBeNull()
  expect(folha.final.primeiraConclusao).toBeNull()
  if(primeiro==='nos') fase.marcar('farol')
  folha.passo(.1,{vitorias:primeiro==='luz'?8:0})
  expect(folha.final.primeiraConclusao).toBe(primeiro==='nos'?'farol':'nos')
})

test('Bosque antes do Jardim, sem repetir o objetivo já alcançado', () => {
  const p = partida(['perola0'])
  p.fase.marcar('cristal0')
  expect(p.passo()).toMatch(/Falta a boia/)
  p.fase.marcar('cristal1')
  expect(p.passo()).toMatch(/mordeu/)
  expect(p.proxima()).toMatch(/cachoeira/)
  expect(p.proxima()).toBeUndefined()
})

test('R8 antes das ilhas usa as substituições e não pede nova travessia', () => {
  const p = partida([], 8, {getItem:()=>JSON.stringify({versoVisto:true})})
  expect(p.passo()).toMatch(/Enseada/)
  expect(p.proxima()).toMatch(/siga a seta/)
  p.proxima()
  p.fase.marcar('cristal1')
  expect(p.passo()).toMatch(/dentes dela/)
  p.fase.marcar('cristal0')
  expect(p.proxima()).toMatch(/escuna/)
  p.proxima()
  expect(p.proxima({ arco:true })).toMatch(/vou até três/)
  expect(p.proxima({ roda:true })).toMatch(/madeira/)
  p.fase.marcar('cristal2')
  expect(p.proxima()).toBe('A unha torta dela!')
})

test('segundo puxão antes do primeiro, tentativa no altar e templo por último', () => {
  const p = partida(['cristal2'])
  p.fase.marcar('perola1')
  expect(p.passo()).toMatch(/Dois/)
  p.fase.marcar('perola0')
  expect(p.proxima()).toMatch(/Um/)
  expect(p.proxima()).toMatch(/Procure a raia/)
  const altar = { acao:'pulso' }
  expect(p.passo(altar)).toMatch(/faixa dourada/)
  p.fase.pulsos = 1
  p.passo(altar)
  p.fase.pulsos = 0
  expect(p.proxima(altar)).toMatch(/começo de novo/)
  p.fase.marcar('guardia')
  expect(p.passo()).toBe('Três. Pode soltar.')
  expect(p.proxima()).toMatch(/esqueci/)
  expect(p.proxima({acao:'saida'})).toMatch(/subir/)
  expect(p.passo({arco:true})).toMatch(/Agora eu sei/)
  p.fase.marcar('templo')
  expect(p.passo()).toMatch(/Travessia feita/)
})

const tudo = selos.map(([id]) => id)
function lerVerso(p) {
  const c = {vitorias:8}
  expect(p.passo(c)).toMatch(/três anos/)
  expect(p.proxima(c)).toMatch(/era eu/)
  expect(p.proxima(c)).toMatch(/Foi ela/)
  expect(p.proxima(c)).toMatch(/terceiro puxão/)
  expect(p.proxima(c)).toMatch(/recado chegou/)
  expect(p.proxima(c)).toMatch(/linha tá solta/)
  expect(p.proxima(c)).toMatch(/Porto/)
  expect(p.proxima(c)).toBeUndefined()
}

test('acender a luz antes de terminar de ler não traz pistas do altar para o Porto', () => {
  const p = partida(tudo.slice(0,5))
  for(const id of tudo) p.fase.marcar(id)
  expect(p.passo()).toMatch(/sinal chegou/)
  expect(p.proxima()).toMatch(/B abre/)
  expect(p.proxima()).toBeUndefined()
})

test.each([0,8])('farol com %i vitórias, gravação bloqueada', v => {
  const p = partida(tudo.slice(0,7), v, { getItem(){throw Error()}, setItem(){throw Error()} })
  if(v){
    expect(p.passo()).toMatch(/três anos/)
    for(let i=0;i<3;i++)p.proxima()
    expect(p.proxima()).toMatch(/Falta mandar pelo farol/)
    expect(p.proxima()).toMatch(/Enseada/)
  }
  p.fase.marcar('farol')
  expect(p.passo()).toMatch(/sinal chegou/)
  expect(p.folha.primeiro).toBe(v ? 'nos' : 'luz')
  if (!v) {
    expect(p.proxima()).toMatch(/B abre/)
    lerVerso(p)
  }else{
    p.proxima()
    expect(p.passo()).toMatch(/linha tá solta/)
    expect(p.proxima()).toMatch(/Porto/)
    expect(p.proxima()).toBeUndefined()
  }
  expect(p.folha.primeiro).toBe(v ? 'nos' : 'luz')
})

test('save antigo completo não inventa a ordem e abre o verso pendente', () => {
  const p = partida(tudo, 8, { getItem(){return '{'} })
  expect(p.folha.primeiro).toBeNull()
  lerVerso(p)
  expect(p.fase.objetivo({pos:{x:1,z:0}},8)[2]).toBe('porto')
})

test('o cartão da roda só entra uma vez e não concede o selo da travessia', () => {
  const p = partida(['cristal1','cristal0'])
  expect(p.passo({arco:true})).toMatch(/puxão/)
  expect(p.proxima({arco:true})).toMatch(/terceiro/)
  expect(p.proxima({roda:true})).toMatch(/madeira/)
  expect(p.fase.tem('templo')).toBe(false)
  expect(p.proxima({roda:true})).toBeUndefined()
  p.fase.marcar('templo')
  expect(p.proxima({roda:true})).toBeUndefined()
})

test('recebe o destino atual do diário mesmo se o jogador só lê depois do mergulho', () => {
  const p = partida(['cristal0','cristal1','perola0','perola1','guardia'])
  expect(p.passo({arco:true})).toMatch(/Agora eu sei/)
  p.fase.marcar('templo')
  expect(p.passo({oculto:true})).toBeUndefined()
  expect(p.passo()).toMatch(/Travessia feita/)
  expect(p.fase.objetivo({pos:{x:0,z:0}})[2]).toBe('cristal2')
})

test('os oito nós só contam vitórias e o farol mantém a precedência após reabrir', () => {
  const dados = { getItem(){return this.valor}, setItem(k,v){this.valor=v} }
  const p = partida(tudo, 7, dados)
  expect(p.folha.primeiro).toBe('luz')
  expect(p.passo({campanha:true,vitorias:8})).toBeUndefined()
  lerVerso(p)
  const volta = partida(tudo,8,dados)
  expect(volta.folha.primeiro).toBe('luz')
  expect(volta.passo()).toMatch(/Hoje ele pode voltar/)
})

test('pistas não passam por cima de menus, pesca ou combate', () => {
  const p = partida(['cristal1'])
  p.fase.marcar('cristal2')
  for (const pausa of [{oculto:true},{pescando:true},{inimigos:[{vida:2,fase:'ataque'}]}]) {
    expect(p.proxima(pausa)).toBeUndefined()
  }
  expect(p.passo()).toMatch(/unha torta/)
  expect(p.proxima()).toBeUndefined()
})

test('os desvios esperam no Porto até o encontro final e continuam fora dele', () => {
  const dados = final => ({ getItem: () => JSON.stringify({abertura:true,lidas:['luz','rotas'],versoVisto:true,
    gestos:final?['aceno']:[],segundaPata:final}), setItem() {} })
  const falar = (final, pos) => {
    const {fase,folha} = partida(tudo, 8, dados(final))
    folha.observar(.1,{fase,pos})
    fase.marcar('prova0')
    return folha.observar(.1,{fase,pos})
  }
  expect(falar(false,{x:0,z:3})).toBeNull()
  expect(falar(false,{x:40,z:3})).not.toBeNull()
  expect(falar(true,{x:0,z:3})).not.toBeNull()
})
