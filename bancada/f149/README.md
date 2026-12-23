# F149: tecla segurada no editor

**Estado: escrito, nada provado nem medido.** Só `node --check`, a extração das árvores, o carregamento dos módulos no DOM de mentira e as mesclas. A fila de eventos continua hipótese: a medida do `RODAR.md`, passo 2, decide se isto é arquivado.

- Base: v2.97 (`d0b95eca`). Candidata: `v297/tecla-segurada` (`eadb04c5`), `editor.js`, +11/−1.

## O que cada repetição faz na v2.97 (lido no código; linhas de `editor.js`)

| Etapa | Seta segurada (2973-2979) | Q/E segurado (2972 → `girarSelecao`, 1302) |
|---|---|---|
| Montagem | `reanalisar()` na hora (638-649): **completa**, com os lados das paredes e os encontros | igual, **completa** |
| Freio por quadro | nenhum; `e.repeat` não é olhado. O arrasto e as barras têm (`montagemPendente`, 2341, 2425, 1396, 3190) | nenhum |
| Desfazer | **um passo por repetição** (`anotarMudanca`, 593-605): `emGesto` só liga com o ponteiro. A 30 por segundo, os 150 passos enchem em 5 s e os mais antigos somem | igual |
| Choques no ar | conta **inteira**, sem a espera de 120 ms do arrasto (`avisarChoquesNoAr`, 874) | igual |
| Setas do sentido | `prepararSetas()` (3020), só se a opção estiver ligada | igual |
| Situação em cima | `mostrarSituacao()` (908-922): refaz o texto e serializa a pista (`mudou`) | igual |
| Painel da peça | **não** é refeito (os avisos dele ficam velhos até a próxima ação) | `mostrarPainel()` (2652): refeito inteiro |
| Lê a análise anterior? | não: soma 10 ou 50 px em `x` e `y` | **sim**: o centro (`centroDe`, 1317) e os encaixes (`mapaDeEncaixes`, 930) |

- Q/E gira 45° por repetição. Como cada giro parte da análise do anterior, juntar repetições muda o resultado. **A candidata não mexe em Q/E.**
- Outros atalhos com a tecla presa (Ctrl+Z, Ctrl+V, Ctrl+D) também fazem uma ação completa por repetição. Fora do escopo.

## A candidata

Na repetição (`e.repeat`), a peça anda e o passo do desfazer é gravado na hora, como hoje. A montagem fica pendente e sai uma vez, **completa**, no começo do quadro seguinte. O primeiro toque continua montando na hora.

- **Não usa a montagem rápida nem o `keyup`.** A rápida pode pular os encontros (regra dos 8 ms) e atrasa os choques em até 120 ms, ou seja, muda a imagem. A completa não muda. E, sem depender do `keyup`, não há o que se perder com a janela sem foco.
- **Qualquer outra ação conclui a pendente antes** (ouvinte de captura na janela: ponteiro, clique, barra, campo e outra tecla). Por isso trocar de peça, Ctrl+Z, Q/E, mouse e Testar leem a análise em dia.

### O que muda, para a liderança decidir

- **Estado final, desfazer (conteúdo e número de passos) e imagem parada:** iguais à v2.97, pela leitura.
- **Quadros intermediários: mudam quando há mais de uma repetição entre dois quadros.** Cada quadro mostra a posição mais nova, e somem posições que a v2.97 pintaria com atraso. A peça anda em saltos maiores (20, 30 px) em vez de seguir de 10 em 10 depois da hora. Sem fila, cada quadro mostra o mesmo que hoje.
- **Entre a tecla e o quadro seguinte**, a situação em cima e `window.editorDeCima.analise` (console) ficam com o valor anterior. Na tela não aparece.
- **O que ela não resolve:** a montagem continua custando o mesmo. O ritmo de quadros com a tecla presa não melhora; só some a fila.

## Mescla

56 referências (`origin/pr/*` e cinco `v297/*` em voo, 23/12 16h16): 37 limpas, 19 que já conflitam com a própria v2.97, **0 conflitos nossos**. `node bancada/f149/mesclas.mjs` repete. Mescla de texto limpa não prova que o conjunto funciona: a soma com `pr/reuso-editor`, `pr/montagem-editor` e `pr/arrasto-reuso` não foi provada.

## Os três pontos mais frágeis

1. **A lista de eventos que concluem a montagem.** Quem ler `analise` por um caminho fora dela, entre a tecla e o quadro, lê a anterior. Achei um só: no programa da live (não no editor público), `estadoDoPrograma` pode chamar `mostrarPainel` por conta própria. Os avisos do painel sairiam com um quadro de atraso e ficariam assim até a próxima ação.
2. **O ganho pode não aparecer onde importa.** Se o pesado for a pintura do quadro, e não a montagem, a fila some mas a tela continua travada. O `medir.mjs` separa montagem, quadro e intervalo entre quadros.
3. **A prova em Node é com DOM e relógio de mentira.** `msDosEncontros` é sempre 0, então a regra dos 8 ms no arrasto não é exercitada, e os comandos do canvas são comparados, não os pixels. A ordem entre tecla e quadro é sorteada por nós; a do Chrome só aparece no `medir.mjs` e no `imagem.mjs`.
