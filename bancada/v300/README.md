# Base de prova da v3.0 (`aud/v300-base`)

Base limpa sobre a **v3.0 pura (`4c7ba5b6d39065fd809c0df58795f2675fa250b7`)** com as referências oficiais da v3.0 (64 casos em 9 arquivos `bancada/referencia-4c7ba5b-*.json`), duas novas pistas com **FREIO** e **BARREIRA** (`bancada/pistas-teste/freio-e-barreira.json` e `bancada/pistas-teste/freio-barreira-queda.json`) e o conferidor direto `Object.is` com controles plantados (`bancada/v300/provar-fisica.mjs`).

## Como usar

1. **Conferir todas as referências da v3.0 pura (64 casos, com `--v30`):**
   ```bash
   for r in bancada/referencia-4c7ba5b*.json; do
     node bancada/conferir.mjs comparar /caminho/da/candidata "$r"
   done
   ```
   Ou com cache por hash de arquivos:
   ```bash
   node bancada/conferir-cache.mjs /caminho/da/candidata bancada/referencia-4c7ba5b*.json
   ```

2. **Prova direta por `Object.is` do estado inteiro (posições, velocidades, eliminados, chegada, barreira, freio, checkpoint) + 4 controles plantados:**
   ```bash
   node bancada/v300/provar-fisica.mjs /caminho/da/v300-pura /caminho/da/candidata --controles
   ```
   Os 4 controles plantados (`ctrl-atrito`, `ctrl-freio`, `ctrl-barreira`, `ctrl-checkpoint`) alteram uma constante em `fisica.js` e exigem que todos acusem `DIFERENTE`.

## Novas pistas de teste (FREIO e BARREIRA)

- `freio-e-barreira.json`: 3 poças de FREIO (duas sobrepostas com velocidades 40% e 20%, uma cobrindo um TURBO para validar que o turbo não atua dentro da poça, e uma perto do final), 2 BARREIRAS (uma com BUMPER logo depois para forçar retorno e batida no campo de força, e outra em encontro de pistas com uma reta cruzando), e CANHÃO. Exercitada em corrida normal (200 e 1000 bolinhas), em checkpoint (`500` bolinhas `@final`) e na bateria de queda progressiva (`PISTAS_DE_QUEDA`).
- `freio-barreira-queda.json`: combina FREIO, CAIXA, BARREIRA, BUMPER e ROLETA rápida com quedas programadas (`passo 360`: reta + freio + caixa quebrada; `passo 500`: barreira + bumper), validando remoção de `gradeDosFreios`, desativação de `sim.barreiras` e queda de pedaços de caixa pousados.

## Comparação v3.0 (`4c7ba5b6`) vs v2.97 (`d0b95eca`) nas pistas antigas

Testando a v3.0 pura contra todas as 8 referências antigas da v2.97 (57 casos) e mais 5 pistas extras (`canhoes-4`, `canhoes-8`, `canhoes-16`, `diagonal-200`, `diagonal-602`):

- **56 de 57 casos antigos** (e 5/5 pistas extras) saíram **100% idênticos** na v3.0 pura. O descarte por caixa em `pertoDoContorno` não alterou nenhuma célula nem trajetória.
- **1 caso antigo mudou:** `cima4/30/15s @final` (`referencia-d0b95ec-extra.json`, assinatura `3b78a00c` → `7a851100`, divergindo já na posição inicial). **Motivo:** `lugaresNoCheckpoint` foi reescrito na v3.0 (onda de quadrados de 12 px que sobe a pista, preenche o lado `+1` inteiro antes do `-1` em vez de alternar `0, 1, -1, 2, -2...`, e mudou o padrão de `30` para `500` bolinhas).
- **Outras duas mudanças de física na v3.0 que afetam pistas sem peça nova** (não disparadas nos 57 casos fixos, mas confirmadas em casos dirigidos):
  1. **Pedaços de caixa em queda de blocos (`derrubarBlocos`):** pedaços que já pousaram e ficaram sem chão agora têm o corpo removido do mundo Rapier (no caso dirigido com caixa quebrada antes da queda do piso: 10 corpos vivos na v2.97 vs 3 na v3.0).
  2. **Pouso de Portal ou Canhão (`passo`):** `b.vx0` e `b.vy0` agora são atualizados para a velocidade real do pouso (`velocidadeEm`) em vez de manter a velocidade anterior ao voo, evitando pulo falso de parede imediatamente ao pousar.
