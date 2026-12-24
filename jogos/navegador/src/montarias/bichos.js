// Quem mora no Vale das Montarias. Só dados: a física usa os números, a imagem usa `corpo`.
import { LUGARES } from './plano.js'

const T = 'terra', A = 'ar', M = 'mar'
const lista = [
  // id, nome, grupo, meio, [anda, corre, vira, pula], raio, altura, dom, gosta
  ['tirano', 'Tiranossauro', 'prehistoria', T, [3.2, 10, 1.9, .9], 1.5, 3.2, 'rugido', 'carne'],
  ['raptor', 'Velociraptor', 'prehistoria', T, [3, 14, 3.4, 2.4], .8, 1.9, 'corrida', 'carne'],
  ['estego', 'Estegossauro', 'prehistoria', T, [2.4, 6.5, 1.5, .4], 1.5, 3.4, 'forca', 'folha'],
  ['gigante', 'Argentinossauro', 'prehistoria', T, [3, 6, .9, 0], 2.6, 9, 'alto', 'folha'],
  ['couraca', 'Sauropelta', 'prehistoria', T, [2.4, 6, 1.6, .3], 1.4, 2.2, 'forca', 'folha'],
  ['mamute', 'Mamute', 'prehistoria', T, [2.8, 7.5, 1.6, .5], 1.5, 3.8, 'forca', 'fruta'],
  ['pterano', 'Pteranodonte', 'prehistoria', A, [1.8, 15, 1.9, 1], 1, 2.2, 'voo', 'peixe'],
  ['pisto', 'Pistossauro', 'prehistoria', M, [4, 11, 1.9, 0], 1.4, 1.4, 'mergulho', 'peixe'],
  ['pegaso', 'Pégaso', 'grecia', A, [3, 15, 2.4, 1.6], .9, 2.6, 'voo', 'fruta'],
  ['sagitario', 'Sagitário', 'grecia', T, [3.2, 12.5, 2.6, 1.8], .9, 2.9, 'arco', 'fruta'],
  ['grifo', 'Grifo de chifres', 'grecia', A, [2.4, 16, 1.9, 1.2], 1.2, 3.2, 'voo', 'carne'],
  ['hipocampo', 'Hipocampo', 'grecia', M, [4, 12, 2.6, 0], 1, 2.4, 'canto', 'cristal'],
  ['dragao-longo', 'Dragão-serpente', 'dragao', A, [3, 17, 1.7, 1], 1.4, 2.8, 'fogo', 'cristal'],
  ['dragao-bronze', 'Dragão de bronze', 'dragao', A, [2.6, 17, 1.6, 1], 1.5, 2.6, 'fogo', 'carne'],
  ['riku', 'Dragão filhote', 'dragao', A, [2.6, 9, 3, 1.4], .8, 2.6, 'fogo', 'fruta'],
  ['baleia-mitica', 'Baleia das runas', 'mar', M, [4, 10, 1, 0], 2.4, 3, 'canto', 'cristal'],
  ['jubarte', 'Baleia jubarte', 'mar', M, [3.6, 9, .9, 0], 2.6, 3, 'canto', 'peixe'],
  ['arraia', 'Arraia-manta', 'mar', M, [4, 11, 1.8, 0], 1.8, .8, 'mergulho', 'peixe'],
]
export const BICHOS = lista.map(([id, nome, grupo, meio, [anda, corre, vira, pula], raio, altura, dom, gosta]) =>
  ({ id, nome, grupo, meio, anda, corre, vira, pula, raio, altura, dom, gosta, casa: LUGARES.casas[id] }))
export const porId = new Map(BICHOS.map((b) => [b.id, b]))

/* Como cada modelo se veste e se mexe.
   desvio: metros para o lado, quando a cauda torta tira o corpo do meio; deita: quanto o corpo se deita a voar.
   mede: [eixo, metros] já virado para +z; gira: para o virar; banco: [fração do comprimento a partir da cauda, folga em metros].
   clipes: [nome, metros por volta] nos de andar e nadar; [nome, voltas por segundo] nos outros.
   pernas: [ossos..., fase, 'f' da frente ou 't' de trás]; asas: [ossos do ombro para a ponta]; cauda e pescoço: ossos que ondulam. */
