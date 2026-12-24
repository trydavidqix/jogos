import { test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { CombateArmas, PASSO, TEMPO_CARGA_FORTE } from '../src/armas/combate.js';
import { InventarioArmas, CHAVE_STORAGE, ligarTrocaArmas } from '../src/armas/inventario.js';
import { aplicarIsca, criarIscaNoMundo, materialIscaElemental, passoIscaNoMundo } from '../src/armas/iscas.js';
import { criarEfeitos } from '../src/armas/efeitos.js';
import { porId } from '../src/armas/catalogo.js';

function rodar(combate, seg, heroi, alvos, dt = 1 / 60) {
  const todos = [];
  const passos = Math.ceil(seg / dt);
  for (let i = 0; i < passos; i++) {
    const r = combate.passo(dt, heroi, alvos);
    todos.push(...r.eventos);
  }
  return todos;
}

function memoriaStorage(inicial = {}) {
  const map = new Map(Object.entries(inicial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
  };
}

test('regras puras (catalogo, iscas, inventario, combate) não importam Three.js', () => {
  for (const arq of ['catalogo.js', 'iscas.js', 'inventario.js', 'combate.js']) {
    const src = readFileSync(new URL(`../src/armas/${arq}`, import.meta.url), 'utf8');
    expect(src, arq).not.toMatch(/from\s+['"]three/);
  }
  expect(PASSO).toBeCloseTo(1 / 120, 8);
});

test('cana: chicotada acerta alvo à frente, ignora atrás; golpe forte prende e puxa', () => {
  const c = new CombateArmas({ arma: 'cana_1', isca: 'isca_minhoca' });
  const heroi = { x: 0, z: 0, angulo: 0 };
  const frente = { id: 'f', x: 0, z: 2.2, raio: 0.5, peso: 'leve', vivo: true };
  const tras = { id: 't', x: 0, z: -2.0, raio: 0.5, peso: 'leve', vivo: true };

  expect(c.atacar('normal')).toBe(true);
  const evs = rodar(c, 0.5, heroi, [frente, tras]);
  expect(evs.some((e) => e.tipo === 'acertou' && e.alvoId === 'f')).toBe(true);
  expect(evs.some((e) => e.tipo === 'acertou' && e.alvoId === 't')).toBe(false);
  expect(c.fase).toBe('livre');

  // Golpe forte lança a isca, prende e puxa o alvo para perto do herói
  const longe = { id: 'l', x: 0, z: 4.8, raio: 0.5, peso: 'leve', vivo: true };
  const zAntes = longe.z;
  expect(c.atacar('forte')).toBe(true);
  const evsF = rodar(c, 1.4, heroi, [longe]);
  expect(evsF.some((e) => e.tipo === 'prendeu' && e.alvoId === 'l')).toBe(true);
  expect(evsF.some((e) => e.tipo === 'puxou' && e.quem === 'alvo')).toBe(true);
  expect(evsF.some((e) => e.tipo === 'retornou')).toBe(true);
  expect(longe.z).toBeLessThan(zAntes - 1.5);
});

test('cana nível 3 dispara onda turquesa extra à frente e atordoa', () => {
  const c = new CombateArmas({ arma: 'cana_3', isca: 'isca_minhoca' });
  const heroi = { x: 0, z: 0, angulo: 0 };
  // Alvo fora da chicotada normal (4.3m) mas dentro da onda extra da cana lendária
  const longe = { id: 'o', x: 0, z: 5.4, raio: 0.5, peso: 'leve', vivo: true };
  c.atacar('normal');
  const evs = rodar(c, 0.5, heroi, [longe]);
  expect(evs.some((e) => e.tipo === 'onda')).toBe(true);
  expect(evs.some((e) => e.tipo === 'acertou' && e.alvoId === 'o' && e.onda)).toBe(true);
  expect(longe.atordoado).toBeGreaterThan(0);
});

test('arpão puxa inimigo leve até o herói, puxa o herói até pesado/argola e a corda volta', () => {
  const c = new CombateArmas({ arma: 'arpao_1', isca: 'isca_minhoca' });
  const heroi = { x: 0, z: 0, angulo: 0 };
  const leve = { id: 'lv', x: 0, z: 5.0, raio: 0.5, peso: 'leve', vivo: true };

  c.atacar('normal');
  const evs1 = rodar(c, 1.5, heroi, [leve]);
  expect(evs1.some((e) => e.tipo === 'prendeu' && e.alvoId === 'lv')).toBe(true);
  expect(evs1.some((e) => e.tipo === 'puxou' && e.quem === 'alvo')).toBe(true);
  expect(evs1.some((e) => e.tipo === 'retornou')).toBe(true);
  expect(leve.z).toBeLessThan(2.5);
  expect(heroi.z).toBeCloseTo(0, 3);

  // Inimigo pesado puxa o herói!
  const pesado = { id: 'ps', x: 0, z: 5.5, raio: 0.7, peso: 'pesado', vivo: true };
  c.atacar('normal');
  const evs2 = rodar(c, 1.6, heroi, [pesado]);
  expect(evs2.some((e) => e.tipo === 'puxou' && e.quem === 'heroi')).toBe(true);
  expect(evs2.some((e) => e.tipo === 'puxou_heroi')).toBe(true);
  expect(heroi.z).toBeGreaterThan(2.5);
  expect(pesado.z).toBeCloseTo(5.5, 3);

  // Argola também puxa o herói (sem causar dano de combate)
  heroi.z = 0;
  const argola = { id: 'arg', x: 0, z: 5.0, raio: 0.5, peso: 'argola', vivo: true };
  c.atacar('normal');
  const evs3 = rodar(c, 1.6, heroi, [argola]);
  expect(evs3.some((e) => e.tipo === 'prendeu' && e.alvoId === 'arg')).toBe(true);
  expect(evs3.some((e) => e.tipo === 'puxou' && e.quem === 'heroi')).toBe(true);
  expect(heroi.z).toBeGreaterThan(2.5);
});

test('arpão nível 3 tem efeito de explosão de bolhas em área', () => {
  const c = new CombateArmas({ arma: 'arpao_3', isca: 'isca_minhoca' });
  const heroi = { x: 0, z: 0, angulo: 0 };
  const a1 = { id: 'a1', x: 0, z: 6.0, raio: 0.5, peso: 'pesado', vivo: true };
  const vizinho = { id: 'v', x: 1.3, z: 6.0, raio: 0.5, peso: 'leve', vivo: true };

  c.atacar('forte');
  const evs = rodar(c, 1.5, heroi, [a1, vizinho]);
  expect(evs.some((e) => e.tipo === 'explosao_bolhas')).toBe(true);
  expect(evs.some((e) => e.tipo === 'acertou' && e.alvoId === 'v' && e.area)).toBe(true);
});

test('lança faz combinação de 3 estocadas crescentes e golpe forte arremessa e volta à mão', () => {
  const c = new CombateArmas({ arma: 'lanca_2', isca: 'isca_minhoca' });
  const heroi = { x: 0, z: 0, angulo: 0 };
  const alvo = { id: 'p', x: 0, z: 2.0, raio: 0.5, peso: 'pesado', vivo: true };
  const atras = { id: 'p2', x: 0, z: 2.6, raio: 0.5, peso: 'pesado', vivo: true };

  const danos = [];
  for (let g = 1; g <= 3; g++) {
    expect(c.atacar('normal')).toBe(true);
    const evs = rodar(c, 0.36, heroi, [alvo, atras]);
    const hit1 = evs.find((e) => e.tipo === 'acertou' && e.alvoId === 'p');
    const hit2 = evs.find((e) => e.tipo === 'acertou' && e.alvoId === 'p2');
    expect(hit1?.golpe).toBe(g);
    // Lança nível 2 perfura os dois alvos em linha!
    expect(hit2).toBeDefined();
    danos.push(hit1.dano);
  }
  expect(danos[1]).toBeGreaterThan(danos[0]);
  expect(danos[2]).toBeGreaterThan(danos[1]);

  // Golpe forte arremessa a lança, sai da mão, acerta na ida e na volta (nível 2+) e volta à mão
  const longe = { id: 'ln', x: 0, z: 5.0, raio: 0.5, peso: 'pesado', vivo: true };
  c.folego = 100;
  expect(c.atacar('forte')).toBe(true);
  let saiuDaMao = false;
  const evsF = [];
  for (let i = 0; i < 120; i++) {
    const r = c.passo(1 / 60, heroi, [longe]);
    evsF.push(...r.eventos);
    if (r.estado.semArmaNaMao) saiuDaMao = true;
  }
  expect(saiuDaMao).toBe(true);
  expect(c.estado(heroi).semArmaNaMao).toBe(false);
  expect(evsF.some((e) => e.tipo === 'acertou' && e.alvoId === 'ln' && !e.volta)).toBe(true);
  expect(evsF.some((e) => e.tipo === 'acertou' && e.alvoId === 'ln' && e.volta)).toBe(true);
  expect(evsF.some((e) => e.tipo === 'retornou')).toBe(true);
});

test('segurar botão dispara golpe forte e falta de fôlego bloqueia ataque até regenerar', () => {
  const c = new CombateArmas({ arma: 'cana_1', folegoMax: 25, regenFolego: 30 });
  const heroi = { x: 0, z: 0, angulo: 0 };

  c.segurar(true);
  const evs = rodar(c, TEMPO_CARGA_FORTE + 0.05, heroi, []);
  expect(evs.some((e) => e.tipo === 'iniciou' && e.modo === 'forte')).toBe(true);

  // Espera o ciclo completo do golpe forte (prep + voo + retorno + rec ≈ 1,06 s) encerrar
  rodar(c, 1.25, heroi, []);
  expect(c.fase).toBe('livre');
  c.folego = 4;
  expect(c.atacar('normal')).toBe(false);
  expect(c.eventos.some((e) => e.tipo === 'sem_folego')).toBe(true);

  // Regenera fôlego após a pausa
  rodar(c, 1.2, heroi, []);
  expect(c.folego).toBeGreaterThan(15);
  expect(c.atacar('normal')).toBe(true);
});

test('iscas: peixinho dá mais dano em cana/arpão (não na lança), colher atrai e articulada nada em ziguezague e distrai', () => {
  const baseCana = porId('cana_1').normal;
  const comMinhoca = aplicarIsca('isca_minhoca', 'cana', baseCana);
  const comPeixinho = aplicarIsca('isca_peixinho', 'cana', baseCana);
  const lancaPeixinho = aplicarIsca('isca_peixinho', 'lanca', porId('lanca_1').normal);
  expect(comPeixinho.dano).toBeGreaterThan(comMinhoca.dano);
  expect(lancaPeixinho.dano).toBe(porId('lanca_1').normal.dano);

  // Colher atrai inimigo próximo
  const colher = criarIscaNoMundo('isca_colher', { x: 0, z: 4 });
  const alvo1 = { id: 'a1', x: 2.5, z: 4, peso: 'leve', vivo: true };
  let atraiu = false;
  for (let i = 0; i < 60; i++) {
    const evs = passoIscaNoMundo(colher, 1 / 60, [alvo1]);
    if (evs.some((e) => e.tipo === 'atraiu')) atraiu = true;
  }
  expect(atraiu).toBe(true);
  expect(alvo1.x).toBeLessThan(2.0);

  // Articulada nada sozinha em ziguezague (x muda de sinal) e distrai o alvo
  const art = criarIscaNoMundo('isca_articulada', { x: 0, z: 0, angulo: 0 });
  const alvo2 = { id: 'a2', x: 2.0, z: 2.5, peso: 'leve', vivo: true };
  let minX = Infinity, maxX = -Infinity, distraiu = false;
  for (let i = 0; i < 150; i++) {
    const evs = passoIscaNoMundo(art, 1 / 60, [alvo2]);
    minX = Math.min(minX, art.x);
    maxX = Math.max(maxX, art.x);
    if (evs.some((e) => e.tipo === 'distraiu')) distraiu = true;
  }
  expect(art.z).toBeGreaterThan(3.0);
  expect(minX).toBeLessThan(-0.3);
  expect(maxX).toBeGreaterThan(0.3);
  expect(distraiu).toBe(true);
  expect(alvo2.distraido).toBeGreaterThan(0);
});

test('inventário troca 3 armas (teclas e roda), iscas, melhora com recursos e tolera storage estragado', () => {
  const st = memoriaStorage();
  const inv = new InventarioArmas({ storage: st });
  expect(inv.armaAtual().id).toBe('cana_1');

  inv.rodarEspaco(1);
  expect(inv.armaAtual().id).toBe('arpao_1');
  inv.rodarEspaco(1);
  expect(inv.armaAtual().id).toBe('lanca_1');
  inv.rodarEspaco(1);
  expect(inv.armaAtual().id).toBe('cana_1');

  // Atalhos 1, 2, 3 e wheel
  const ouvintes = {};
  const alvoFake = {
    addEventListener: (k, fn) => { ouvintes[k] = fn; },
    removeEventListener: (k) => { delete ouvintes[k]; },
  };
  const desligar = ligarTrocaArmas(inv, alvoFake);
  ouvintes.keydown({ code: 'Digit2' });
  expect(inv.tipoAtual).toBe('arpao');
  ouvintes.wheel({ deltaY: 100 });
  expect(inv.tipoAtual).toBe('lanca');
  desligar();

  // Melhoria consome peixes, conchas e peças de chefe e persiste em armas-v1
  expect(inv.melhorar('lanca').ok).toBe(false);
  inv.adicionarRecursos({ peixes: 20, conchas: 12, pecasChefe: 1 });
  expect(inv.melhorar('lanca').ok).toBe(true);
  expect(inv.armaAtual().id).toBe('lanca_2');
  expect(inv.melhorar('lanca').ok).toBe(true);
  expect(inv.armaAtual().id).toBe('lanca_3');
  expect(inv.melhorar('lanca').motivo).toBe('nivel_maximo');

  inv.selecionarIsca('isca_articulada');
  expect(st.getItem(CHAVE_STORAGE)).toContain('isca_articulada');

  // Novo inventário lê o estado guardado
  const inv2 = new InventarioArmas({ storage: st });
  expect(inv2.armaAtual().id).toBe('lanca_3');
  expect(inv2.iscaAtual).toBe('isca_articulada');

  // Tolera JSON estragado e valores inválidos
  st.setItem(CHAVE_STORAGE, '{quebrado');
  const inv3 = new InventarioArmas({ storage: st });
  expect(inv3.armaAtual().id).toBe('cana_1');

  st.setItem(CHAVE_STORAGE, JSON.stringify({ espaco: 99, niveis: { cana: -4, arpao: 99 }, isca: 'invalida', recursos: { peixes: -10 } }));
  const inv4 = new InventarioArmas({ storage: st });
  expect(inv4.espaco).toBe(2);
  expect(inv4.nivelDe('cana')).toBe(1);
  expect(inv4.nivelDe('arpao')).toBe(3);
  expect(inv4.iscaAtual).toBe('isca_minhoca');
  expect(inv4.recursos.peixes).toBe(0);

  // Tolera localStorage bloqueado (lançando exceção)
  const bloqueado = {
    getItem() { throw new Error('bloqueado'); },
    setItem() { throw new Error('bloqueado'); },
  };
  const inv5 = new InventarioArmas({ storage: bloqueado });
  expect(inv5.selecionarEspaco(1).id).toBe('arpao_1');
});

test('efeitos.js reutiliza malhas sem criar objetos por quadro e fica em <= 6 chamadas de desenho', () => {
  const cena = new T.Scene();
  const ef = criarEfeitos(cena, { mostrarNumeros: true });
  expect(ef.maxChamadas).toBeLessThanOrEqual(6);
  expect(ef.grupo.children.length).toBeLessThanOrEqual(6);

  const filhosAntes = [...ef.grupo.children];
  const estado = {
    corda: { ativa: true, x0: 0, y0: 1, z0: 0, x1: 0, y1: 1, z1: 4, tensao: 0.8, cor: '#f0d8a8' },
    rasto: { tipo: 'arco', x: 0, y: 1, z: 0, angulo: 0, alcance: 3.5, arco: 1.8, largura: 0.6, cor: '#3de8df' },
    projetil: { ativo: true, tipo: 'arpao', x: 0, y: 1, z: 4, angulo: 0, cor: '#47b0ff' },
    iscasAtivas: [{ id: 'isca_articulada', x: 1, y: 0.3, z: 2, angulo: 0.5, tempo: 0.5, cor: '#4fe068' }],
  };

  ef.reagir([
    { tipo: 'acertou', x: 0, y: 0.8, z: 3, dano: 36, cor: '#3de8df', golpe: 3 },
    { tipo: 'explosao_bolhas', x: 0, y: 0.6, z: 3, cor: '#3de8df' },
  ]);
  for (let i = 0; i < 20; i++) ef.atualizar(1 / 60, estado);

  // Mesmas instâncias exatas (nenhum filho adicionado/recriado) e corda zero não gera NaN
  ef.atualizar(1 / 60, {
    corda: { ativa: true, x0: 1, y0: 1, z0: 1, x1: 1, y1: 1, z1: 1, tensao: 1, cor: '#fff' },
    rasto: null,
    projetil: null,
    iscasAtivas: [],
  });
  const posArr = ef.grupo.children[0].geometry.attributes.position.array;
  for (let i = 0; i < posArr.length; i++) expect(Number.isFinite(posArr[i])).toBe(true);
  expect(ef.grupo.children).toEqual(filhosAntes);
  expect(ef.grupo.children.filter((c) => c.visible).length).toBeLessThanOrEqual(6);
  ef.desligar();
  expect(cena.children).toHaveLength(0);
});

test('divisão por zero e entradas inválidas não geram NaN em combate', () => {
  const c = new CombateArmas({ arma: 'cana_1' });
  const heroi = { x: 0, z: 0, angulo: 0 };
  // Alvo exatamente em cima do herói (distância = 0)
  const sobreposto = { id: 's', x: 0, z: 0, raio: 0.5, peso: 'leve', vivo: true };
  c.atacar('normal');
  rodar(c, 0.5, heroi, [sobreposto]);
  expect(Number.isFinite(sobreposto.x)).toBe(true);
  expect(Number.isFinite(sobreposto.z)).toBe(true);
  expect(sobreposto.z).toBeGreaterThan(0);

  // dt inválido e herói com NaN
  const r = c.passo(NaN, { x: NaN, z: Infinity, angulo: undefined }, [sobreposto]);
  expect(Number.isFinite(r.estado.folego)).toBe(true);
});

test('corda solta quando o alvo morre, some da lista ou o jogador troca de arma a meio', () => {
  // 1) Alvo morre no meio do puxão do arpão
  const c1 = new CombateArmas({ arma: 'arpao_1' });
  const h1 = { x: 0, z: 0, angulo: 0 };
  const a1 = { id: 'm', x: 0, z: 4.5, raio: 0.5, peso: 'leve', vivo: true };
  c1.atacar('normal');
  rodar(c1, 0.45, h1, [a1]);
  expect(c1.fase).toBe('puxando');
  a1.vivo = false;
  const evs1 = rodar(c1, 0.8, h1, [a1]);
  expect(evs1.some((e) => e.tipo === 'retornou')).toBe(true);
  expect(c1.fase).toBe('livre');
  expect(c1.estado(h1).corda).toBeNull();

  // 2) Alvo desaparece do array de alvos durante o puxão
  const c2 = new CombateArmas({ arma: 'arpao_1' });
  const h2 = { x: 0, z: 0, angulo: 0 };
  const a2 = { id: 'sumiu', x: 0, z: 4.5, raio: 0.5, peso: 'leve', vivo: true };
  c2.atacar('normal');
  rodar(c2, 0.45, h2, [a2]);
  expect(c2.fase).toBe('puxando');
  rodar(c2, 0.8, h2, []);
  expect(c2.fase).toBe('livre');
  expect(c2.estado(h2).corda).toBeNull();

  // 3) Jogador troca de arma no meio do puxão
  const c3 = new CombateArmas({ arma: 'arpao_1' });
  const h3 = { x: 0, z: 0, angulo: 0 };
  const a3 = { id: 'tr', x: 0, z: 4.5, raio: 0.5, peso: 'pesado', vivo: true };
  c3.atacar('normal');
  rodar(c3, 0.45, h3, [a3]);
  expect(c3.estado(h3).corda?.ativa).toBe(true);
  c3.equipar('lanca_1');
  expect(c3.fase).toBe('livre');
  expect(c3.estado(h3).corda).toBeNull();
  expect(c3.estado(h3).semArmaNaMao).toBe(false);
});

test('lança arremessada sempre volta à mão mesmo se o herói fugir depressa ou teletransportar', () => {
  const c = new CombateArmas({ arma: 'lanca_3' });
  const heroi = { x: 0, z: 0, angulo: 0 };
  c.atacar('forte');
  // Avança até sair da mão
  rodar(c, 0.35, heroi, []);
  expect(c.estado(heroi).semArmaNaMao).toBe(true);

  // Herói corre/teletransporta para muito longe enquanto a lança está no ar
  heroi.x = 35;
  heroi.z = -35;
  const evs = [];
  for (let i = 0; i < 160; i++) {
    heroi.z -= 0.15;
    evs.push(...c.passo(1 / 60, heroi, []).eventos);
  }
  expect(evs.some((e) => e.tipo === 'retornou')).toBe(true);
  expect(c.fase).toBe('livre');
  expect(c.estado(heroi).semArmaNaMao).toBe(false);
});

test('simulação em passo fixo 1/120 s dá o mesmo resultado a 30 fps e a 144 fps', () => {
  const simular = (fps) => {
    const dt = 1 / fps;
    const c = new CombateArmas({ arma: 'arpao_2', isca: 'isca_peixinho' });
    const h = { x: 0, z: 0, angulo: 0 };
    const alvo = { id: 'a', x: 0, z: 6.0, raio: 0.5, peso: 'leve', vivo: true };
    c.atacar('normal');
    let danoTotal = 0;
    const tipos = new Set();
    const passos = Math.round(1.5 * fps);
    for (let i = 0; i < passos; i++) {
      const r = c.passo(dt, h, [alvo]);
      for (const e of r.eventos) {
        tipos.add(e.tipo);
        if (e.tipo === 'acertou') danoTotal += e.dano;
      }
    }
    return { zAlvo: alvo.z, zHeroi: h.z, danoTotal, folego: c.folego, fase: c.fase, tipos: [...tipos].sort() };
  };

  const r30 = simular(30);
  const r144 = simular(144);
  expect(r30.danoTotal).toBe(r144.danoTotal);
  expect(r30.zAlvo).toBeCloseTo(r144.zAlvo, 4);
  expect(r30.zHeroi).toBeCloseTo(r144.zHeroi, 4);
  expect(r30.folego).toBeCloseTo(r144.folego, 4);
  expect(r30.fase).toBe(r144.fase);
  expect(r30.tipos).toEqual(r144.tipos);
});

test('tridente: estocada larga de três pontas perfura e golpe forte lança onda de água', () => {
  const c = new CombateArmas({ arma: 'tridente_2' });
  const heroi = { x: 0, z: 0, angulo: 0 };
  const a1 = { id: 'a1', x: -0.45, z: 2.2, raio: 0.5, peso: 'leve', vivo: true };
  const a2 = { id: 'a2', x: 0.45, z: 2.8, raio: 0.5, peso: 'pesado', vivo: true };

  expect(c.atacar('normal')).toBe(true);
  const evsN = rodar(c, 0.45, heroi, [a1, a2]);
  expect(evsN.some((e) => e.tipo === 'acertou' && e.alvoId === 'a1')).toBe(true);
  expect(evsN.some((e) => e.tipo === 'acertou' && e.alvoId === 'a2')).toBe(true);

  // Golpe forte lança onda larga que acerta longe e estoura em bolhas (nível 2)
  const longe1 = { id: 'o1', x: -0.9, z: 6.5, raio: 0.5, peso: 'leve', vivo: true };
  const longe2 = { id: 'o2', x: 0.9, z: 7.5, raio: 0.5, peso: 'leve', vivo: true };
  c.folego = 100;
  expect(c.atacar('forte')).toBe(true);
  const evsF = rodar(c, 1.1, heroi, [longe1, longe2]);
  expect(evsF.some((e) => e.tipo === 'onda')).toBe(true);
  expect(evsF.some((e) => e.tipo === 'acertou' && e.alvoId === 'o1' && e.onda)).toBe(true);
  expect(evsF.some((e) => e.tipo === 'acertou' && e.alvoId === 'o2' && e.onda)).toBe(true);
  expect(evsF.some((e) => e.tipo === 'explosao_bolhas')).toBe(true);
  expect(longe1.atordoado).toBeGreaterThan(0);
});

test('rede pequena prende 1 inimigo pequeno; rede grande apanha vários e prisão expira com o tempo', () => {
  const heroi = { x: 0, z: 0, angulo: 0 };
  const p1 = { id: 'p1', x: -0.3, z: 2.0, raio: 0.5, peso: 'leve', vivo: true };
  const p2 = { id: 'p2', x: 0.3, z: 2.1, raio: 0.5, peso: 'leve', vivo: true };
  const pesado = { id: 'ps', x: 0, z: 2.2, raio: 0.6, peso: 'pesado', vivo: true };

  // Rede pequena (nível 1) prende no máximo 1 pequeno
  const c1 = new CombateArmas({ arma: 'rede_1' });
  c1.atacar('normal');
  const evs1 = rodar(c1, 0.5, heroi, [p1, p2, pesado]);
  const presos1 = evs1.filter((e) => e.tipo === 'prendeu');
  expect(presos1).toHaveLength(1);
  expect(pesado.preso ?? 0).toBe(0);

  // Rede grande (nível 2) no golpe forte apanha vários pequenos de uma vez
  const g1 = { id: 'g1', x: -0.7, z: 5.0, raio: 0.5, peso: 'leve', vivo: true };
  const g2 = { id: 'g2', x: 0.0, z: 5.2, raio: 0.5, peso: 'leve', vivo: true };
  const g3 = { id: 'g3', x: 0.7, z: 5.1, raio: 0.5, peso: 'leve', vivo: true };
  const c2 = new CombateArmas({ arma: 'rede_2' });
  c2.atacar('forte');
  const evs2 = rodar(c2, 0.9, heroi, [g1, g2, g3]);
  expect(evs2.filter((e) => e.tipo === 'prendeu')).toHaveLength(3);
  expect(g1.preso).toBeGreaterThan(3.0);
  expect(g2.preso).toBeGreaterThan(3.0);
  expect(g3.preso).toBeGreaterThan(3.0);

  // Depois da duração, a prisão termina
  rodar(c2, 5.2, heroi, [g1, g2, g3]);
  expect(g1.preso).toBe(0);
});

test('âncora é lenta, atordoa e parte pedras; nível 2 com corrente gira 360° à volta do herói', () => {
  const heroi = { x: 0, z: 0, angulo: 0 };
  const aFrente = { id: 'af', x: 0, z: 2.0, raio: 0.5, peso: 'pesado', vivo: true };

  // Nível 1: lenta, atordoa e parte pedras
  const c1 = new CombateArmas({ arma: 'ancora_1' });
  c1.atacar('normal');
  rodar(c1, 0.15, heroi, [aFrente]);
  expect(c1.fase).toBe('preparacao'); // lenta: ainda preparando em 0.15 s
  const evs1 = rodar(c1, 0.8, heroi, [aFrente]);
  const hit1 = evs1.find((e) => e.tipo === 'acertou' && e.alvoId === 'af');
  expect(hit1?.partePedra).toBe(true);
  expect(aFrente.atordoado).toBeGreaterThan(0.5);

  // Nível 2 com corrente: golpe forte gira à volta acertando alvo atrás e ao lado
  const c2 = new CombateArmas({ arma: 'ancora_2' });
  const lado = { id: 'ld', x: 2.5, z: 0, raio: 0.5, peso: 'leve', vivo: true };
  const tras = { id: 'tr', x: 0, z: -2.6, raio: 0.5, peso: 'pesado', vivo: true };
  c2.atacar('forte');
  let viuCorrente = false;
  const evs2 = [];
  for (let i = 0; i < 90; i++) {
    const r = c2.passo(1 / 60, heroi, [lado, tras]);
    evs2.push(...r.eventos);
    if (r.estado.corda?.ativa && r.estado.semArmaNaMao) viuCorrente = true;
  }
  expect(viuCorrente).toBe(true);
  expect(evs2.some((e) => e.tipo === 'acertou' && e.alvoId === 'ld' && e.giro)).toBe(true);
  expect(evs2.some((e) => e.tipo === 'acertou' && e.alvoId === 'tr' && e.giro && e.partePedra)).toBe(true);
  expect(tras.atordoado).toBeGreaterThan(0.5);
  expect(c2.fase).toBe('livre');
});

test('estilingue atira rápido de longe; nível 2 reforçado dispara três tiros em leque', () => {
  const heroi = { x: 0, z: 0, angulo: 0 };
  const longe = { id: 'lg', x: 0, z: 10.5, raio: 0.5, peso: 'leve', vivo: true };

  const c1 = new CombateArmas({ arma: 'estilingue_1' });
  c1.atacar('normal');
  const evs1 = rodar(c1, 0.7, heroi, [longe]);
  expect(evs1.some((e) => e.tipo === 'disparou' && e.tiros === 1)).toBe(true);
  expect(evs1.some((e) => e.tipo === 'acertou' && e.alvoId === 'lg' && e.tiro)).toBe(true);

  // Reforçado (nível 2): 3 tiros em leque acertando 3 alvos espalhados a 9 m
  const c2 = new CombateArmas({ arma: 'estilingue_2' });
  const esq = { id: 'e', x: -1.25, z: 9.0, raio: 0.55, peso: 'leve', vivo: true };
  const cen = { id: 'c', x: 0.0, z: 9.0, raio: 0.55, peso: 'leve', vivo: true };
  const dir = { id: 'd', x: 1.25, z: 9.0, raio: 0.55, peso: 'leve', vivo: true };
  c2.atacar('normal');
  const evs2 = rodar(c2, 0.6, heroi, [esq, cen, dir]);
  expect(evs2.some((e) => e.tipo === 'disparou' && e.tiros === 3)).toBe(true);
  expect(evs2.some((e) => e.tipo === 'acertou' && e.alvoId === 'e')).toBe(true);
  expect(evs2.some((e) => e.tipo === 'acertou' && e.alvoId === 'c')).toBe(true);
  expect(evs2.some((e) => e.tipo === 'acertou' && e.alvoId === 'd')).toBe(true);
});

test('inventário mantém só 3 armas equipadas escolhidas entre todas as 7 e respeita nível máximo 2', () => {
  const st = memoriaStorage();
  const inv = new InventarioArmas({ storage: st });
  expect(inv.espacos).toHaveLength(3);

  inv.equiparNoEspaco(0, 'tridente');
  inv.equiparNoEspaco(1, 'ancora');
  inv.equiparNoEspaco(2, 'estilingue');
  expect(inv.espacos).toEqual(['tridente', 'ancora', 'estilingue']);
  expect(inv.armaAtual().id).toBe('tridente_1');

  // Equipar arma já presente noutro espaço permuta sem duplicar
  inv.equiparNoEspaco(0, 'estilingue');
  expect(inv.espacos).toEqual(['estilingue', 'ancora', 'tridente']);

  // Nível máximo das armas do grupo 2 é 2
  inv.adicionarRecursos({ peixes: 30, conchas: 20, pecasChefe: 5 });
  expect(inv.melhorar('estilingue').ok).toBe(true);
  expect(inv.armaAtual().id).toBe('estilingue_2');
  expect(inv.melhorar('estilingue').motivo).toBe('nivel_maximo');

  // Persistência dos 3 espaços escolhidos em armas-v1
  const inv2 = new InventarioArmas({ storage: st });
  expect(inv2.espacos).toEqual(['estilingue', 'ancora', 'tridente']);
  expect(inv2.nivelDe('estilingue')).toBe(2);
});

test('grupo 2 mantém paridade exata entre 30 fps e 144 fps e efeitos ficam em <= 6 chamadas', () => {
  const simular = (fps) => {
    const dt = 1 / fps;
    const c = new CombateArmas({ arma: 'estilingue_2' });
    const h = { x: 0, z: 0, angulo: 0 };
    const alvos = [
      { id: 'a', x: -1.1, z: 8.0, raio: 0.55, peso: 'leve', vivo: true },
      { id: 'b', x: 0.0, z: 8.0, raio: 0.55, peso: 'leve', vivo: true },
      { id: 'c', x: 1.1, z: 8.0, raio: 0.55, peso: 'leve', vivo: true },
    ];
    c.atacar('forte');
    let dano = 0;
    const passos = Math.round(1.0 * fps);
    for (let i = 0; i < passos; i++) {
      for (const e of c.passo(dt, h, alvos).eventos) if (e.tipo === 'acertou') dano += e.dano;
    }
    return { dano, folego: c.folego, zs: alvos.map((a) => a.z) };
  };

  const r30 = simular(30);
  const r144 = simular(144);
  expect(r30.dano).toBe(r144.dano);
  expect(r30.dano).toBeGreaterThan(0);
  expect(r30.folego).toBeCloseTo(r144.folego, 4);
  for (let i = 0; i < 3; i++) expect(r30.zs[i]).toBeCloseTo(r144.zs[i], 4);

  // Efeitos com vários projéteis do estilingue + onda + corrente: ainda <= 6 chamadas
  const cena = new T.Scene();
  const ef = criarEfeitos(cena, { mostrarNumeros: true });
  ef.atualizar(1 / 60, {
    corda: { ativa: true, x0: 0, y0: 1, z0: 0, x1: 2, y1: 1, z1: 2, tensao: 1, cor: '#c2a46c' },
    rasto: { tipo: 'arco', x: 0, y: 1, z: 0, angulo: 0, alcance: 3, arco: 2, largura: 0.8, cor: '#f5c23b' },
    projetil: { ativo: true, tipo: 'ancora', x: 2, y: 1, z: 2, angulo: 0.7, cor: '#8fb4c9' },
    projeteis: [
      { tipo: 'onda_agua', x: 0, y: 0.5, z: 4, angulo: 0, largura: 3, cor: '#52c8e8' },
      { tipo: 'pedra', x: -1, y: 1, z: 5, angulo: -0.1, cor: '#4ea8ff' },
      { tipo: 'pedra', x: 0, y: 1, z: 5, angulo: 0, cor: '#4ea8ff' },
      { tipo: 'pedra', x: 1, y: 1, z: 5, angulo: 0.1, cor: '#4ea8ff' },
    ],
    iscasAtivas: [],
  });
  expect(ef.maxChamadas).toBeLessThanOrEqual(6);
  expect(ef.grupo.children.filter((c) => c.visible).length).toBeLessThanOrEqual(6);
  ef.desligar();
});

test('bolhas prendem inimigo flutuando no ar e nível 2 dispara várias bolhas em leque', () => {
  const heroi = { x: 0, z: 0, angulo: 0 };
  const a1 = { id: 'b1', x: 0, y: 0, z: 4.5, raio: 0.5, peso: 'leve', vivo: true };

  const c1 = new CombateArmas({ arma: 'bolhas_1' });
  c1.atacar('normal');
  const evs1 = rodar(c1, 0.8, heroi, [a1]);
  expect(evs1.some((e) => e.tipo === 'prendeu' && e.flutuando && e.alvoId === 'b1')).toBe(true);
  expect(a1.bolha).toBeGreaterThan(1.5);
  expect(a1.y).toBeGreaterThan(0.4);
  expect(c1.estado(heroi).bolhasPresas).toHaveLength(1);

  // Nível 2 dispara várias bolhas (3 normal, 5 forte)
  const c2 = new CombateArmas({ arma: 'bolhas_2' });
  const alvos = [
    { id: 'm1', x: -1.2, y: 0, z: 5.5, raio: 0.55, peso: 'leve', vivo: true },
    { id: 'm2', x: 0.0, y: 0, z: 5.5, raio: 0.55, peso: 'leve', vivo: true },
    { id: 'm3', x: 1.2, y: 0, z: 5.5, raio: 0.55, peso: 'leve', vivo: true },
  ];
  c2.atacar('normal');
  const evs2 = rodar(c2, 0.8, heroi, alvos);
  expect(evs2.some((e) => e.tipo === 'disparou' && e.bolhas >= 3)).toBe(true);
  expect(alvos.filter((a) => a.bolha > 0).length).toBeGreaterThanOrEqual(2);
});

test('lança-água empurra inimigos e apaga fogo (pistola e canhão)', () => {
  const heroi = { x: 0, z: 0, angulo: 0 };
  const alvo = { id: 'fogo', x: 0, z: 4.0, raio: 0.5, peso: 'leve', vivo: true, queimando: 3.0 };

  const c1 = new CombateArmas({ arma: 'lanca_agua_1' });
  c1.atacar('normal');
  const evs = rodar(c1, 0.5, heroi, [alvo]);
  expect(evs.some((e) => e.tipo === 'apagou_fogo' && e.alvoId === 'fogo')).toBe(true);
  expect(alvo.queimando).toBe(0);
  expect(alvo.z).toBeGreaterThan(4.5);

  // Canhão nível 2 perfura fila de inimigos e apaga fogo de todos
  const c2 = new CombateArmas({ arma: 'lanca_agua_2' });
  const f1 = { id: 'q1', x: 0, z: 4.0, raio: 0.5, peso: 'leve', vivo: true, queimando: 2.0 };
  const f2 = { id: 'q2', x: 0, z: 6.5, raio: 0.5, peso: 'leve', vivo: true, queimando: 2.0 };
  c2.atacar('normal');
  rodar(c2, 0.6, heroi, [f1, f2]);
  expect(f1.queimando).toBe(0);
  expect(f2.queimando).toBe(0);
});

test('baiacu-bomba voa, incha e rebenta em bolhas em área (pequeno e grande)', () => {
  const heroi = { x: 0, z: 0, angulo: 0 };
  const c = new CombateArmas({ arma: 'baiacu_2' });
  const a1 = { id: 'p1', x: 0, z: 5.0, raio: 0.5, peso: 'leve', vivo: true };
  const a2 = { id: 'p2', x: 2.2, z: 5.2, raio: 0.5, peso: 'leve', vivo: true };

  c.atacar('normal');
  let viuInchando = false;
  const evs = [];
  for (let i = 0; i < 120; i++) {
    const r = c.passo(1 / 60, heroi, [a1, a2]);
    evs.push(...r.eventos);
    if (r.estado.projeteis.some((p) => p.tipo === 'baiacu' && p.faseBaiacu === 'inchando' && p.escala > 1.5)) {
      viuInchando = true;
    }
  }
  expect(viuInchando).toBe(true);
  expect(evs.some((e) => e.tipo === 'explosao_bolhas')).toBe(true);
  expect(evs.some((e) => e.tipo === 'acertou' && e.alvoId === 'p1')).toBe(true);
  expect(evs.some((e) => e.tipo === 'acertou' && e.alvoId === 'p2')).toBe(true);
  expect(a1.atordoado).toBeGreaterThan(0);
});

test('remo é golpe rápido, escudo bloqueia ao segurar e gancho puxa o herói até argola', () => {
  const heroi = { x: 0, z: 0, angulo: 0 };
  const alvo = { id: 'r', x: 0, z: 1.8, raio: 0.5, peso: 'leve', vivo: true };

  // Remo: ciclo rápido (< 0.30 s)
  const cr = new CombateArmas({ arma: 'remo_1' });
  cr.atacar('normal');
  const evsR = rodar(cr, 0.30, heroi, [alvo]);
  expect(evsR.some((e) => e.tipo === 'acertou' && e.alvoId === 'r')).toBe(true);
  expect(cr.fase).toBe('livre');

  // Escudo: segurar bloqueia dano via receberDano; soltar rápido dá pancada
  const ce = new CombateArmas({ arma: 'escudo_1' });
  ce.segurar(true);
  rodar(ce, 0.1, heroi, []);
  expect(ce.bloqueando).toBe(true);
  const bloq = ce.receberDano(24);
  expect(bloq).toEqual({ danoFinal: 0, bloqueou: true });
  expect(ce.eventos.some((e) => e.tipo === 'bloqueou')).toBe(true);
  ce.segurar(false);
  expect(ce.bloqueando).toBe(false);
  expect(ce.receberDano(15)).toEqual({ danoFinal: 15, bloqueou: false });

  // Gancho: prende em argola e puxa o herói, depois a corda volta
  const cg = new CombateArmas({ arma: 'gancho_1' });
  const h = { x: 0, z: 0, angulo: 0 };
  const arg = { id: 'arg', x: 0, z: 8.5, raio: 0.55, peso: 'argola', vivo: true };
  cg.atacar('normal');
  const evsG = rodar(cg, 1.5, h, [arg]);
  expect(evsG.some((e) => e.tipo === 'prendeu' && e.alvoId === 'arg')).toBe(true);
  expect(evsG.some((e) => e.tipo === 'puxou' && e.quem === 'heroi')).toBe(true);
  expect(evsG.some((e) => e.tipo === 'retornou')).toBe(true);
  expect(h.z).toBeGreaterThan(5.5);
  expect(cg.fase).toBe('livre');
});

test('quatro iscas elementais (fogo, gelo, raio, veneno) aplicam efeitos próprios e usam só material sobre isca_articulada', () => {
  const heroi = { x: 0, z: 0, angulo: 0 };

  for (const id of ['isca_fogo', 'isca_gelo', 'isca_raio', 'isca_veneno']) {
    const mat = materialIscaElemental(id);
    expect(mat.ficheiro).toBe('isca_articulada.glb');
    expect(mat.cor).toMatch(/^#/);
  }
  expect(materialIscaElemental('isca_minhoca')).toBeNull();

  // Fogo: queima ao longo do tempo
  const cf = new CombateArmas({ arma: 'cana_1', isca: 'isca_fogo' });
  const af = { id: 'f', x: 0, z: 2.2, raio: 0.5, peso: 'leve', vivo: true };
  cf.atacar('normal');
  const evsF = rodar(cf, 1.2, heroi, [af]);
  expect(evsF.some((e) => e.tipo === 'efeito_elemental' && e.elemento === 'fogo')).toBe(true);
  expect(evsF.some((e) => e.tipo === 'dano_continuo' && e.elemento === 'fogo')).toBe(true);

  // Gelo: congela o alvo
  const cg = new CombateArmas({ arma: 'cana_1', isca: 'isca_gelo' });
  const ag = { id: 'g', x: 0, z: 2.2, raio: 0.5, peso: 'leve', vivo: true };
  cg.atacar('normal');
  const evsG = rodar(cg, 0.4, heroi, [ag]);
  expect(evsG.some((e) => e.tipo === 'efeito_elemental' && e.elemento === 'gelo')).toBe(true);
  expect(ag.congelado).toBeGreaterThan(1.5);

  // Raio: salta para inimigo vizinho em cadeia
  const cr = new CombateArmas({ arma: 'cana_1', isca: 'isca_raio' });
  const ar1 = { id: 'r1', x: 0, z: 2.2, raio: 0.5, peso: 'leve', vivo: true };
  const ar2 = { id: 'r2', x: 2.0, z: 2.4, raio: 0.5, peso: 'leve', vivo: true };
  cr.atacar('normal');
  const evsR = rodar(cr, 0.4, heroi, [ar1, ar2]);
  expect(evsR.some((e) => e.tipo === 'acertou' && e.alvoId === 'r2' && e.cadeia && e.elemento === 'raio')).toBe(true);

  // Veneno: aplica dano contínuo verde
  const cv = new CombateArmas({ arma: 'arpao_1', isca: 'isca_veneno' });
  const av = { id: 'v', x: 0, z: 4.0, raio: 0.5, peso: 'pesado', vivo: true };
  cv.atacar('normal');
  const evsV = rodar(cv, 1.5, heroi, [av]);
  expect(evsV.some((e) => e.tipo === 'efeito_elemental' && e.elemento === 'veneno')).toBe(true);
  expect(evsV.some((e) => e.tipo === 'dano_continuo' && e.elemento === 'veneno')).toBe(true);
});

test('grupo 3 mantém paridade exata 30 vs 144 fps e efeitos desenham rede em losangos e onda curva em <= 6 chamadas', () => {
  const simular = (fps) => {
    const dt = 1 / fps;
    const c = new CombateArmas({ arma: 'baiacu_2' });
    const h = { x: 0, z: 0, angulo: 0 };
    const alvos = [
      { id: 'x', x: 0, y: 0, z: 5.0, raio: 0.5, peso: 'leve', vivo: true },
      { id: 'y', x: 1.8, y: 0, z: 5.0, raio: 0.5, peso: 'leve', vivo: true },
    ];
    c.atacar('normal');
    let dano = 0;
    const passos = Math.round(1.6 * fps);
    for (let i = 0; i < passos; i++) {
      for (const e of c.passo(dt, h, alvos).eventos) if (e.tipo === 'acertou') dano += e.dano;
    }
    return { dano, folego: c.folego, xs: alvos.map((a) => a.x), zs: alvos.map((a) => a.z) };
  };
  const r30 = simular(30);
  const r144 = simular(144);
  expect(r30.dano).toBe(r144.dano);
  expect(r30.dano).toBeGreaterThan(0);
  expect(r30.folego).toBeCloseTo(r144.folego, 4);
  for (let i = 0; i < 2; i++) {
    expect(r30.xs[i]).toBeCloseTo(r144.xs[i], 4);
    expect(r30.zs[i]).toBeCloseTo(r144.zs[i], 4);
  }

  // Verificar rede aberta (LineSegments), onda curva, corda fina redonda e ponta metálica do arpão em <= 6 chamadas
  const cena = new T.Scene();
  const ef = criarEfeitos(cena, { mostrarNumeros: true });
  ef.atualizar(1 / 60, {
    corda: { ativa: true, x0: 0, y0: 1, z0: 0, x1: 0, y1: 1, z1: 4, tensao: 0.9, cor: '#f0d8a8' },
    rasto: { tipo: 'arco', x: 0, y: 1, z: 0, angulo: 0, alcance: 3.2, arco: 1.6, largura: 0.5, progresso: 0.7, cor: '#5ceeff' },
    projetil: { ativo: true, tipo: 'arpao', x: 0, y: 1, z: 4, angulo: 0, cor: '#47b0ff' },
    projeteis: [{ tipo: 'onda_agua', x: 0, y: 0.45, z: 4, angulo: 0, largura: 2.8, cor: '#52c8e8' }],
    redesAtivas: [{ x: 1, y: 0.9, z: 3, raio: 1.2, abertura: 0.9, caindo: true }],
    bolhasPresas: [{ x: -1, y: 1.2, z: 3, raio: 0.85, cor: '#80e8ff' }],
    iscasAtivas: [],
  });
  const cordaObj = ef.grupo.children[0];
  expect(cordaObj.visible).toBe(true);
  expect(cordaObj.geometry.attributes.normal).toBeDefined();
  const rastoObj = ef.grupo.children[1];
  expect(rastoObj.visible).toBe(true);
  expect(rastoObj.material.vertexColors).toBe(true);
  // Borda interna do rasto desvanece para alpha = 0 (não é folha sólida)
  expect(rastoObj.geometry.attributes.color.array[3]).toBe(0);
  const projObj = ef.grupo.children[3];
  expect(projObj.visible).toBe(true);
  expect(projObj.geometry.drawRange.count).toBeGreaterThan(100);
  const redeObj = ef.grupo.children.find((o) => o.isLineSegments);
  expect(redeObj).toBeDefined();
  expect(redeObj.visible).toBe(true);
  expect(redeObj.geometry.drawRange.count).toBeGreaterThan(40);
  expect(ef.maxChamadas).toBeLessThanOrEqual(6);
  expect(ef.grupo.children.length).toBeLessThanOrEqual(6);
  ef.desligar();
});
