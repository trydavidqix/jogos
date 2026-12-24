// Barra pequena do fôlego: só aparece enquanto não está cheia.
export function criarFolego(){
  const caixa=document.createElement('div'),barra=document.createElement('i')
  caixa.id='folego'
  caixa.setAttribute('aria-hidden','true')
  caixa.style.cssText='position:fixed;left:50%;bottom:13vh;width:132px;height:7px;margin-left:-66px;border-radius:9px;'+
    'background:#0b2b3a80;box-shadow:0 0 0 2px #ffffff73;overflow:hidden;opacity:0;transition:opacity .35s;pointer-events:none;z-index:4'
  barra.style.cssText='display:block;height:100%;border-radius:9px;transform-origin:left;background:#5fe3d0'
  caixa.append(barra)
  document.body.append(caixa)
  let antes=-1,cansado
  return ({folego,cansado:c},mostrar)=>{
    const n=mostrar?Math.round(folego*100)/100:1
    if(n===antes&&c===cansado)return
    antes=n;cansado=c
    caixa.style.opacity=n<1?1:0
    barra.style.transform=`scaleX(${n})`
    barra.style.background=c?'#ff8f5a':'#5fe3d0'
  }
}
