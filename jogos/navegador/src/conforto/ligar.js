// Liga o guia de uma fase à página: painel, rato, gravação ao sair e "começar de novo".
import { painel } from './painel.js'
import { especial, missao } from './guia.js'

/** largar(): solta as teclas presas. aoRecomecar(): repõe câmera e cenário. Devolve a função a chamar em cada quadro. */
export function ligarGuia(guia, tela, largar, aoRecomecar) {
  const atualizar = painel(guia, tela, especial, missao, () => { largar(); if (guia.tela !== 'caderno') guia.confirma = false; if (guia.tela && document.pointerLockElement) document.exitPointerLock() })
  document.addEventListener('click', (e) => {
    if (!e.target.closest?.('[data-recomecar]')) return
    // o painel já redesenhou o caderno antes de chegar aqui
    if (!guia.confirma) { guia.confirma = true; const b = document.querySelector('[data-recomecar]'); if (b) { b.textContent = 'Certeza? Começar de novo'; b.focus() } } else { guia.recomecar(); aoRecomecar?.(); tela.focus() }
  })
  addEventListener('pagehide', () => guia.salvar())
  return atualizar
}
