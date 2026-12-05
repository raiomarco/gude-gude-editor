# Zoom mais liso no Testar 3D

## Texto do PR

No Testar 3D, a pista inteira ganha três imagens em resoluções diferentes, preparadas uma vez em um Worker. Durante zoom, pinça ou arrasto, o desenho pode mostrar uma **versão esticada e mais leve** de parte da cena. Em DPR 2, a composição do arrasto usa 1× CSS e a aproximação também pode baixar temporariamente a resolução das bolinhas.

Quando a câmera para, os ladrilhos nítidos voltam do centro para as bordas, com a pirâmide cobrindo os espaços ainda sem ladrilho. O quadro termina na resolução nominal, com o pintor original. A prova de pixels abaixo registra as diferenças devidas à reciclagem de canvas da v2.7.

## Bancada

Surge, Intel Core i9-13980HX, RTX 4090 Laptop, Chromium 157.0.8103.38 com Canvas 2D acelerado e ANGLE/Vulkan, viewport CSS de 1.280 × 720. Chromium e processo GPU nas CPUs 16–17 em escopo do systemd com 4 GiB. Node na CPU 18. Grupos e carga de início e fim de cada roteiro estão nos JSONL.

A bancada usa Maratona e Longa, 1.000 bolinhas, DPR 1 e 2, semente e passo fixos. A rodada com queda usa o agendador da bancada e exercita os cortes no renderer original. A da pista toda mede os quadros depois de Home. Em zoom e pinça, a janela de pausa inclui os trechos sem entrada no meio do roteiro.

### Reprodução no surge

Os comandos rodam na branch da bancada. `PLAYWRIGHT_MODULE` aponta para o Playwright instalado na máquina, e `pasta` deve apontar para um diretório de trabalho separado. A referência de canvas novo troca apenas o reaproveitamento de tela na v2.7.

```sh
export PLAYWRIGHT_MODULE=/caminho/para/node_modules/playwright
pasta=$(mktemp -d)
candidato=pr/zoom-piramide
mkdir -p "$pasta/pixels" "$pasta/controle" "$pasta/base" "$pasta/candidato"
bancada/spike-zoom/carga.sh --base 0741412 --candidato "$candidato" --pistas longa --dpr 1 --roteiros zoom --pausa-tempos 48 --repeticoes 2 --perfil > "$pasta/volta.jsonl"
bancada/spike-zoom/carga.sh --base 0741412 --candidato "$candidato" --queda nao,sim --roteiros pan,zoom,pinca,vai-volta,toda --pausa-tempos 48 --repeticoes 1 > "$pasta/tempos.jsonl"
python3 bancada/spike-zoom/resumir.py "$pasta/tempos.jsonl"
bancada/spike-zoom/carga.sh --base 0741412 --candidato "$candidato" --roteiros zoom --pausa-tempos 48 --repeticoes 1 --memoria > "$pasta/memoria.jsonl"
python3 bancada/spike-zoom/resumir.py "$pasta/memoria.jsonl" --memoria
bancada/spike-zoom/carga.sh --base 0741412 --candidato "$candidato" --queda nao,sim --roteiros pan,zoom,pinca,vai-volta,toda --pausa-pixels 112 --pixels-sem-raf --repeticoes 1 --imagens "$pasta/pixels" > "$pasta/pixels.jsonl"
python3 bancada/spike-zoom/resumir.py "$pasta/pixels.jsonl" "$pasta/pixels" --jsonl "$pasta/diferencas.jsonl"
git archive 0741412 | tar -x -C "$pasta/base"
git archive "$candidato" | tar -x -C "$pasta/candidato"
bancada/spike-zoom/fisica.sh "$pasta/base" "$pasta/candidato" "$pasta/fisica"
```

## Compatibilidade e reversão

A base é a v2.7 (`0741412`). Para reverter a mudança inteira, use `git revert ec280f04b1f778d3e151aeb9e4b1ed8195fa61a4`. O commit do rascunho contém apenas `desenho.js`, `externo.js` e `piramide-worker.js`.

`git merge-tree --write-tree` encontrou cinco conflitos textuais. A simulação usou o SHA local de cada branch e o seu SHA revalidado na v2.7, conforme o [inventário da rodada](../provas-0741412/prs.tsv). As duas pontas deram o mesmo resultado para todos os 13 PRs.

| Arquivo | PRs com conflito |
| --- | --- |
| `desenho.js` | 12 Queda rampa, 13 Desenho cache |
| `externo.js` | 14 Reuso editor, 16 Diagnóstico Testar, 17 Worker Testar |

Os PRs 3, 4, 5, 7, 8, 9, 10 e 11 juntam sem conflito textual. Os PRs 6 e 15 são obsoletos. O PR 17 e este rascunho alteram a abertura, a saída e o ciclo de vida do Testar. Se os dois entrarem, a resolução precisa conservar a liberação do Worker de raster e do motor da física.
