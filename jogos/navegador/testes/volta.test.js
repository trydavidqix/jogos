// @vitest-environment jsdom
import {readFileSync} from 'node:fs'
import {test, expect} from 'vitest'
import {Folha} from '../src/mapa/historia.js'
import {Fase} from '../src/campanha/fase.js'
import {criarTextos} from '../src/sistemas/textos.js'

const porto = {vitorias:8, noChao:true, pos:{x:0,z:0}, raposa:null}
const html = readFileSync('mundo.html','utf8').split('<body>')[1].split('</body>')[0]
function abrir(vitorias, dados, farol=true) {
  document.body.innerHTML = html
  const fase = new Fase({getItem(){return null},setItem(){}})
  if(farol) fase.marcar('farol')
  const folha = new Folha(fase,vitorias,dados), tela = criarTextos()
  function quadro(c={},dt=.1) {
    const fala = folha.passo(dt,{...porto,...c})
    tela.historia(folha,fala,c.resumo,c.menu)
    return fala?.texto
  }
  return {folha,quadro}
}
function memoria(inicial) {
  return {
    valor:inicial,
    getItem(){return JSON.stringify(this.valor)},
    setItem(k,v){
      expect(k).toBe('ambar-bilhete-v1')
      this.valor=JSON.parse(v)
    }
  }
}

test('o save não autoriza spoilers antes da vitória, nem em títulos e menus',()=>{
  const dados = memoria({versoVisto:true, gestos:['pesca'], segundaPata:true})
  const {quadro} = abrir(7,dados)
  quadro({vitorias:7,menu:true})
  expect(document.body.innerHTML).not.toMatch(/raposa que pescou|foi ela que pescou|porta à deriva/i)
  expect(document.querySelector('#pagina-final').hidden).toBe(true)
})

test('último golpe com H salva na hora, mantém pistas antigas e recomeça pelo primeiro desenho',()=>{
  const dados = memoria({abertura:true,primeiro:'luz',lidas:['remo','par','boia']})
  const a = abrir(7,dados)
  expect(a.quadro({campanha:true,oculto:true,revelar:true},30)).toBeUndefined()
  expect(dados.valor).toMatchObject({abertura:true,primeiro:'luz',primeiraConclusao:'farol',versoVisto:false})
  expect(dados.valor.lidas).toEqual(expect.arrayContaining(['remo','par','boia']))
  const {quadro} = abrir(8,dados)
  const resumo={resumo:true,campanha:true,revelar:true}
  expect(quadro(resumo)).toMatch(/três anos/)
  expect(document.querySelector('#verso-resumo .fv-quadro title').textContent).toMatch(/porta/)
  expect(document.querySelector('#verso-resumo .fv-rodape-texto').textContent).toContain('Porto')
  expect(quadro(resumo,4)).toMatch(/era eu/)
  expect(quadro(resumo,4)).toMatch(/Foi ela/)
  expect(quadro(resumo,4)).toMatch(/terceiro puxão/)
  expect(quadro(resumo,6)).toMatch(/recado/)
  quadro(resumo,4)
  expect(dados.valor.versoVisto).toBe(true)
})

test('aviso e ataque escondem o papel e não avançam a imagem',()=>{
  const {quadro} = abrir(8,memoria({}),false)
  expect(quadro()).toMatch(/três anos/)
  for(const fase of ['aviso','ataque']) {
    quadro({inimigos:[{fase,vida:1}]},10)
    expect(document.querySelector('#verso').hidden).toBe(true)
  }
  expect(quadro()).toMatch(/três anos/)
})

test('gesto salvo só ganha a segunda pata quando o menino anda e a guia acompanha',()=>{
  const dados = memoria({versoVisto:true,primeiro:'nos'})
  const a = abrir(8,dados)
  a.quadro({acenar:true})
  expect(dados.valor.gestos).toEqual(['aceno'])
  const {quadro,folha} = abrir(8,dados)
  const raposa = {modelo:{visible:true},guia:{estado:'andar'}}
  quadro({raposa})
  quadro({raposa,andando:true,naPonte:true})
  expect(folha.final.concluido).toBe(false)
  expect(quadro({raposa,andando:true})).toBe('Você veio!')
  expect(dados.valor.segundaPata).toBe(true)
  quadro({pescaRecompensa:true})
  quadro({menu:true})
  expect(document.querySelectorAll('#pagina-final .fv-gesto')).toHaveLength(2)
  expect(document.querySelector('#pagina-final .fv-fundo-asa')).toBeTruthy()
  expect(document.querySelector('#pagina-final h2').textContent).toBe('A raposa que pescou um menino')
  expect(dados.valor.gestos).toEqual(['aceno','pesca'])
  expect(abrir(8,dados).quadro({raposa,andando:true})).toBeUndefined()
})

test.each([[false,false],[true,true],[true,false]])('a guia só oferece F na margem livre (%s, prioridade %s)',(margem,interacaoPrioritaria)=>{
  const {quadro} = abrir(8,memoria({versoVisto:true}))
  quadro()
  quadro({},7)
  const dica=quadro({margem,interacaoPrioritaria},3)
  expect(dica.includes('com F')).toBe(margem&&!interacaoPrioritaria)
})
