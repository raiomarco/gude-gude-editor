# F39 — perfil da física com 1.000 bolinhas: interrompido

Em 05/12/2026, no surge, a investigação foi preparada na branch `spike/fisica-1000`, a partir de `bancada-2.7` (`d7d9966bf1c1d4be82e0c22a36b85a57cd9715df`). A implementação que precisa ser perfilada é `otimizado-2.7` (`96ccda2b07b0453b460d6f181342a78843195f74`), não a física desta branch de bancada.

## Impedimento de medição

Uma amostra dos contadores de `/proc/stat`, ao longo de três segundos, registrou **22,1% de ocupação na CPU 14 e 10,1% na CPU 15**. Os processos presentes incluem serviços e trabalhos alheios; não foi alterada a afinidade deles. A tarefa exige CPU 14 exclusiva para a tomada e CPU 15, sua irmã SMT, ociosa. Não foi iniciada nenhuma série nem registrada carga, pois essas condições não foram verificadas. Uma amostra pontual não identifica o dono de toda a ocupação nem prova que ela persistirá.

## Evidência anterior, não resultado da F39

O histórico local `spike/passo-wasm`, commit consultável pelo Git, relata para a base `40fba21` 43 referências idênticas com o laço de forças portado ao WASM, e p50 do laço de forças de 0,658 para 0,308 ms na Maratona com 1.000 bolinhas. É uma medida de outra base, em outra CPU e com outra metodologia; não representa a divisão percentual solicitada nesta frente. O mesmo histórico relata regressão na pista Diagonal e necessidade de antecipar preparo das tabelas. O código reconstruído do Rapier e a portabilidade não foram revalidados aqui.

## Retomada

1. Confirmar CPU 15 ociosa e disponibilidade da CPU 14 junto à liderança, sem perturbar processos de outras frentes.
2. Registrar a carga no arquivo compartilhado sob o lock indicado e rodar as séries longas em unidade `systemd-run --user --unit=gude-f39-… --collect -p CPUAffinity=14`, removendo somente a própria linha ao fim. Registrar cada tomada em disco.
3. Perfilar `96ccda2` com `--cpu-prof` e instrumentação por fase nas três pistas pedidas; separar WASM, fronteira JS/WASM, forças e elementos JS, contatos e queda. Documentar sobreposição e limites de atribuição dos temporizadores.
4. Examinar as branches de física já abertas antes de escolher candidatos inéditos; construir dois protótipos e conferir as quatro pistas oficiais com 200 e 1.000 bolinhas, estresse e queda contra referências da mesma base.
5. Medir cinco tomadas A/B intercaladas e controle A/A, preservando assinaturas e resultados brutos. Criar branch `pr/<nome>` sobre `0741412` apenas para melhoria acima do ruído e com física idêntica.

Nenhum percentual de custo, protótipo, prova de identidade, resultado A/B ou rascunho de PR foi produzido nesta interrupção.
