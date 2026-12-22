# AGENTS.md — fork de trabalho do GUDE GUDE (raiomarco)

Vale para a Liderança do GUDE GUDE e para toda executora que trabalhar neste fork.
O editor é do Felps (upstream FelpsFelpsFelps/gude-gude-editor, só leitura); aqui é a bancada do Marco.

## Cultura (regra do Marco, 04/12/2026, 18h31)

«Programação é criatividade… tudo é possível, sempre… então não existe um *não dá pra fazer*, só um *não achamos um caminho ainda*.»

1. **Nunca responder «não dá».** Responder «ainda não achamos o caminho», com 2 ou 3 ideias, mesmo malucas, e qual testar primeiro.
2. **Protótipo rápido antes do desenho final.** Spike, gambiarra ou hack em branch descartável (`spike/<ideia>`), sem o rito completo, só para validar a ideia e medir. O rigor (física e imagem idênticas, provas, medição oficial) entra quando a ideia vira entrega: `otimizado-*`, `pr/*` ou qualquer coisa que vá ao Felps.
3. **Inventar e propor.** Trazer experimentos e ideias de otimização sem esperar pedido. Toda semana, ao menos 1 experimento registrado em `bancada/experimentos.md`, com o resultado (mesmo que tenha dado errado).
4. **Ninguém fica ocioso** (ordem permanente do Marco, 04/12/2026, 23h10). Sem trabalho em voo, puxar o próximo item da fila (`bancada/experimentos.md`, seção «Fila») ou um experimento novo e lançar. Esperar decisão do Marco só segura a ENTREGA a terceiros, nunca a bancada. O check-in de hora em hora (vigia agendado) avisa a liderança quando não há frente em voo.
5. **Roteiro sistemático nunca depende de gesto humano do Marco** (vigia, sincronização com o upstream, rebase, medições: tudo automático).

**Critério para propor ao Felps (decisão do Marco, 04/12/2026 ~23h55):** só sai proposta que NÃO muda o visual — imagem idêntica à versão do Felps o tempo todo, inclusive DURANTE gestos de câmera. «Imagem mais leve durante o gesto» não serve. Spike que muda pixel pode existir na bancada, mas não vira PR.

**Como medir desenho (achado do spike 6b, 05/12):** com janela X11 no Xvfb (`xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp'`, sem `--headless`, GPU confirmada); o headless compõe em software e lê a camada de volta, inflando o custo. Headless só para prova de pixel.

**Prova de imagem na GPU e com relógio (F44 e F50, 05/12):**
- A prova de pixel vale com o canvas acelerado (RTX) e em software, nos DPRs 1 e 2. Só headless em software não basta, porque deixou passar 4 PRs que mudavam a imagem.
- Critério: zero diferença RGBA no mesmo perfil, depois de um A/A estável da v2.7.
- A v2.7 decide caminhos pelo tempo medido. Por exemplo, os encontros pegam um atalho no arrasto quando passam de 8 ms. Com relógio real, ela diverge até dela mesma.
- Nesses pontos, a prova fixa o custo interno (2 ms e 9 ms, para cobrir os dois ramos) nas duas versões. A diferença sob relógio real não reprova sozinha.
- Quadro em que a própria v2.7 não repete a si mesma, mesmo com tudo fixo (F65: primeiro quadro de carregamento da Maratona na RTX), entra na prova assim (decisão da liderança, 06/12):
  - o quadro da candidata tem de ser igual a uma das variantes que a v2.7 produziu nas suas repetições, coletando pelo menos 5 repetições da v2.7;
  - todos os quadros seguintes têm de ser idênticos.
