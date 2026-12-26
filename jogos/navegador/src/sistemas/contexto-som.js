// O contexto de som da página: um só, criado enquanto ela carrega.
// Criar um AudioContext trava o jogo perto de meio segundo, e cada novo custa o mesmo.
// Criado cedo ele fica calado; o primeiro gesto do jogador só o retoma, e isso não trava.
let ctx = null, donos = 0

const criar = () => {
  const Contexto = globalThis.window?.AudioContext
  if (!ctx && Contexto) try { ctx = new Contexto() } catch { /* sem placa de som: joga calado */ }
  return ctx
}

/** Contexto comum, ou null sem som. Quem o pede devolve-o com largarSom(). */
export function pedirSom() {
  const c = criar()
  if (c) donos++
  return c
}

/** Só fecha quando ninguém mais o usa. */
export function largarSom() {
  if (!donos || --donos) return
  const c = ctx; ctx = null
  Promise.resolve(c.close()).catch(() => {})
}

criar()
