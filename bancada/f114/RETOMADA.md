# F114 · 17/12/2026, 12h04 de Brasília

A unidade gude-f114-base iniciou às 12h04min06 com load1 18,02. A pasta é /tmp/gude-f114.CgQyeZh6. A worktree é a da própria sessão. Não criei outras. Verifique antes de retomar.

```bash
t=/tmp/gude-f114.CgQyeZh6
systemctl --user list-units 'gude-f114*' --no-pager --plain | cut -c1-78
grep '^gude' ~/liderancas/carga.tsv
tail "$t/base.log"
grep -c '"tipo":"controle"' "$t"/visual/e/base/*
```

A F113 em 86ca243 já inclui 300 controles com barreira para DPR 1. Aqui são três lotes novos de 300, sequenciais, em trios com barreira em cada quadro. A referência é d0b95ec com o motor original. O parâmetro w1 identifica a série onde a candidata usou Worker. A versão otimizada em opt.worker é cea94e1 e só será usada na etapa seguinte se ainda faltar hash. Consulte o quadro de exclusivas no README da F113.

Se o serviço acabar, confira a contagem e o estado de cada controle. Não sobrescreva os JSONL. O script da R8c abre a saída em modo exclusivo. Para continuar depois de uma falha prepare outro diretório de ensaio e limite o laço aos casos e quantidades restantes. Não duplique a unidade. O lançador da R8c adaptado na preparação e o script da carga fazem a reserva. Aguarde load1 até 60, sem medir tempo.

```bash
# Só se a etapa base não cobrir os cinco índices.
bash "$t/r/lancar.sh" "$t" opt bash "$PWD/bancada/f114/trios.sh" "$t" opt
```

Se restar variante só da F113, testar repetibilidade em 96a7ae8, fazer bisseção sobre cea94e1 e provar eventual correção -c na RTX Worker e na física. Só a reprodução pela base libera cada hash. Nenhuma publicação autorizada. Push pelo helper HTTPS somente de aud/f114 em bancada/f114. Solicitar à liderança autorização por SHA exato para qualquer branch de produto nova. Limpar a pasta de ensaio após arquivamento e verificação.

12h06. Há um processo leve seguir.sh à espera da base. Ele confere os cinco alvos e só lança a unidade opt se ainda houver exclusivas após 300 tomadas por caso. Conferir também opt.log, visual/e/opt, o processo e o registro da carga antes de qualquer lançamento. A cópia de conferir.py no diretório temporário é a usada pela fila. Para rodar manualmente a mesma conferência a partir da raiz da auditoria use `python3 -I "$t/conferir.py" "$t/visual/e"`. A execução manual após opt requer os três lotes completos dessa versão.

12h38. DPR 1 em 911×697 concluído, nenhum dos dois alvos em 300 tomadas válidas. Houve duas repetições de navegação antes da fita. O conferidor em /tmp e na auditoria aceita esses registros sem contá-los. DPR 2 em 1280×720 começou às 12h36min18, load1 12,78.

13h51. Base encerrada às 13h50min29. Dados arquivados em dados/base. As tomadas 111 e 243 repetiram juntas os índices 3 e 64 em 1280×720 DPR 2, inclusive RGBA byte a byte. Os três alvos em 911×697 não apareceram. A unidade opt começou às 13h50min57 com load1 14,65 e a fila terminou. Verifique opt.log e visual/e/opt. Após as 900 tomadas use `bash bancada/f114/arquivar.sh "$t"` na raiz. Ainda não publicar.

17/12 15h30 (liderança). A executora codex parou às 15h20 por limite de uso do provider. A unidade opt terminou às 15h19 com 3 × 300 tomadas, arquivadas pela liderança com `arquivar.sh`. Resultado: a otimizada publicada cea94e1 também gera os cinco alvos — `4cff04e3` e `0af777b5` (DPR 1 911×697, tomada 28), `6544104c` (DPR 2 911×697), `3667078c` e `4866cc8b` (DPR 2 1280×720, 3/300). Os dois de 1280×720 já foram reproduzidos pela base (tomadas 111 e 243): liberados pela regra (d). Os três de 911×697 vêm de antes da F113 e ainda não apareceram na base (0/300 em trios + 0/641 da F113). Cauda longa nos dois lados: a base também gera variantes de uma ocorrência que a opt não gerou (ex.: `a6d1105d`, DPR 2 911×697). Próximo: mais tomadas da base em 911×697 (DPR 1 e 2), em trios e em outros formatos de concorrência, com carga registrada.

