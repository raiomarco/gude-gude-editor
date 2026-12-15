# GUDE GUDE • R8b-2 • v2.97

Base do autor em `d0b95eca2013a2d4d6f1e82e060cbc415dc1d96b`. Cada proposta tem um commit e esse pai direto. O [registro de mesclas](resultados/mesclas.txt) contém os hashes completos, as estatísticas por arquivo e as árvores de teste.

| Porte | Branch no fork | Commit | Arquivos | Linhas |
|---|---|---|---:|---:|
| 13 | `v297/desenho-cache` | `1fe44345b9052cb06197c879afe8e7de8f58ba0f` | 2 | +121 −22 |
| 14 | `v297/reuso-editor` | `c74bdf8b6ce2679dae384b3e63d3c70db12a3ac3` | 3 | +55 −24 |
| 17 | `v297/worker-testar` | `dba0472a80d7a46f3db8978858a7fe83d24099b2` | 4 | +520 −32 |

- No 13, a rotina de restauração do autor invalida texturas e miniaturas, inclusive a contagem dos pixels. A geração dos atlas também muda quando as fontes das bolinhas são restauradas. A conferência ocorre antes do retorno pelo atlas ativo.
- No 14, o editor reaproveita a montagem completa enquanto a chave for válida. Os avisos de choque são próprios da análise do editor. A identidade dessa análise continua controlando a espera das camadas. O Testar mantém diagnóstico, verificação de WebAssembly, recuperação e descarte ao sair.
- No 17, `?worker=1` usa o Worker opcional. O Testar controla o enquadramento, geração da abertura, relógio, pintura e tratamento de erros. Recomeçar na mesma abertura preserva a pista. Sair libera o mundo e as referências à pista e à grade. O Worker pode permanecer disponível com o Rapier inicializado.

As três propostas mesclam entre si, em pares com os seis portes anteriores e em sequência com 4, 8, 9, 11, 22 e 23. A última árvore é `bb80502020d00f328c854f979f586c12acdceb75`. As provas de execução cobrem cada proposta e o trio. A combinação dos nove foi verificada com `git merge-tree`.

## Batalha e falhas do Testar

O controlador de batalha tem funções que o Worker não recebe por clonagem estruturada. A distribuição do editor não inclui o módulo da arena. Ao encontrar `sim.batalha`, o porte 17 retoma a física na página. Recria a simulação com as opções originais, refaz a largada no passo correspondente e reproduz só até o último passo visível. Descarta os futuros já calculados, mantém o controlador e continua localmente. O custo de uma ativação tardia cresce com a duração da partida. A reconstrução cobre as ações existentes no Testar publicado. Os cortes injetados pelos roteiros são exclusivos dos testes.

Em [recuperação](resultados/recuperacao.jsonl), 17 e trio passaram em cinco situações cada um. A falha induzida em `postMessage` na abertura voltou ao motor local com a semente prevista. Um erro depois da largada mostrou o diagnóstico e Recomeçar funcionou localmente. A perda de contexto interrompeu o desenho, o retorno manteve a simulação e a falha do 3D voltou ao modo simples com aviso. Recomeçar durante a carga e sair com quadro pendente não deixaram simulação ativa. A batalha sintética entrou no passo 12 após a largada no passo 4. As poses e a assinatura coincidiram com o motor local até o passo 43 em 30 quadros adicionais, com 930 impulsos e assinatura final `a3fde017`.

## Método

- Referências da v2.97 em `39535c1`. A paridade diagnóstica dos dois casos de batalha mede a reprodução do defeito publicado, separada dos 57 casos. Os portes deixam o arquivo de física intacto.
- A prova do transporte executa os módulos do Worker em `worker_threads` e inclui a assinatura no retrato de bancada. Compara o número do passo, a assinatura e, por bolinha, `x`, `y`, `ax`, `ay`, `g`, `ag`, `viva` e `chegou`. O cenário de queda acrescenta o protocolo de corte só à cópia de bancada e permite ao Worker adiantar passos.
- Sem o parâmetro, a referência é a base intacta. Com o parâmetro, a [referência temporária](resultados/controle-worker.txt) é o controle independente da R8b-1. Para medir 13 e 14 nesse modo, cada uma é combinada separadamente com 17. O trio também é verificado nos dois modos.
- O Chromium roda em janela no Xvfb, com escopo de 4 GiB e CPUs 8 a 15. Cada execução confere o renderizador, o canvas e a rasterização. A comparação exige a câmera efetivamente usada na pintura. O comparador guarda PNG ou RGBA gzip de ambas as imagens em caso de diferença. Para um hash exclusivo, exige pelo menos 300 tomadas da base e a reprodução do hash no quadro correspondente.
- A [arena sintética](roteiros/arena.mjs) tem dois anéis e um centro, setores de piso, contornos, riscos, faixas e 48 bolinhas. Passa pelo Testar, alterna zoom com raio mínimo, repinta uma fonte do atlas, derruba os anéis e verifica o pré-desenho e a sombra. Aciona `contextrestored` com miniaturas e texturas quentes, confere a invalidação imediata e a segunda após um segundo no relógio controlado. Verifica 57 capturas, incluindo cartões e retorno da tela. A perda de contexto é simulada, sem desconectar a GPU.

