# F195 — `v297/camada-ja` (camada imediata no 1º quadro do Testar 2D)

## Mudança

- **Branch de código:** `v297/camada-ja` (`615d0538`) sobre `v2.97` (`d0b95eca`).
- **Mescla sobre `origin/aud/integracao-32` (`d9377623`):** `4ac3110c` (sem conflito, mesmo diff de `+5/-3` linhas em `editor.js` e `externo.js`; `fisica.js` intocado).
- **Mecanismo:** `editor.js` exporta `ESPERA_DA_CAMADA` (150 ms). Em `externo.js`, `fazerCamadasDoTeste()` envolve `fazerCamadas()` e, apenas na 1ª chamada daquela instância (recriada em `aoTestar` e em `contextrestored`), pré-registra a primeira pista com `agora - ESPERA_DA_CAMADA - 1` antes de delegar normalmente com `agora`. O editor não muda em nada e a espera de 150 ms continua intacta para qualquer troca posterior de pista (ex.: queda de blocos).

## Comportamento nos eventos do ciclo de vida (antes vs depois)

| Evento | Antes (`v2.97`) | Depois (`v297/camada-ja`) | Imagem pós-150 ms |
|---|---|---|---|
| **1ª e 2ª abertura no Testar 2D** | Desenha vetor por 150 ms (`m=0`), monta camada depois (`m=1`). | Monta a camada no 1º quadro (`m=1`) em cada abertura. | Idêntica (`0 px`) |
| **Queda de blocos em sequência** (4 quedas a cada 32 ms) | Espera 150 ms após a última queda: `2` montagens no total (`1` abertura + `1` pós-quedas). | Mesmo comportamento: `2` montagens no total (`mV=2, mC=2`; controle sem espera na queda acusa `5`). | Idêntica (`0 px` antes, durante e depois) |
| **Recomeçar** (mesma abertura) | Antes de 150 ms segue em vetor; depois de 150 ms reaproveita a camada (`m=1 -> 1`). | Já tem a camada montada; reaproveita sem remontar antes e depois de 150 ms (`m=1 -> 1`). | Idêntica (`0 px`) |
| **Trocar 2D → 3D → 2D** | Em 3D não usa camada; ao voltar ao 2D reaproveita (`m=0` extra). | Igual (`m=0` extra). | Idêntica (`0 px`) |
| **Abrir em 3D → trocar para 2D** | Ao entrar em 2D pela 1ª vez, espera 150 ms em vetor antes de montar (`0 -> 1`). | Monta a camada no 1º quadro em 2D (`1 -> 1`). | Idêntica (`0 px`) |
| **Zoom (trocando potência de 2)** | Após 150 ms, remonta na hora; nos primeiros 150 ms ainda está em vetor (`m=0 -> 1`). | Após 150 ms, igual; nos primeiros 150 ms, como a 1ª pista já venceu a espera, já remonta na nova escala (`m=1 -> 2`). | Idêntica (`0 px`) |
| **Restauração do contexto (`contextrestored`)** | `refazer()` imediato e após 1 s: cada um espera 150 ms em vetor antes de remontar. | Cada `refazer()` recria `fazerCamadasDoTeste()` e remonta já no 1º quadro. | Idêntica (`0 px`) |
| **Checkpoint** | Se o enquadramento das 30 bolinhas exceder `2048 px` (ex.: `cima1`, `zoom ≈ 0,535`), devolve `null` (vetor); se couber, espera 150 ms. Trocar checkpoint chama `recomecar(true)` e reaproveita. | Se exceder `2048 px`, devolve `null` (igual); se couber, monta no 1º quadro. Trocar checkpoint reaproveita. | Idêntica (`0 px`) |
| **Pista grande demais (`W` ou `H > 2048`)** | Fábrica devolve `null`, desenha vetor (`m=0`). | Fábrica devolve `null`, desenha vetor (`m=0`), `0 px` mesmo antes de 150 ms. | Idêntica (`0 px`) |

## Provas de imagem, física e controles (`provas/`)

Execute `node bancada/f195/provas/resumir.mjs` para conferir a tabela gerada diretamente dos arquivos em `provas/dados/`.

## Tempo (`tempo/`)

- **Roteiro para o `arc`:** [tempo/RODAR.md](tempo/RODAR.md)
- **Regra de decisão pré-registrada:** [tempo/decidir.mjs](tempo/decidir.mjs) (`node bancada/f195/tempo/teste-decidir.mjs` — 10 testes).
- **Dimensionamento no `surge`:** em `tempo/dados-surge/` (ver `node bancada/f195/tempo/decidir.mjs bancada/f195/tempo/dados-surge`).
