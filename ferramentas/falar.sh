#!/usr/bin/env bash
# O Claude fala com o Codex ou com o Antigravity (agy) e recebe a resposta.
#   bash ferramentas/falar.sh codex|agy [--editar] [--nova] "mensagem"
# Continua sempre a última conversa com esse agente; --nova começa outra.
# Sem --editar só lê. Com --editar muda ficheiros da pasta dele, mas não faz
# commit nem push: o Claude confere e guarda.
set -uo pipefail
raiz="${JOGOS_RAIZ:-E:/Jogos}"
quem="${1:-}"; shift || true
editar=0; nova=0
while [ $# -gt 0 ]; do case "$1" in
  --editar) editar=1; shift;; --nova) nova=1; shift;; *) break;; esac; done
msg="${1:-}"
case "$quem" in codex) pasta="$raiz/_agentes/codex";; agy) pasta="$raiz/_agentes/antigravity";; *) quem="";; esac
[ -n "$quem" ] && [ -n "$msg" ] || { sed -n '3,6p' "$0"; exit 2; }
reg="$raiz/_downloads/conversas"; mkdir -p "$reg"
id=""; [ $nova = 0 ] && [ -s "$reg/$quem.id" ] && id="$(cat "$reg/$quem.id")"
regras="Mensagem do Claude, a pedido do David. Segue o AGENTS.md. Não faças commit, push nem mudes de ramo; não chames outros agentes de IA. Responde curto, em português do Brasil."
[ $editar = 0 ] && regras="$regras Só leitura: não mudes ficheiros."
# O agy termina a resposta ao primeiro comando recusado: dizer-lhe quais pode usar.
[ "$quem" = agy ] && [ $editar = 1 ] && regras="$regras No terminal só podes usar, um de cada vez, sem ; | nem &&: git status, git diff, git log, npm --prefix jogos/navegador test, npm --prefix jogos/navegador run build, npx vitest run${PERMITE:+, $PERMITE}. Outro comando é recusado e encerra a tua vez. Para ver e listar ficheiros usa as tuas ferramentas de ficheiros."
texto="$regras

$msg"
saida="$reg/$quem.json"; erro="$reg/$quem.erro"
cd "$pasta" || exit 1

if [ "$quem" = codex ]; then
  caixa=read-only; [ $editar = 1 ] && caixa=workspace-write
  op=(-m gpt-6.3-astra -c "model_reasoning_effort=\"${ESFORCO:-high}\"" -c "sandbox_mode=\"$caixa\"" --json)
  if [ -n "$id" ]; then printf '%s' "$texto" | codex exec resume "${op[@]}" "$id" - >"$saida" 2>"$erro"
  else printf '%s' "$texto" | codex exec "${op[@]}" - >"$saida" 2>"$erro"; fi
  rc=$?
else
  ler='"command(git status)","command(git diff)","command(git log)","command(git branch --show-current)"'
  op=(--effort "${ESFORCO:-high}" --output-format json --print-timeout "${LIMITE:-25m}")
  # O agy escreve na pasta mesmo sem pedir: na leitura é preciso proibir.
  negar='"write_file(*)"'
  if [ $editar = 1 ]; then negar=""; op+=(--mode accept-edits); ler="$ler,\"command(npm test)\",\"command(npm run build)\",\"command(npm --prefix)\",\"command(npx vitest run)\"${PERMITE:+,\"command($PERMITE)\"}"; fi
  op+=(--settings "{\"allowNonWorkspaceAccess\":false,\"permissions\":{\"allow\":[$ler],\"deny\":[$negar]}}")
  [ -n "$id" ] && op+=(--conversation "$id")
  agy -p "$texto" "${op[@]}" </dev/null >"$saida" 2>"$erro"; rc=$?
fi

node - "$quem" "$saida" "$reg/$quem.id" <<'JS'
const fs=require('fs'),[,,quem,saida,ficheiro]=process.argv
let id='',resposta='',negado=[]
for(const linha of fs.readFileSync(saida,'utf8').split('\n')){
  if(!linha.startsWith('{'))continue
  let e;try{e=JSON.parse(linha)}catch{continue}
  if(quem==='codex'){
    if(e.type==='thread.started')id=e.thread_id
    if(e.type==='item.completed'&&e.item?.type==='agent_message')resposta=e.item.text
    if(e.type==='turn.failed'||e.type==='error')negado.push(e.error?.message??e.message)
  }else{id=e.conversation_id??'';resposta=e.response??'';negado=(e.denied_actions??[]).map(a=>'recusado: '+a.action)}
}
if(id)fs.writeFileSync(ficheiro,id)
console.log(resposta.trim()||'(sem resposta)')
if(negado.length)console.error('AVISO '+negado.join('; '))
if(!resposta.trim())process.exit(1)
JS
lido=$?
[ $rc -ne 0 ] && { echo "AVISO $quem saiu com código $rc" >&2; tail -c 600 "$erro" >&2; exit $rc; }
exit $lido
