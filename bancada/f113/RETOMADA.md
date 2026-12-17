# F113 · retomada

**Encerrada em 17/12/2026. NÃO PUBLICAR.** O [relatório final](README.md) substitui as instruções de retomada abaixo. As 48 séries foram concluídas. A coleta terminou às 11h56min53, seguida pelos dois trios de recuperação de RGBA e pela conferência integral. A verificação offline confirmou os registros e terminou com código 1 pelas cinco exclusivas. A primeira execução da conferência offline parou por diferença de ordenação no manifesto de arquivos. Fixada a mesma localidade do terminal e do systemd no gerador do manifesto e no conferidor, todos os hashes dos 43 arquivos coincidiram.

## Histórico da execução

17/12/2026, 03h28 de Brasília. A liderança autorizou apenas duas novas branches de produto. Remoto conferido.

- otimizado-2.97-b em `96a7ae80355789431e8aa210461080595112f09d` sobre cea94e1
- pages-2.97-b em `2b5a2c8d552c1bfabbaa947c8ffeb6ce5e7c0ec5` sobre d5ab872
- aud/f113 sobre 8ccc5522. Só gravar em bancada/f113. Não publicar o Pages.

Tudo em /tmp/gude-f113, inclusive prod e demo (worktrees), aud (link para a auditoria), r (roteiros da R8c adaptados), ensaio, visual, e (resultados). Na retomada confira primeiro `systemctl --user list-units 'gude-f113*'`, `grep '^gude' ~/liderancas/carga.tsv`, os processos de fila e os logs. Não duplique as unidades. Uma por vez, com registro sob flock e trap EXIT da R8c. Limite de load1 de 60, menos de 10 para memória e tempo.

A primeira fila é fisica reinicios dirigida2 pages. A física passou nos dois motores, 57 + 2 por motor. O diff integral da demo passou nos 43 arquivos. Os reinícios estão em voo. A seguir rodar controles, memoria, extras e matriz pela fila abaixo. O controle de vetor próprio deve falhar igual à d0b95ec.

Para reproduzir do zero na raiz de aud/f113, com o histórico local do fork, Chromium 159 do Playwright, Node 26, Xvfb e Vulkan da NVIDIA, use uma pasta nova.

```bash
t=$(mktemp -d /tmp/gude-f113.XXXXXXXX)
bash bancada/f113/preparar.sh "$t"
bash bancada/f113/fila.sh "$t" fisica reinicios dirigida2 pages controles memoria extras matriz
```