## F114b · 17/12/2026, 15h35 de Brasília

Executora Claude (T3, worktree própria, branch local `f114b` que acompanha `aud/f114`). Só a base d0b95ec, só os três alvos de 911×697: `4cff04e3` (DPR 1, índice 69), `0af777b5` (DPR 1, índice 72) e `6544104c` (DPR 2, índice 72). O laço para assim que a base reproduzir os três com RGBA byte a byte igual a `dados/rgba`.

Roteiros novos, todos em `bancada/f114/`:

- `f114b-preparar.py` copia `r/controles.{py,mjs}` para `$t/<lote>/` com N páginas por grupo e barreira de N (3 = trio, 2 = par, 1 = página isolada), saída em `visual/e/<lote>/` e RGBA próprio em `visual/e/<lote>/rgba/` (os alvos gravados pela otimizada em `visual/e/rgba` ficam fora da prova). Cada controle grava `formato`, `load1` e `mhz` (média das CPUs 8–15).
- `f114b.sh` é o corpo da unidade: lotes `b-trio1` e `b-trio2` (300 por caso cada, total 600 em trios), depois `b-par1` (300) e `b-iso1` (300), sempre só nos casos que ainda faltam. Espera load1 ≤ 60 antes de cada caso e registra data, load e MHz no log.
- `f114b-conferir.py` valida os JSONL como o `conferir.py` (ambiente RTX, base, âncora e estados da F113, fitas iguais) e conta os hashes. `faltam` sai com 3 quando nada falta.
- `f114b-lancar.sh` copia os roteiros para `$t/f114b/` e lança `gude-f114b-<etapa>` com `f114b-carga.sh` (linha `gude-f114b-<etapa>-<pid>` no `carga.tsv`, removida por trap).

O symlink `visual/aud` passou a apontar para a worktree desta executora (`t3-2644d7b8…`); antes apontava para a worktree da executora codex.

Piloto `gude-f114b-piloto` (15h25–15h32, load1 19,7–39,7): 6 tomadas por caso em cada formato (`b-pt`, `b-pp`, `b-pi`), validação completa, nenhum alvo. Ritmo: trio ≈ 10 s, par ≈ 8 s, isolada ≈ 15 s por tomada.

Para conferir ou retomar:

```bash
t=/tmp/gude-f114.CgQyeZh6
systemctl --user list-units 'gude-f114b*' --no-pager --plain | cut -c1-78
grep '^gude' ~/liderancas/carga.tsv
tail -20 "$t/f114b-base.log"
python3 -I bancada/f114/f114b-conferir.py tsv bancada/f114/dados/rgba "$t"/visual/e/b-{trio1,trio2,par1,iso1}
# Retomar só o que falta, com nomes de lote novos (os antigos não podem ser sobrescritos):
bash bancada/f114/f114b-lancar.sh "$t" base2 "trio3:3 par2:2 iso2:1"
```

18h52. Unidade `gude-f114b-base` iniciada às 15h33min15 (load1 20,56). Concluídos, sem nenhum dos três alvos: `b-trio1` e `b-trio2` (2 × 300 trios por caso) e `b-par1` em DPR 1 (300 em pares). O load1 passou de 60 uma vez, durante `b-trio2` DPR 2 (máximo 64,24, sem início de unidade nesse momento). Em andamento: `b-par1` DPR 2, depois `b-iso1`. Os JSONL completos ficam em `$t/visual/e/b-*`; ainda não arquivados.

### Resultado da F114b · 17/12/2026, 22h05

