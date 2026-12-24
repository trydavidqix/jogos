// @vitest-environment jsdom
import { test, expect } from 'vitest'
import { Fase, provas } from '../src/campanha/fase.js'
import { montarDiario } from '../src/mapa/marcos.js'
import { selos } from '../src/mapa/historia.js'

function abrir(feitos, vitorias = 0) {
  const f = new Fase({ getItem: () => JSON.stringify(feitos) })
  const [texto,,alvo] = f.objetivo({pos:{x:0,z:0}},vitorias)
  const diario = document.createElement('aside')
  montarDiario(diario,f,vitorias,alvo,texto,'2/6')
  return diario
}

test.each([['cristal1','Jardim','Bosque'],['cristal0','Bosque','Jardim']])(
  '%s carimba %s e indica %s', (id,feito,proximo) => {
    const d = abrir([id])
    expect(d.querySelector('.selado').textContent).toContain(feito)
    expect(d.querySelector('.proximo').textContent).toContain(proximo)
    expect(d.querySelector('.pista strong').textContent).toContain(proximo)
  }
)

test('a Fenda sozinha não imprime o primeiro puxão e o par lembra a cachoeira', () => {
  const fenda = abrir(['perola1'])
  expect(fenda.querySelector('.segundo-risco title').textContent).toMatch(/Só o segundo/)
  expect(fenda.querySelectorAll('.selado')).toHaveLength(1)
  const par = abrir(['perola0','perola1'])
  expect(par.querySelector('.segundo-risco')).toBeNull()
  expect(par.querySelector('.lembrete').textContent).toMatch(/templo/)
})

test('medalhas, segredos e oito nós continuam visíveis, sem revelar o verso', () => {
  for (let v = 0; v <= 8; v++) {
    const d = abrir([...selos.map(([id]) => id),'prova2','perola2'],v)
    expect(d.querySelectorAll('.selado')).toHaveLength(8)
    expect(d.querySelectorAll('.nos svg')).toHaveLength(8)
    expect([...d.querySelectorAll('.nos title')].filter(t=>t.textContent.includes('aberto'))).toHaveLength(v)
    expect(d.querySelector('.ganha').textContent).toContain(provas[2])
    for (const nome of provas) expect(d.textContent).toContain(nome)
    expect(d.textContent).toMatch(/Segredos\s+2\/6/)
    expect(d.innerHTML).not.toMatch(/raposa|pescou|filhote|assinatura|menino|abraço|resgate/i)
    expect(d.querySelector('.pista strong').textContent).toContain(v === 8 ? 'Porto' : 'Rotas')
  }
})
