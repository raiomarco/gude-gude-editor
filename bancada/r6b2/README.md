# R6b-2 · Portes para a v2.95

Base `b340a533a79563364de8735aaa85bf66395daf67`. As quatro branches são independentes. [Refs e SHAs](evidencias/refs.tsv) · [Diff stat](evidencias/diff-stat.txt) · [Merge-tree](evidencias/merge-tree.txt)

- PR 7 · Leituras do Rapier. O porte preserva o CCD acima de 16 m/s e a busca de portais da v2.95. Cada leitura reutiliza o vetor do passo até copiar seus números. O turbo invalida a leitura anterior.
- PR 11 · Montagem do editor. Cherry-pick limpo.
- PR 14 · Reuso do editor. A abertura e o Testar preservam `jogo`, que também entra na chave de montagem. Salvar e gerar código mantêm o fluxo v2.95. O Testar remonta se a análise guardada tiver um erro de campo, pois sua montagem usa as próprias opções.
- F92b · Índice de avisos. Dois cherry-picks limpos preservam o limiar de 4 canhões e 48 pisos, a ordem da busca e o retorno à busca direta se o piso exceder o limite da grade.

A janela Xvfb confirmou o Canvas e raster acelerados na RTX 4090, com ANGLE e Vulkan. [Sonda](evidencias/rtx.jsonl)

## Reprodução

A referência de física é a da R6a. Os checkpoints reaproveitam as seis bandeiras da R6b-1 e carregam o Rapier específico de cada braço. A comparação usa `Object.is` nas posições iniciais e no estado de cada um dos 300 passos por bandeira.

A prova de janela combina raster RTX e software, DPR 1 e 2, custo interno de 2 e 9 ms e Worker ligado e desligado. Os braços com Worker usam o fluxo A4, o transporte de cortes de `130fb73` e a carga de botões e portas da A4 na R5. O Worker avança por solicitação nas fitas para fixar a fronteira de cada corte. As provas registram a câmera efetivamente passada para o desenho e as frequências dos hashes da base.

Na medição da Maratona, o perfil A usa RTX e o B usa raster em software. Os dois reduzem a velocidade da CPU do renderizador em 4× e usam mil bolinhas com a mesma semente. O custo por passo e a cadência de quadros são registrados separadamente. Na medição do editor, a fita de 200 peças registra as chamadas de montagem. Nos avisos, a fita F92 roda em janela RTX e mede os movimentos que recalculam os choques.

```bash
t=/tmp/gude-r6b2-repro
r="$PWD/bancada/r6b2/roteiros"
bash "$r/preparar.sh" "$t"
bash "$r/preparar-navegador.sh" "$t"
systemd-run --user --unit=gude-r6b2-repro-fisica --collect bash "$r/executar.sh" "$t" "$PWD" fisica checkpoint
# Depois da saída da unidade de física, os roteiros seguintes publicam em aud/r6b2.
systemd-run --user --unit=gude-r6b2-repro-janela --collect bash "$r/executar-navegador.sh" "$t" "$PWD" dirigidas r5 seis-cortes ganho
```
