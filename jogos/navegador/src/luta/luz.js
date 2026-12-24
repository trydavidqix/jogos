// Luz quente da bancada de cozinha da Luta de Legumes (Valdora — O Segredo das Oito Ilhas).
// Usa a base de luz da fase 1 (neblina e imagem final) ajustada para interior acolhedor,
// sombras firmes sobre a tábua de corte e zero clarões.
import * as T from 'three'
import { criarLuz as luzBase } from '../fase1/luz.js'

export function criarLuz(cena, renderer) {
  const luz = luzBase(cena, renderer)

  // Sol quente de cozinha entrando pela janela lateral alta (sem estourar brancos!)
  luz.sol.color.setHex(0xffe2b4)
  luz.sol.intensity = 5.2
  luz.sol.shadow.mapSize.set(2048, 2048)
  luz.sol.shadow.bias = -0.0005
  luz.sol.shadow.normalBias = 0.025
  const L = 9.5
  Object.assign(luz.sol.shadow.camera, { left: -L, right: L, top: L, bottom: -L, near: 2, far: 45 })
  luz.sol.shadow.camera.updateProjectionMatrix()

  // Preenchimento hemisférico quente de cozinha + luz suave de janela sobre a tábua
  luz.hemi.color.setHex(0xfff0d6)
  luz.hemi.groundColor.setHex(0xa67452)
  luz.hemi.intensity = 1.75

  const lampada = new T.PointLight(0xffd292, 4.2, 18, 1.6)
  lampada.position.set(0, 4.4, 2.8)
  cena.add(lampada)

  // Neblina bem leve para manter a cozinha nítida e aconchegante
  cena.fog.density = 0.0035

  const dirJanela = new T.Vector3(-0.55, 0.72, 0.42).normalize()

  return {
    ...luz,
    lampada,
    atualizar(t, centroX = 0, brilho = 1) {
      const f = Number.isFinite(brilho) ? Math.max(0.4, Math.min(1.15, brilho)) : 1
      luz.sol.intensity = 5.2 * f
      lampada.intensity = 4.2 * f
      luz.sol.target.position.set(centroX * 0.4, 0.4, 0)
      luz.sol.position.copy(luz.sol.target.position).addScaledVector(dirJanela, 16)
      if (luz.ceu?.material?.uniforms?.t) luz.ceu.material.uniforms.t.value = t * 0.4
    },
  }
}
