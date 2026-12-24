import {ilhas,cavernas,regioes} from '../mapa/lugares.js'

// Uma cópia por aba, inclusive ao viajar por URL. Se o navegador bloquear
// armazenamento, nunca devolver undefined (os módulos usariam a campanha).
export function dadosLivres(ambiente=globalThis){
  const memoria=new Map()
  return {
    getItem(chave){
      if(memoria.has(chave))return memoria.get(chave)
      try{
        const valor=ambiente.sessionStorage.getItem('livre:'+chave)
        if(valor!==null)return valor
      }catch{}
      try{return ambiente.localStorage.getItem(chave)}catch{return null}
    },
    setItem(chave,valor){
      memoria.set(chave,valor)
      try{ambiente.sessionStorage.setItem('livre:'+chave,valor)}catch{}
    }
  }
}

export const destinos=[
  ...['prado','bosque','jardim','moinho','enseada'].map((id,i)=>[id,ilhas[i][4]]),
  ['galeria','Templo das Marés'],['recife','Recife do Coral'],['mergulho','Mergulho'],
  ...['catedral','fenda','cripta'].map((id,i)=>[id,cavernas[i].nome]),
  ['cachoeira','Cachoeira']
]

export function prepararLivre(menu,parametros){
  menu.classList.add('livre')
  menu.querySelector('small').textContent='Modo livre'
  const trocar=menu.querySelector('#trocar-modo')
  trocar.textContent='Voltar à campanha'
  trocar.href='mundo.html'
  const atalhos=menu.querySelector('#ilhas-livres')
  for(const [id,nome] of destinos){
    const link=document.createElement('a')
    link.href='?livre&regiao='+id
    link.textContent=nome
    atalhos.append(link)
  }
  const pontos=menu.querySelectorAll('#ponto-livre button')
  function marcar(i){
    pontos.forEach((botao,j)=>botao.setAttribute('aria-pressed',String(i===j)))
  }
  pontos.forEach((botao,i)=>botao.onclick=()=>marcar(i))
  const ponto=Number(parametros.get('ponto'))
  marcar(ponto===1||ponto===2?ponto:0)
  const fase=Number(parametros.get('fase'))-1
  return {
    fase:regioes[fase]?fase:null,
    abrir:!parametros.has('regiao')&&!regioes[fase],
    get ponto(){return Array.from(pontos).findIndex(b=>b.getAttribute('aria-pressed')==='true')}
  }
}