## Reproduzir

Os [roteiros](roteiros) usam os históricos da bancada, Playwright, Chromium, Xvfb, Node, Python e o ambiente Linux do surge. Execute a montagem a partir da raiz desta branch em uma pasta temporária vazia. Em seguida lance uma etapa por vez com o registrador de carga. Espere a conclusão da unidade anterior.

```bash
bash bancada/r8b-2/roteiros/montar.sh "$t"
bash "$t/r/lancar.sh" "$t" completar
bash "$t/r/lancar.sh" "$t" transporte
bash "$t/r/lancar.sh" "$t" piloto
bash "$t/r/lancar.sh" "$t" extensao
bash "$t/r/lancar.sh" "$t" serie
python3 -I "$t/r/organizar.py" "$t/e"
python3 -I "$t/r/resumir.py" "$t/e"
```

## Resultados da primeira etapa

| Prova | 13 | 14 | 17 | Trio |
|---|---:|---:|---:|---:|
| Referências oficiais, oito grupos | 57/57 | 57/57 | 57/57 | 57/57 |
| Diagnóstico separado de batalha | 2/2 | 2/2 | 2/2 | 2/2 |
| Bandeiras, 30 bolinhas por 300 passos | 6/6 | 6/6 | 6/6 | 6/6 |
| Worker, abertura e Recomeçar nas seis bandeiras | — | — | 12/12 | 12/12 |
| Worker, corte no piso ocupado e queda | — | — | 6/6 | 6/6 |
| Recuperação e batalha no navegador | — | — | 5/5 | 5/5 |

[Registros por caso](resultados). No transporte, cada execução com Recomeçar tem três passos adicionais antes da largada. Cada série de seis quedas chegou ao passo 300 com as 30 bolinhas fora da pista. O [piloto da combinação](resultados/piloto) comparou 640 capturas na RTX, DPR 1, custo de 2 ms, nos dois modos. Não houve divergência. A matriz completa continua em execução. Até o fechamento desta etapa a carga não permitiu aferir ganho.

## Matriz de imagem

[Resultados por árvore e série](resultados/imagens.tsv) e [conferência automática](resultados/verificacao.txt). A R5 tem 26 casos por árvore, incluindo a arena, composição HTML em 759, 760 e 761 px, arrasto e ciclo do Testar. As três pistas com seis cortes incluem o portal e o bumper. A F73 cobre a Maratona e a Tudo Caro, com e sem queda, em 1280×720, 320×239, 585×464, 911×697 e 1920×1080. Cada perfil completo soma 10.384 comparações nas quatro árvores.

O primeiro perfil fechado, RTX, DPR 1, custo 2 ms e motor local, passou. A base produziu duas variantes no quadro 12 de `f52/2/cima1/3d`, com frequências 3 e 2. Ambas estão em [RGBA](resultados/rgba). Nenhuma candidata saiu do conjunto de hashes da base. A grade seguinte está em execução. Veja a restrição de aprovação abaixo.

### Reprovação do desenho no ciclo da Maratona

**Não aprovar o porte 13.** Na RTX, DPR 1, custo 2 ms, com Worker, a árvore do 13 combinada com o 17 produziu oito hashes ausentes da base no primeiro 3D, índices 4 a 11. A câmera, passo e demais campos de estado registrados coincidiram. O trio e 14 e 17 passaram na mesma cena. Não há causa demonstrada.

As [300 tomadas da rodada](resultados/r5-rtx-1-2-w1.jsonl) e [mais 300 até o quadro 11](resultados/controles/r5-rtx-1-2-w1-ciclo-1.jsonl) usam o mesmo caso, com grupos de três páginas no mesmo Chromium. Na segunda série, uma tomada inteira de ancoragem verificou o estado e a sequência original de imagens antes de executar os prefixos. A base deu o hash `0d29dc3f` no quadro 4 em 596 das 600 tomadas. Quatro outros hashes da base ocorreram uma vez cada. O da candidata, `978ebef5`, não apareceu. Os dois RGBA originais foram preservados antes dos retestes, assim como as variantes posteriores. A [lista de quadros](resultados/verificacao.txt) dá os hashes completos.

O código 1 em [etapas](resultados/etapas.tsv) marca o bloqueio inicial. A retomada completou as cenas que faltavam, sem substituir a amostra original. O código 0 da retomada indica conclusão dessas cenas. O verificador final continua reprovando os hashes ausentes. Para reproduzir os controles adicionais, use a etapa `controle` após a R5 correspondente. A partir da retomada, as séries RTX do ciclo de reentrada acrescentam a concorrência das candidatas ao A/A inicial.

### RTX em DPR 1

Em quatro perfis, 41.536 comparações, zero divergência de estado e oito hashes exclusivos no caso da Maratona acima. Nas fitas de 9 ms, o 14 teve variantes reproduzidas pela base na Tudo Caro. O quadro 1 com queda em 320×239 coincidiu em 37 de 300 tomadas sem Worker e 8 de 300 com Worker, cada qual no seu perfil. Em 911×697, sem queda e com Worker, os quadros 1 a 3 coincidiram uma vez cada em 300 tomadas. Os controles da Tudo Caro em 9 ms na RTX a partir de DPR 2 incluem páginas concorrentes antes das candidatas.
