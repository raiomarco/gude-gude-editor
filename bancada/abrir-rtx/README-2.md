# F65b · Maratona na RTX ainda não passou

Em 06/12/2026, no surge, a v2.7 `0741412` e a candidata `43b00b2` foram comparadas na Maratona, em simples e 3D, DPR 1 e 2 e custo interno fixado em 2 e 9 ms. **A candidata não passou:** em 3D, DPR 2, custo 9 ms, seis quadros posteriores ao carregamento divergiram. A causa não foi isolada.

## Primeiro quadro de carregamento

Foram cinco tomadas da v2.7 e três da candidata em cada combinação; onde cinco não cobriram uma variante da candidata, foram acrescentadas dez tomadas da v2.7, no mesmo perfil e custo. Todas as 24 candidatas ficaram dentro do conjunto de variantes da respectiva referência. Os prefixos abaixo identificam o SHA-256 do RGBA da janela; os hashes completos, os hashes do canvas e os resultados individuais estão em [resumo.jsonl](evidencias-2/resumo.jsonl).

| Modo | DPR | 2 ms | 9 ms |
|---|---:|---|---|
| Simples | 1 | `5dbae0fd0fd9`, `f7c7f38049cc` | `5dbae0fd0fd9`, `f7c7f38049cc` |
| Simples | 2 | `71a1debc5e15`, `a247f799d80f`, `c9bc2acef71c` | `71a1debc5e15`, `a247f799d80f`, `c9bc2acef71c` |
| 3D | 1 | `25057e1d6ed0`, `dd5233ca0b9f` | `25057e1d6ed0`, `dd5233ca0b9f` |
| 3D | 2 | `a039f85508fc`, `cb913914a011`, `e71e287bfb60` | `a039f85508fc`, `cb913914a011`, `e71e287bfb60` |

## Quadros seguintes e reteste

Sete das oito combinações passaram integralmente, inclusive estado e física. Em 3D/DPR 2/9 ms, as 15 referências foram iguais nos quadros seguintes; as três candidatas da série principal divergiram nos quadros `pronto-1` a `pronto-3` e `largou-1` a `largou-3`, tanto no RGBA da janela quanto no canvas. A física e os estados registrados coincidiram. No reteste isolado com cinco referências e três candidatas, duas candidatas coincidiram nos quadros seguintes e uma voltou a divergir nos mesmos seis. No primeiro quadro desse reteste, uma candidata não apareceu nas cinco referências do próprio reteste, mas apareceu no conjunto ampliado da série principal. Não se conclui que a alteração cause a divergência: ela depende das condições da coleta e ainda precisa de investigação.

[Coleta principal](evidencias-2/maratona.jsonl) · [reteste](evidencias-2/reteste.jsonl) · referências adicionais: [simples 2/9](evidencias-2/extra-simples-2-9.jsonl), [3D 1/2](evidencias-2/extra-3d-1-2.jsonl), [3D 2/2](evidencias-2/extra-3d-2-2.jsonl), [3D 2/9](evidencias-2/extra-3d-2-9.jsonl). Os números após o modo são DPR e custo em ms.

Chromium 159 em Xvfb, RTX 4090 Laptop via ANGLE Vulkan e Canvas 2D acelerado confirmado por CDP; navegador limitado a 4 GiB e CPUs 4–11, Node na CPU 2. Relógio e semente fixos; WASM bloqueado até terminar os quadros de carregamento. Cada unidade usou o registro de carga e o removeu ao terminar.

A prova da página não foi executada e `otimizado-2.7-abrir` e `pages-2.7-abrir` não foram criadas, pois essas etapas dependiam da aprovação da Maratona. **Não está pronto para publicar.**

## Reprodução da análise

`python3 bancada/abrir-rtx/analisar-2.py bancada/abrir-rtx/evidencias-2/maratona.jsonl bancada/abrir-rtx/evidencias-2/extra-simples-2-9.jsonl bancada/abrir-rtx/evidencias-2/extra-3d-1-2.jsonl bancada/abrir-rtx/evidencias-2/extra-3d-2-2.jsonl bancada/abrir-rtx/evidencias-2/extra-3d-2-9.jsonl` retorna código 1 enquanto houver divergência. O método de extração das revisões e a execução sob systemd seguem [README.md](README.md); os seletores da matriz são `F64_PISTAS`, `F64_MODOS`, `F64_DPRS` e `F64_CUSTOS`.
