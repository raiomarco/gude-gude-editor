# Atualização dos PRs para a v2.95 (rodada R6, 12/12/2026)

O Felps lançou a v2.95 (`b340a53`) em 11/12. Ela mexe na física (parede em pedaços, CCD só nas rápidas, bumper espelho e portal em S nas pistas novas), no desenho, no editor e no código. Os PRs 5, 7, 9, 11, 13, 14, 16 e 17 conflitavam; os demais combinavam limpo, mas também foram refeitos e provados.

Cada PR foi refeito sobre a v2.95 (`v295/<nome>` no fork) e provado contra ela:
- física idêntica nos 44 casos e em 6 casos novos da v2.95 (bumper espelho, portal em S, parede em pedaços, CCD), com e sem Worker;
- largada de checkpoint com 300 passos iguais;
- RGBA e câmera efetiva sem diferença na RTX e em software, DPR 1 e 2, com e sem Worker, a 2 e 9 ms, mais a bateria de seis cortes;
- revisões só leitura: A10 (Opus, PR 9), A11 (Sonnet, PR 4) e A12 (Fable, PR 8), sem bloqueante; os comentários foram corrigidos na F99a (tokens idênticos).

O push é forçado (`--force-with-lease` com o head atual) e só acontece com o «push aprovado <SHA>» do Marco.

| PR | Branch | Head atual | SHA novo | Ganho na v2.95 (em janela) |
|---|---|---|---|---|
| PR 4 · codificar | `pr/codificar` | `163a3d0` | `f96512a` | gerar código 331 → 40 ms (pista com Ligação ganha menos) |
| PR 7 · leituras do Rapier | `pr/leituras-rapier` | `3e90883` | `59a36b3` | FPS +11% (RTX) / passo −6% (software); em Node, passo −25% |
| PR 8 · grade fina | `pr/grade-fina` | `df90801` | `782cf6a` | checkpoint na Maratona 3,0 s → 0,2 s; grade 41 → 7,6 MiB |
| PR 9 · preparar a pista | `pr/preparar-pista` | `73bbd85` | `4c1f82d` | checkpoint na Maratona 2,7 s → 35 ms |
| PR 11 · montagem no editor | `pr/montagem-editor` | `a422b5f` | `f350038` | montar e abrir −62% (200 peças) |
| PR 13 · cache de desenho | `pr/desenho-cache` | `0ec5ed5` | `ff749e5` | miniatura 14 → 1 ms (RTX), 45 → 0,6 ms (software) |
| PR 14 · reuso no editor | `pr/reuso-editor` | `93faaa5` | `205daab` | abrir −54%; ao Testar, montagem −94% |
| ~~PR 16 · diagnóstico do Testar~~ | `pr/diagnostico-testar` | `7e14183` | ~~`ac0b1d2`~~ | FORA do pedido (12/12): a revisão A17 achou um bloqueante na câmera do checkpoint ao Recomeçar durante a carga; volta depois da correção (F100) |
| PR 17 · Worker do Testar | `pr/worker-testar` | `1edac0c` | `6ff4580` | Maratona 1.000 bolinhas, CPU 4×: 33,5 → 60 FPS (RTX), 17,8 → 38,1 FPS (software) |

Fechar: PRs 3, 5, 6, 10, 12 e 15 (`FECHAMENTOS-imagem.md`, seção v2.95). Evidências: `aud/r6a`, `aud/r6b1`, `aud/r6b2`, `aud/r6b3`, `aud/f99a`.

## Comentário curto para os PRs 4, 7, 8, 9, 11, 13 e 14 (depois do push)

```markdown
Atualizei pra v2.95. A física continua batendo nos casos de teste, agora também com o bumper espelho, o portal em S e a parede em pedaços, e os quadros seguem iguais aos da v2.95, com e sem placa de vídeo.
```

## Comentário do PR 17 (depois do push de `6ff4580`)

```markdown
Atualizei o Worker do Testar pra v2.95 e aproveitei pra enxugar. O Worker adianta até oito passos e o desenho espera o passo que o relógio pediu; tirei um caminho que nunca rodava no Testar e pus prazo nas esperas: se a física em segundo plano travar ou demorar demais, o Testar avisa e volta pro modo normal. O Worker agora recebe a versão da pista (pro bumper e o portal seguirem a regra da 2.95) e religa as paredes em pedaços. Continua opcional com `?worker=1`; sem isso o Testar fica igual ao da v2.95.

Os quadros bateram com a v2.95 na placa de vídeo e em software, com o Worker ligado e desligado, em DPR 1 e 2, e a física bateu nos 44 casos de teste e nos casos novos da 2.95. Na Maratona com 1.000 bolinhas e CPU 4× mais lenta, foi de 33,5 pra 60 FPS com placa de vídeo e de 17,8 pra 38,1 FPS só com o processador.
```
