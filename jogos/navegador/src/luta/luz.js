// Luz quente da cozinha de feira da Luta de Legumes (Valdora — O Segredo das Oito Ilhas).
// Destaca os lutadores e a tábua de corte em primeiro plano com luz dourada de fim de tarde,
// mantendo a cozinha ao fundo mais escura e aconchegante, sem clarões nem brancos estourados.
import * as T from 'three'
import { criarLuz as luzBase } from '../fase1/luz.js'

export function criarLuz(cena, renderer) {
  const luz = luzBase(cena, renderer)

  // Reduz a luz ambiente do céu para o fundo da cozinha ficar mais escuro que os lutadores
  cena.environmentIntensity = 0.42

  // Sol baixo da tarde entrando pela janela em arco à esquerda
  luz.sol.color.setHex(0xffdda6)
  luz.sol.intensity = 4.5
  luz.sol.shadow.mapSize.set(2048, 2048)
  luz.sol.shadow.bias = -0.0005
  luz.sol.shadow.normalBias = 0.025
  const L = 8.5
  Object.assign(luz.sol.shadow.camera, { left: -L, right: L, top: L, bottom: -L, near: 2, far: 42 })
  luz.sol.shadow.camera.updateProjectionMatrix()

  // Preenchimento hemisférico contido para manter profundidade e contraste com o fundo
  luz.hemi.color.setHex(0xf2d9b8)
  luz.hemi.groundColor.setHex(0x563928)
  luz.hemi.intensity = 1.02

  // Luz principal focalizada na tábua e nos lutadores (alcance curto para não clarear a parede de fundo)
  const lampada = new T.PointLight(0xffe0ad, 14.5, 7.6, 2.0)
  lampada.position.set(0, 2.75, 2.25)
  cena.add(lampada)

  // Brilho suave de fim de tarde junto à janela em arco à esquerda
  const luzJanela = new T.PointLight(0xffcb82, 5.2, 6.2, 2.0)
  luzJanela.position.set(-2.95, 2.25, -3.45)
  cena.add(luzJanela)

  // Contraluz por trás: desenha o contorno dos lutadores contra a cozinha escura
  const contorno = new T.DirectionalLight(0xffdcb0, 1.1)
  contorno.position.set(3.4, 1.7, -4.2)
  contorno.target.position.set(0, 0.6, 0)
  cena.add(contorno, contorno.target)

  // Neblina bem suave para preservar o fundo escuro e quente da cozinha
  cena.fog.density = 0.0028

  const dirJanela = new T.Vector3(-0.60, 0.64, 0.48).normalize()

  return {
    ...luz,
    lampada,
    luzJanela,
    atualizar(t, centroX = 0, brilho = 1) {
      const f = Number.isFinite(brilho) ? Math.max(0.45, Math.min(1.15, brilho)) : 1
      luz.sol.intensity = 4.5 * f
      lampada.intensity = 14.5 * f
      luzJanela.intensity = 5.2 * f
      contorno.intensity = 1.1 * f
      lampada.position.x = centroX * 0.72
      luz.sol.target.position.set(centroX * 0.35, 0.45, 0)
      luz.sol.position.copy(luz.sol.target.position).addScaledVector(dirJanela, 15)
      if (luz.ceu?.material?.uniforms?.t) luz.ceu.material.uniforms.t.value = t * 0.35
    },
  }
}