Cada etapa grava em $t/<etapa>.log. A matriz grava visual/e/etapas.tsv e visual/e/*.jsonl. Retomar com a etapa matriz preserva as tomadas. Se houver hash ausente, conferir os 300 controles e o estado antes de prosseguir. Não descartar resultados negativos. A R8c documenta como coletar controles adicionais com r/controles.py e conferir com r/arquivar.sh e r/placar.py. Na entrega, versionar as provas, remover só os worktrees prod e demo e a pasta temporária da F113, conferir unidades e carga.

03h41. Passaram os 138 cenários de Recomeçar, os pilotos (370), a recuperação, a lista, a demo (9ac326d3 no passo 420 e passo 60 ao vivo) e controles (vetor próprio negativo idêntico, 6 checkpoints em cada motor e recuo sem marcos no primeiro corte). A fila de memória está esperando load1 < 10 e o fim da unidade de extras, que roda os checkpoints da RTX. Na primeira preparação faltava o diretório de estresse na branch bancada. Depois faltou o módulo de relógio no recorte de pistas. Corrigido o link para a bancada inteira de 39535c1, com os arquivos idênticos aos de 3210199. As duas saídas aconteceram antes da primeira amostra de checkpoints. O arrasto da RTX já tinha passado e a retomada o preservou.

Após a memória e os extras, iniciar a matriz. Depois rodar `bash bancada/f113/arquivar.sh "$t"`, verificar `bash bancada/f113/conferir.sh` sob a unidade e o registro de carga, conferir a memória e redigir o relatório.

04h16. Extras completos (512 arrastos e 1.856 checkpoints). Nos índices 16 e 31 do Circuito Espacial a base confirmou as variantes em 99/302 e 61/302 sem Worker, 98/302 e 251/302 com Worker. Memória concluída às 04h15min35, 132 leituras válidas, carga de 8,38 a 9,99. A sessão foi interrompida durante a espera e retomada antes do lançamento da matriz. A unidade gude-f113-matriz começou às 04h15min58 em /tmp/gude-f113 e é a única prova em voo. Antes de retomar, confira systemctl, matriz.log, visual/e/etapas.tsv, a linha na carga e os últimos JSONL. Se saiu, avalie o motivo e retome com `bash bancada/f113/fila.sh /tmp/gude-f113 matriz` quando couber. A fila pula séries fechadas e preserva os resultados negativos.

Para resumir só a memória, use `node bancada/f113/resumir-memoria.mjs /tmp/gude-f113/e`. Após o arquivamento, a conferência completa também inclui a memória. A bancada da F113 fica na worktree original da sessão T3. Não remova essa worktree. A entrega é na branch aud/f113.

05h04. Primeira interrupção da matriz, depois de cinco séries completas. O caso tudo-caro-normal-1-911x697 de f73-rtx-1-2-w1 deu os hashes 4cff04e3 (69) e 0af777b5 (72) em 0/305, com a mesma câmera e o mesmo estado. O A/A também divergiu nos dois quadros. Foram preservados no JSONL e nos RGBA. A unidade gude-f113-trios está rodando mais 300 controles com barreira por quadro via `bash r/lancar.sh "$PWD" trios python3 -I "$PWD/r/controles.py" "$PWD/visual" f73-rtx-1-2-w1 tudo-caro-normal-1-911x697 72 300 0` na raiz do ensaio. Conferir trios.log, visual/e/controles e os dois índices. A matriz precisa ser retomada depois, mesmo se forem necessárias mais investigações. O placar final da R8c inclui os controles adicionais, sem apagar os originais.

07h17. A primeira série adicional da Tudo Caro terminou com 0/300 para cada hash, acumulado 0/605. A matriz foi retomada na mesma pasta às 05h33 e preservou as duas reprovações na série f73-rtx-1-2-w1. Em voo na RTX DPR 2, com 26 séries fechadas. Os dois hashes da Maratona nos índices 22 e 28 já reapareceram nos controles, que seguem até o final do lote. A unidade gude-f113-matriz sobreviveu à interrupção da sessão.

Para verificar se o histórico de janelas influencia os índices 69 e 72, há uma etapa adicional após a matriz. Em /tmp/gude-f113 copie aud/bancada/f113/vizinhos.py para lá e execute `bash r/lancar.sh "$PWD" vizinhos python3 -I "$PWD/vizinhos.py" "$PWD" 12` depois de conferir carga e unidades. Ela usa 12 navegadores em série, três bases em cada, com e sem casos vizinhos antes da prova, alterando só a cadência real no trecho final nas seis últimas sessões. Cada arquivo de controle tem o estado completo dos 76 quadros comparado ao original. Os controles da primeira série extra ficam em visual/e/controles e os novos recebem o sufixo cadencia. A etapa não foi lançada até aqui. Mesmo se os hashes continuarem exclusivos, concluir e arquivar a matriz com veredito NÃO. Quando faltarem cópias RGBA de variantes presentes nas bases, recupere-as com trios específicos como na R8c.

09h07. A unidade anterior da matriz fechou 29 séries e parou na 30ª, f73-rtx-2-2-w1, Tudo Caro normal 1280×720, quadros 3 e 64 exclusivos em 0/302. As 36 tomadas de vizinhos em DPR 1 acabaram sem reproduzir os hashes 69 e 72, agora 0/641. A unidade vizinhos2 repete esse controle para DPR 2 com o script atualizado, copiado para vizinhos2.py e argumentos "$PWD" 12 2. Uma fila já espera para retomar matriz, sem duplicar a coleta. Conferir antes de qualquer lançamento.

O roteiro arquivar.sh copia as provas mesmo se o placar final reprovar. No fim, recuperar os RGBA faltantes pelo procedimento da R8c e gerar o detalhamento das exclusivas com `node bancada/f113/pixels.mjs bancada/f113/dados/imagens`. Nenhuma alteração ou novo push das branches do produto está autorizado.

10h11. A segunda rodada de históricos terminou. A base não reproduziu os índices 3 e 64 em 338 tomadas cada. O caso tudo-caro-normal-2-911x697, índice 72, também ficou exclusivo em 305 tomadas. A matriz foi retomada às 10h08min13, com esses cinco hashes preservados. Antes de retomar confira a unidade, a fila, a carga e etapas.tsv. São esperadas 48 séries com saída zero após percorrer todos os casos, mesmo que casos reprovados já registrados na tentativa anterior façam o placar final retornar 1.

Depois da matriz, em /tmp/gude-f113, use uma unidade por vez e confira o término de cada uma. O lançador assíncrono grava em <etapa>.log e espera carga e vez. O placar da R8c valida os SHA-256 dos RGBA. O roteiro copias busca trios da base para obter os pixels descartados por igualdade inicial que variaram nos controles posteriores.

```bash
bash r/lancar.sh "$PWD" copias bash "$PWD/aud/bancada/f113/copias.sh" "$PWD"
bash r/lancar.sh "$PWD" arquivo bash "$PWD/aud/bancada/f113/arquivar.sh" "$PWD"
bash r/lancar.sh "$PWD" conferencia bash -c 'cd "$1/aud"; bash bancada/f113/conferir.sh' verificar "$PWD"
```

A saída 1 é esperada em arquivo e conferencia somente por EXCLUSIVA. Conferir o fim dos logs, incluindo a mensagem Registros conferidos. Registrar frequências finais, deltas de pixels e medições no README antes da limpeza.

11h40. 44 séries fechadas, incluindo todas as da RTX. Em voo na F73 SwiftShader DPR 2 a 9 ms sem Worker, na mesma unidade desde 10h08. Permanecem cinco hashes exclusivos em três provas. O README local já contém as seções de alterações, física, demo e memória. Completar imagem e conferência após as 48 séries e os trios de recuperação, revisar o veredito com o placar definitivo e limpar conforme acima. Nenhuma etapa de cópias, arquivamento final ou conferência foi lançada ainda.
