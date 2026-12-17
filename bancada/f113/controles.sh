#!/usr/bin/bash
set -euo pipefail
t=$1
cd "$t/ensaio"
for lado in base candidata worker; do
  if [[ $lado == worker ]]; then
    cmd=(node fisica-worker.mjs "$PWD" "$PWD/bancada/controle-vetor-proprio.json")
  else
    cmd=(node bancada/conferir.mjs comparar "$PWD/$lado" bancada/controle-vetor-proprio.json)
  fi
  rc=0
  "${cmd[@]}" > "dados/controle-$lado.log" || rc=$?
  [[ $rc == 1 && $(grep -c ^DIFERENTE "dados/controle-$lado.log") == 2 ]]
  diff -u dados/controle-base.log "dados/controle-$lado.log"
done
cp "$t/visual/r/bandeiras.mjs" .
sed 's/"ref", "bancada/"bancada295", "bancada/;s/"motor-r6b3-fisica.mjs"/`motor-r6c-fisica-${process.pid}.mjs`/;s/if (b.motor) b.motor.avancar()/if (b.motor) await b.motor.avancar()/' "$t/visual/r/checkpoint.mjs" > checkpoint.mjs
node checkpoint.mjs "$PWD" candidata > dados/checkpoint-principal.jsonl
node fisica-worker.mjs "$PWD" checkpoint > dados/checkpoint-worker.jsonl
diff -u <(jq -c 'del(.worker)' dados/checkpoint-principal.jsonl) <(jq -c 'del(.worker)' dados/checkpoint-worker.jsonl)
jq -es 'length==6 and all(.[]; .worker and .passos==300)' dados/checkpoint-worker.jsonl
# Sem o pedido de marcos o primeiro corte recompõe o mundo desde a largada.
# A partir desse corte o marco ativo do passo 29 deve continuar disponível.
sed 's/marcos: true/marcos: false/;s/assert(marco \&\& marco.passos > 0 \&\& marco.passos < passo);/if (!i) assert.equal(consultar().marcos.length,0); else assert.equal(marco.passos,29);/;s/marco: marco.passos/marco: marco?.passos ?? null/' recuo-worker.mjs > recuo-sem-pedido.mjs
node recuo-sem-pedido.mjs > dados/recuos-sem-pedido.log
diff -u <(jq -c 'del(.marco)' dados/recuos.log) <(jq -c 'del(.marco)' dados/recuos-sem-pedido.log)
cd "$t"
node aud/bancada/f113/guardas.mjs > e/guardas.log
