# I160: a junção de todos os PRs no navegador, em imagem e funcionamento

**Passou: 451 de 451 cenas iguais à base em imagem e estado.** Base `d0b95eca` (v2.97), candidata `36c9993c`. Medido em 24/12/2026, no macOS, com headless shell e canvas por software.

| Prova | Pistas | Cenas iguais |
|---|---|---|
| Abertura e editor, DPR 1 | cima1, cima4, Tudo Caro, 198 canhões | 36, 33, 36, 36 |
| Abertura e editor, DPR 2 | cima1, Tudo Caro | 36, 36 |
| Testar, DPR 1 | cima1, começo da cima4, Tudo Caro, 198 canhões | 40, 41, 41, 35 |
| Testar, DPR 2 | cima1, Tudo Caro | 40, 41 |

- **Controles:** base contra base igual e 1 pixel plantado acusado nas 451. A seta segurada que não monta a pista foi acusada em 2 cenas do editor (cima1 e Tudo Caro). O turbo 1% mais forte foi acusado em 29 imagens na cima1 e 10 na Tudo Caro.
- **Salvar e reabrir:** o código gerado é o mesmo nos dois lados, e a pista reaberta tem as mesmas peças. O formato troca a ordem das peças e arredonda, também na base.
- **Console e rede:** nenhuma mensagem, nenhum erro e nenhum 404 nos dois lados.
- **Subpasta `/gude-gude-editor/`:** sem sonda e com o relógio normal, abre um código e roda a cima1 em 2D e 3D, com e sem `?worker=1`, sem 404 e sem pedido fora da pasta.

## O que saber antes de ler os números

- **cima4 no Testar:** a cima4 inteira não cabe no campo e os dois lados recusam, com o mesmo aviso. O Testar usa `cima4-corte.json`: o maior começo dela que o editor aceita, 146 de 276 peças, com o Final no fim (`corte.mjs`).
- **Perto do fim:** a cima1 corre até 100 bolinhas chegarem. Na cima4 e na Tudo Caro, 30 bolinhas saem de uma bandeira posta perto do Final; na Tudo Caro nenhuma chegou em 2.400 passos. Nos 198 canhões não há peça que aceite bandeira, e as bolinhas caem todas: o «fim» é o passo 843, com 35 caídas.
- **Montagem dividida (`pr/reuso-editor`):** o Testar usa a mesma montagem do editor. Ao desenhar em 3D, ele guarda no canhão uma medida (`ateAsParedes2`), que na base ficava só na cópia do Testar. É a única lista que muda (`mutacao.mjs`). Ela fica fora do estado comparado, e cinco cenas conferem que ela não fica velha: canhão em 3D, vizinha movida, ele movido, ele desfeito, tudo desfeito.
- **Ruído do Chrome:** a barra do Testar e a do editor às vezes saem com umas dezenas de pixels a até 2 níveis de 255, na base também: na barra do Testar, 1 de 24 vezes na base e 3 de 24 na candidata; redesenhada, 24 de 24 iguais nos dois lados (`barra.mjs`). Por isso barras, botões ao lado da peça e tela inicial são escondidos e redesenhados antes da foto. A tela inicial crua está em `bancada/i156`.
- **Relógio:** `performance.now`, o quadro, as esperas de 1 s ou mais e o sorteio são do roteiro. Os lados correm ao mesmo tempo, em páginas separadas do mesmo Chrome.

```bash
export PLAYWRIGHT_CORE=<.../playwright-core/index.mjs> CHROMIUM=<.../chrome-headless-shell>
node bancada/i160/roteiro.mjs editor saida.jsonl --pista cima1 --dpr 1 --mutante --png /tmp/png   # cima1, cima4, tudo-caro, canhoes-198
node bancada/i160/roteiro.mjs testar saida.jsonl --pista cima4-corte --dpr 1                        # cima1, cima4-corte, tudo-caro, canhoes-198
node bancada/i160/roteiro.mjs salvar saida.jsonl --pista cima1
node bancada/i160/subpasta.mjs saida.jsonl <código da pista>
node bancada/i160/barra.mjs saida.jsonl 24
CANDIDATA=<commit> node bancada/i160/mutacao.mjs saida.jsonl tudo-caro C                            # CANDIDATA também vale no roteiro
```