export const CORPO = {
  tirano: { patas: [['bn_LeftUpLeg45', 'bn_LeftLeg46', 'bn_LeftFoot47'], ['bn_RightUpLeg56', 'bn_RightLeg57', 'bn_RightFoot58']], rabo: ['bn_Tail0167', 'bn_Tail0268', 'bn_Tail0369', 'bn_Tail0470', 'bn_Tail0571', 'bn_Tail0672', 'bn_Tail0773'], pescoco: ['bn_Neck7', 'bn_Neck18', 'bn_Neck29', 'bn_Head10'], mede: ['z', 8.6], banco: [.6, 0], clipes: { parado: ['idle', .084], anda: ['run', 26], corre: ['run', 34], dom: ['roar', .3] } },
  raptor: { patas: [['UpperLegL_', 'LowerLegL_', 'AnkleL_'], ['UpperLegR_', 'LowerLegR_', 'AnkleR_']], mede: ['z', 5], banco: [.6, 0], clipes: { parado: ['Idle_02', .25], anda: ['Walk', 2.6], corre: ['Sprint', 6.5], salto: ['Leap_01', .8], dom: ['Call_Alert', .5], festa: ['Eat Prey', .5] } },
  estego: { rabo: ['TailBase_', 'Tail1_', 'Tail2_', 'Tail3_', 'Tail4_', 'Tail5_', 'Tail6_'], pescoco: ['Neck2_', 'Neck4_'], mede: ['z', 7.2], banco: [.72, 0], clipes: { parado: ['IdleB', .26], anda: ['Walk', 2.6], corre: ['Run', 4.4], dom: ['TailWhip', .6], festa: ['Eat', .5] } },
  gigante: { desvio: .6, patas: [['Bonel_', 'Bonel001', 'Bonel002'], ['Bonel004', 'Bonel005', 'Bonel006'], ['Boner_', 'Boner001', 'Boner002'], ['Boner004', 'Boner005', 'Boner006']], pescoco: ['Bone003_', 'Bone004_', 'Bone005_', 'Bone006_', 'Bone007_', 'Bone008_', 'Bone009_'], rabo: ['Bone012_', 'Bone014_', 'Bone015_', 'Bone016_', 'Bone017_', 'Bone018_', 'Bone019_', 'Bone020_'], mede: ['z', 19], banco: [.62, 0], clipes: { parado: ['Action', .03], anda: ['Action', 6.5], corre: ['Action', 8] } },
  couraca: { mede: ['z', 7.5], banco: [.6, 0], clipes: { parado: ['Action', .03], anda: ['Action', 2.8], corre: ['Action', 3.6] } },
  mamute: { mede: ['y', 3.9], gira: -Math.PI / 2, banco: [.42, 0], clipes: { parado: ['Action', .1] }, pernas: 'auto', passada: 2.6 },
  pterano: { dorso: ['notarium', .2, .22], patas: [['femurL', 'tibiotarsusL', 'metatarsusL'], ['femurR', 'tibiotarsusR', 'metatarsusR']], pescoco: ['neck_C8', 'neck_C6', 'neck_C4', 'skull'], rabo: ['tail_'], mede: ['y', 2.5], banco: [.36, 0], clipes: { parado: ['01_Idle', .17], anda: ['02_Walk', 2.4], voa: ['04_Flap', .3], plana: ['05_Soar', .12] } },
  pisto: { patas: [], mede: ['z', 7.5], banco: [.5, 0], clipes: { parado: ['Swim', .16], anda: ['Swim', 5], corre: ['Swim', 7.5] } },
  pegaso: { patas: [['upper_armL', 'forearmL', 'handL'], ['upper_armR', 'forearmR', 'handR'], ['thighL', 'shinL', 'footL'], ['thighR', 'shinR', 'footR']], pescoco: ['spine010', 'spine011', 'spine012'], rabo: ['spine004', 'spine003', 'spine002', 'spine001'], mede: ['y', 2.75], banco: [.5, 0], clipes: { parado: ['HorseWalk', 0], anda: ['HorseWalk', 2.4], corre: ['HorseWalk', 4.4], voa: ['Fly', .75], plana: ['Fly', .4] } },
  sagitario: { mede: ['y', 2.95], banco: [.42, 0], clipes: {}, passada: 3.4, pernas: [['coxaFD', 'canelaFD', 'cascoFD', .5, 'f'], ['coxaFE', 'canelaFE', 'cascoFE', 0, 'f'], ['coxaTD', 'canelaTD', 'cascoTD', 0, 't'], ['coxaTE', 'canelaTE', 'cascoTE', .5, 't']], modelo: { f: 'coxaFE', t: 'coxaTE' }, cauda: ['cauda1', 'cauda2'], arco: true },
  grifo: { desvio: -.1, pescoco: ['spine009', 'spine008', 'spine005'], rabo: ['tail_0', 'tail001', 'tail002', 'tail003', 'tail004', 'tail005', 'tail006', 'tail007'], mede: ['y', 3.4], banco: [.5, 0], clipes: { parado: ['Simple', .1] }, asas: ['upper_arm.', 'forearm.', 'hand.'], passada: 2, pernas: [['thighL', 'shinL', 'footL', 0, 't'], ['thighR', 'shinR', 'footR', .5, 't']] },
  hipocampo: { patas: [], mede: ['z', 5.4], gira: Math.PI / 2, banco: [.66, 0], clipes: {}, cor: 0x4fb6b0, cauda: ['cauda1', 'cauda2', 'cauda3', 'cauda4', 'cauda5', 'cauda6'], passada: 3, pernas: [['coxaFD', 'canelaFD', 'cascoFD', .5, 'f'], ['coxaFE', 'canelaFE', 'cascoFE', 0, 'f']], sobe: .55 },
  'dragao-longo': { patas: [], semColuna: true, mede: ['z', 13], vira: { parado: .56, anda: .56, voa: .1, plana: .1 }, banco: [.64, 0], clipes: { parado: ['parado', .26], anda: ['anda', 3], voa: ['voa', .33], plana: ['voa', .22] } },
  'dragao-bronze': { desvio: .1, patas: [], pescoco: ['Torso_', 'Neck_', 'Head_'], rabo: ['Tail2_', 'Tail3_', 'Tail4_', 'Tail5_', 'Tail6_', 'Tail7_'], mede: ['z', 9.5], banco: [.7, 0], clipes: { parado: ['pousado', .3], anda: ['Walk', 3.4], voa: ['voa', 1], plana: ['voa', .35] } },
  riku: { deita: .75, mede: ['y', 2.9], banco: [.4, 0], clipes: { parado: ['Take', .083] }, asas: [['Bone.091', 'Bone.093', 'Bone.095'], ['Bone.092', 'Bone.094', 'Bone.096']], passada: 1.6, pernas: [['Bone.059', 'Bone.061', 'Bone.063', 0, 't'], ['Bone.060', 'Bone.062', 'Bone.064', .5, 't']] },
  'baleia-mitica': { patas: [], mede: ['z', 12], gira: Math.PI, banco: [.62, 0], clipes: { parado: ['Animation', .06], anda: ['Animation', 20], corre: ['Animation', 30] } },
  jubarte: { gira: Math.PI / 2, pescoco: ['joint17', 'joint18'], rabo: ['joint3_', 'joint4_', 'joint5_', 'joint6_', 'joint7_'], patas: [], mede: ['z', 13], banco: [.66, 0], clipes: { parado: ['Take', .1], anda: ['Take', 14], corre: ['Take', 20] } },
  arraia: { gira: Math.PI / 2, pescoco: [], rabo: ['spine003', 'spine002', 'spine001', 'spine_0'], patas: [], mede: ['x', 5.6], banco: [.55, 0], clipes: { parado: ['Action', .16], anda: ['Action', 9], corre: ['Action', 14] } },
}
