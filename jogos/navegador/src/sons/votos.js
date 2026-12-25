// O que o ouvinte achou de cada som, e o texto para mandar de volta.
export const SAVE = 'sons-votos-v1', VOTOS = { bom: 'Bom', trocar: 'Trocar', novo: 'Usar o novo' }
export function ler(texto) {
  try { const v = JSON.parse(texto); return v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).filter(([, x]) => x && VOTOS[x.voto]).map(([k, x]) => [k, { voto: x.voto, nota: String(x.nota ?? '').slice(0, 200) }])) : {} } catch { return {} }
}
export const contar = (sons, votos) => sons.filter((s) => votos[s.id]).length
export function resumo(partes, votos) {
  const todos = partes.flatMap((p) => p.sons), l = [`Sons do jogo: ouvi ${contar(todos, votos)} de ${todos.length}.`]
  for (const v of ['trocar', 'novo']) {
    const q = partes.flatMap((p) => p.sons.filter((s) => votos[s.id]?.voto === v).map((s) => `- ${p.nome}: ${s.nome} (${s.id})${votos[s.id].nota ? ': ' + votos[s.id].nota : ''}`))
    if (q.length) l.push('', v === 'trocar' ? 'Trocar:' : 'Usar o som novo:', ...q)
  }
  l.push('', `Aprovados: ${todos.filter((s) => votos[s.id]?.voto === 'bom').length}.`); return l.join('\n')
}
/** Nomes dos ficheiros que um som usa, sem o tocar. */
export function ficheiros(som) {
  const n = new Set(Object.keys(som.fundo ?? {})), junta = (x) => { if (typeof x === 'string') n.add(x) }
  try { som.tocar?.({ tocar: junta, carregar: junta, ajustar: (v) => Object.keys(v ?? {}).forEach(junta) }, null) } catch { /* som feito por código: não tem ficheiro para adiantar */ }
  return [...n]
}

/** Lista curta: cada gravação aparece uma vez, na primeira parte em que toca. Passos ficam só em "todos"; sons com alternativa nova entram sempre. */
export function essenciais(partes) {
  const vistos = new Set()
  return partes.map((p) => ({ ...p, sons: p.sons.filter((s) => {
    const f = ficheiros(s), novos = f.filter((n) => !vistos.has(n)), passo = /-passo-/.test(s.id)
    if (passo && !s.novo) return false
    f.forEach((n) => vistos.add(n)); return !!s.novo || !f.length || novos.length > 0
  }) })).filter((p) => p.sons.length)
}