**Veredito: NÃO PUBLICAR otimizado-2.97-b/pages-2.97-b.** A base d0b95ec não reproduziu nenhum dos três alvos de 911×697 em 1.218 tomadas novas por caso. A regra (d) não libera nenhum deles.

A unidade `gude-f114b-base` rodou das 15h33 às 22h00, com `Result=success`. Todos os lotes passaram pelo `f114b-conferir.py`, que confere ambiente RTX 4090, base d0b95ec, âncora e estados da F113 e fitas iguais. O `faltam` final listou os dois casos.

| Lote | Formato | Tomadas por caso | load1 DPR 1 | load1 DPR 2 | MHz 8–15 |
|---|---|---:|---|---|---|
| b-pt | trio (piloto) | 6 | 33,5–39,5 | 30,6–34,6 | 2.050–2.575 |
| b-pp | par (piloto) | 6 | 26,0–28,1 | 21,1–23,1 | 1.814–2.677 |
| b-pi | isolada (piloto) | 6 | 19,7–37,0 | 20,6–34,2 | 1.993–3.000 |
| b-trio1 | trio | 300 | 15,9–42,7 | 17,1–40,5 | 1.671–3.900 |
| b-trio2 | trio | 300 | 16,6–29,7 | 19,8–64,2 | 1.774–3.785 |
| b-par1 | par | 300 | 19,6–42,7 | 17,0–41,3 | 1.798–3.600 |
| b-iso1 | página isolada | 300 | 12,5–46,0 | 8,0–47,0 | 1.789–4.642 |

| Alvo | Caso | Base F113 | Base F114 (trios) | Base F114b | Base total | Opt cea94e1 (F114) | -b 96a7ae8 (F113) |
|---|---|---:|---:|---:|---:|---:|---:|
| `4cff04e3` | DPR 1, índice 69 | 0/641 | 0/300 | 0/1.218 | **0/2.159** | 1/300 | 1 (tomada única da prova) |
| `0af777b5` | DPR 1, índice 72 | 0/641 | 0/300 | 0/1.218 | **0/2.159** | 1/300 | 1 (tomada única da prova) |
| `6544104c` | DPR 2, índice 72 | 0/308 | 0/300 | 0/1.218 | **0/1.826** | 1/300 | 1 (tomada única da prova) |

A coluna F114b se divide assim, por caso: 618 trios (600 + 18 do piloto), 306 pares e 306 com página isolada. Nenhum formato produziu os alvos.

A página isolada foi o formato mais estável: 300/300 no hash comum nos dois casos, sem nenhuma variante. Os trios e os pares produziram a cauda rara da base. Em DPR 1 vieram `3c037cf8`, `bf34085a` e `e49b61a2`, todos já vistos antes, e uma variante nova, `852aeda0` (índice 72, 1/300). Em DPR 2 vieram `97f83eaf`, `5a2f4de9` e `a21796c4`, além de duas novas, `bd913ef9` e `5191e012`. Também vieram `365fd5d0` (3/300) e `3eb605a7` (1/300), que até a F114 só a opt cea94e1 tinha produzido. Agora a base reproduz as duas. O detalhe por hash está em [dados/f114b/frequencias.tsv](dados/f114b/frequencias.tsv), e os registros completos, em `dados/f114b/b-*/`.

Leitura: os três alvos seguem exclusivos das otimizadas. Eles aparecem tanto na -b quanto na **otimizada já publicada cea94e1**, com cerca de 1/300 cada. Se a regra (d) vale também para a cea94e1, a versão publicada está na mesma situação. Fica para a liderança decidir se isso pede bisseção sobre cea94e1 (próximo passo previsto acima) ou uma revisão da regra para caudas longas da RTX.

Reproduzir a tabela na raiz da auditoria:

```bash
d=bancada/f114/dados/f114b
python3 -I bancada/f114/f114b-conferir.py tsv bancada/f114/dados/rgba $d/b-{pt,pp,pi,trio1,trio2,par1,iso1}
```

A pasta de ensaio `/tmp/gude-f114.CgQyeZh6` foi removida depois do arquivamento.
