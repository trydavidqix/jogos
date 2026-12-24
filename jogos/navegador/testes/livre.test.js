import {describe,it,expect} from 'vitest'
import {Jornada,Confronto} from '../src/campanha/confronto.js'
import {Fase} from '../src/campanha/fase.js'
import {Evolucao} from '../src/heroi/evolucao.js'
import {InventarioArmas} from '../src/armas/inventario.js'
import {dadosLivres,destinos} from '../src/campanha/livre.js'
import {regioes,partidas} from '../src/mapa/lugares.js'

function armazenamento(){
  const dados=new Map()
  return {getItem:k=>dados.get(k)??null,setItem:(k,v)=>dados.set(k,v)}
}

describe('Viagens em modo livre',()=>{
  it('abre as oito fases nos três pontos sem registrar vitória nem herdar o disco da campanha',()=>{
    const origem=armazenamento()
    origem.setItem('ambar-expedicoes-v1',JSON.stringify({vitorias:2,tesouros:1,check:1}))
    const dados=dadosLivres({localStorage:origem,sessionStorage:armazenamento()})
    const j=new Jornada(dados,true)
    for(const r of regioes){
      for(const ponto of [0,1,2]){
        const c=new Confronto(j,r.i,ponto)
        const {x,z}=c.partida
        expect(c.estado).toBe(ponto)
        expect(c.piso(x,z)).not.toBeNull()
        expect(c.bloqueado(x,z)).toBe(false)
        expect(c.boss.vida).toBeGreaterThan(0)
        while(c.estado<3)c.avancar({})
        expect([j.vitorias,j.check]).toEqual([2,1])
      }
    }
    const normal=new Jornada(origem)
    expect(new Confronto(normal,2).estado).toBe(1)
    expect(()=>new Confronto(normal,3)).toThrow('Região bloqueada')
  })

  it('preserva XP, feitos, armas e bilhete na troca de ilha sem escrever na campanha',()=>{
    const ambiente={localStorage:armazenamento(),sessionStorage:armazenamento()}
    const original=ambiente.localStorage
    original.setItem('heroi-xp-v1','35')
    const storage=dadosLivres(ambiente)
    new Evolucao({guardar:storage}).ganhar(5)
    new Fase(storage).marcar('templo')
    new InventarioArmas({storage}).adicionarRecursos({peixes:1})
    storage.setItem('ambar-bilhete-v1','{}')
    const viagem=dadosLivres(ambiente)
    expect(new Evolucao({guardar:viagem}).xp).toBe(40)
    expect(original.getItem('heroi-xp-v1')).toBe('35')
    for(const chave of ['ambar-fase-1-v1','armas-v1','ambar-bilhete-v1']){
      expect(viagem.getItem(chave)).not.toBeNull()
      expect(original.getItem(chave)).toBeNull()
    }
  })

  it('continua em memória se o navegador bloquear os dois armazenamentos',()=>{
    const dados=dadosLivres({get localStorage(){throw Error()},get sessionStorage(){throw Error()}})
    expect(dados.getItem('chave')).toBeNull()
    dados.setItem('chave','1')
    expect(dados.getItem('chave')).toBe('1')
  })

  it('usa entradas conhecidas das ilhas, do templo e do mar',()=>{
    const ids=destinos.map(([id])=>id)
    expect(new Set(ids).size).toBe(12)
    for(const id of ids)expect(partidas.has(id)||['galeria','mergulho','catedral','fenda','cripta'].includes(id)).toBe(true)
  })
})