- **Bateria de seis cortes é obrigatória** (liderança, 09/12, depois da F84). Toda entrega na v2.9 passa também por ela: seis cortes por pista, três com a câmera seguindo uma bolinha perto do bloco e três com a câmera parada junto ao piso, cada um com o tremor inteiro e a queda, nos dois rasters, com e sem Worker, a 2 e 9 ms. Use o roteiro de `origin/aud/f85-seis-cortes` (`bancada/f85-seis-cortes/`).
- **Roteiro de imagem confere a câmera efetiva** (F85, 09/12). O hash de RGBA só vale se as duas versões receberam a mesma câmera: o roteiro precisa capturar o argumento passado a `desenharQuadro` e exigir as mesmas coordenadas e o mesmo zoom em todo quadro. Gancho de teste que escreve a câmera num lugar diferente em cada versão gera falso alarme: foi o caso dos «98 quadros» da F84.
- **Desvio que só a candidata produz não passa por precedente** (correção da liderança, 08/12, depois da F82). Se a candidata der um hash que a v2.9 não reproduz, isso é REPROVAÇÃO, mesmo que os retestes voltem ao hash de referência e mesmo que o quadro venha antes do código alterado. Para descartar, rode pelo menos 300 tomadas da v2.9 no mesmo caso: ela tem de produzir essa variante. Na F76 e na F80, uma abertura em Simples na RTX foi aceita «por precedente», e a F82 mostrou que a variante era só da otimizada (25 em 1.080 contra 0 em 600 na v2.9).
- **RTX com navegador novo: compare a taxa, não só o hash** (liderança, 22/12, depois da F131c, `aud/f131c` 1102e7f7). Com um navegador novo a cada tomada, a v2.97 sai com variantes inéditas em ~5% das páginas (30 dos 37 hashes raros só apareceram nela), então um hash inédito, sozinho, não acusa nem absolve. Se a regra acima barrar uma candidata por hash RARO (até ~1 em 50 tomadas) na RTX, a dúvida só cai com um controle nas MESMAS condições (navegador, ordem dos casos, posição da página), alternando trios com e sem a candidata, com ≥120 repetições de cada: (1) a taxa da candidata não pode ser maior que a da v2.97 (Fisher, uma cauda, p < 0,05 reprova); (2) a diferença em pixels tem de ficar na faixa da v2.97 (na F131c, 1 a 3 níveis, máximo de 19) e nos mesmos elementos; (3) estado e câmera iguais; (4) o relatório diz a menor taxa que a amostra enxerga. Desvio repetido, por software (SwiftShader) ou fora dessa faixa continua sendo REPROVAÇÃO. Guarde sempre o RGBA da variante.
- **Quando o A/A da base diverge, vale o conjunto de hashes da base** (liderança, 10/12, depois da F91c e da rodada RTX 3). Na RTX, a composição acelerada depende do histórico de comandos, e duas tomadas da própria base podem dar hashes diferentes no mesmo quadro (com a mesma câmera, as mesmas poses e a mesma física). Nesse caso, não pare: para cada quadro, a candidata passa se o hash dela estiver no conjunto que a base produziu (nas tomadas da rodada ou em ≥30 tomadas extras desse caso). Registre os quadros e a frequência de cada hash. Só é reprovação o hash que a base não produz; aí vale a regra acima, das ≥300 tomadas.

**Série longa roda como unidade systemd (05/12, depois do T3 5766):** medição que passa de alguns minutos vai em `systemd-run --user --slice=app-carga.slice --unit=gude-<frente>-<o-quê> --collect …`, gravando em disco a cada tomada, e não como processo solto do turno. Processo solto morre quando o turno ou o CLI sai, e foi isso que interrompeu a F36. Navegador continua com `systemd-run --user --slice=app-carga.slice --scope -p MemoryMax=4G`. O `app-carga.slice` (22/12, Busbar) cede CPU e disco ao que o Marco estiver usando no surge; sem ele a carga disputa de igual para igual. Se um tempo ficar instável por isso, avise a liderança em vez de tirar do grupo. Roteiro antigo copiado sem o `--slice`: acrescente; se a unidade falhar, `systemctl --user reset-failed`.

**Carga do surge (pedido da ClusterOps, 05/12, 22h05; padrões §4):**
- Uma unidade pesada por vez em todo o GUDE (no máximo duas, se cada uma usar menos da metade das CPUs).
- Toda unidade pesada registra a própria linha em `~/liderancas/carga.tsv` com `flock -x ~/liderancas/carga.tsv.lock`, no formato `gude<TAB>gude-<frente>-<o-quê>-<pid><TAB><ISO><TAB><descrição><TAB><pid>`, e a remove num `trap EXIT` dentro do script da unidade.
- Não começar unidade nova com load1 acima de 60.

**PR fechado sai da thread (regra do Marco, 05/12/2026 ~03h40; padrões §4f):** quando o vigia avisar que um PR nosso foi mergeado ou fechado, conferir no GitHub (readback) e desvincular da thread da liderança com `unlink_pull_requests` (`states: ["merged","closed"]`). Issue vinculada sai quando a frente fecha.

**O que NÃO afrouxa:** segredos; ações irreversíveis; e tudo o que é entregue ou publicado para terceiros (PRs e comentários no repo do Felps, página pública). Para isso continua valendo: física e imagem idênticas à versão do Felps, provas, nada de contato com o Felps sem o Marco, e nunca escrever `#número` em commit ou texto que vá ao GitHub (vira referência visível no repo dele).
