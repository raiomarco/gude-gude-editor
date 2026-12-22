# F139b — revisão de `v297/checkpoint-curto` (`57109e54`) em `lugaresNoCheckpoint`

Base `d0b95eca` (v2.97), candidata `origin/v297/checkpoint-curto` (`57109e54`, só `fisica.js`, +22/−1).

## Scripts da bateria (`bancada/f139/`)

- `tudo.sh`: executa em sequência (com `nice -n 10`, espera se `load1 > 60` e registro `gude-f139b-tudo-<pid>` em `~/liderancas/carga.tsv`):
  1. `mescla.sh 57109e54` → `resultados/mescla.txt` e `.rc`
  2. `posicoes.mjs` em até 4 shards (`F139_POS_SHARDS=4`), gravando por pista em `resultados/posicoes-s*.jsonl` (pula já concluídas ao reiniciar) + `--resumir` → `resultados/posicoes.txt` e `.rc`
  3. `fisica.sh` (`bancada/conferir.mjs comparar`, 57/57) → `resultados/fisica.txt` e `.rc`
  4. `corrida-checkpoint.mjs` (22 corridas × 3600 passos largando do checkpoint, registrando bolinhas pedidas, lugares oferecidos e bolinhas criadas de fato) → `resultados/corrida-checkpoint.tsv` e `.rc`
  5. `navegador.mjs imagem` em `software` e `rtx` (DPR 1 e 2, 2D e 3D, sem e com Worker de `origin/pr/worker-testar`, 3 pistas, 5 tomadas) + `resumo.mjs imagem` → `resultados/imagem-*.jsonl`, `resultados/resumo-imagem.tsv` e `.rc`
  6. Grava `resultados/FIM` com horário (`America/Maceio`), `load1` e códigos de saída de todas as etapas.

## Como rodar a medição de ganho com 3 versões na mesma rodada (em máquina folgada)

Mede na mesma rodada `v2.97` (`d0b95eca`, `A` e `A'`), `57109e54` (curta, `B`) e `7653e8c2` (longa, `C`) — ordem alternada `["A", "B", "C", "A'"]` / `["A'", "C", "B", "A"]` — gravando `hora` (Brasília, `-03:00`) e `load1` em cada tomada, sem e com Worker (`origin/pr/worker-testar`), em `tudo-caro`, `cima4` e `canhoes-198` (7 rodadas por motor):

```bash
# No Linux com Xvfb + RTX (ex.: surge folgado, sob carga.sh):
F139_OUT=/tmp/f139b-ganho \
  bash bancada/f139/carga.sh ganho "F139b ganho 3 versoes 7 rodadas" bash bancada/f139/rodar-ganho.sh

# Em máquina dedicada macOS/Linux/Windows (ex.: buck, sem carga.sh do surge):
F139_PERFIL=nativo F139_OUT=/tmp/f139b-ganho \
  bash bancada/f139/rodar-ganho.sh

# Opcional — empilhado sobre grade-fina + preparar-pista + grade-laco:
F139_EMPILHAR_PREPARO=1 F139_PERFIL=nativo F139_OUT=/tmp/f139b-ganho-empilhado \
  bash bancada/f139/rodar-ganho.sh
```
