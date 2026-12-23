# W150: rodar

**Nada foi rodado.** Só `node --check`. Não precisa de npm nem de navegador nos passos 1 a 3.

Na raiz da `aud/w150`, depois de `git fetch origin`. Saída 0 passa, 1 reprova, 2 é o roteiro que quebrou (não conta como prova). Duração: chuto menos de 3 s por comando, sem medida; são 13 casos sem espera longa. Até 4 em paralelo.

## 1. O código atual tem de falhar

```bash
node bancada/w150/largada.mjs origin/pr/worker-testar
```

Esperado: saída 1, `"casos":13,"falhas":4,"quebrou":0`. Falham os 4 casos «corrida»; os 9 «controle» passam. **Decisão:** se um caso «corrida» passar aqui, aquela corrida não está provada; não leve o conserto dela.

## 2. O conserto tem de passar

```bash
node bancada/w150/largada.mjs origin/v297/worker-largada
```

Esperado: saída 0, `"falhas":0,"quebrou":0`.

## 3. Erros plantados (cada um tem de sair 1)

```bash
node bancada/w150/largada.mjs origin/v297/worker-largada --mutante sem-catch        # caem os 2 casos de largar
node bancada/w150/largada.mjs origin/v297/worker-largada --mutante sem-esperar      # cai «largar no meio de um quadro que dá certo», entre outros
node bancada/w150/largada.mjs origin/v297/worker-largada --mutante espaco-volta     # cai o Espaço durante o Recomeçar
node bancada/w150/largada.mjs origin/v297/worker-largada --mutante espaco-demais    # cai «sem o Worker»
node bancada/w150/largada.mjs origin/v297/worker-largada --mutante bandeira-volta   # cai a bandeira durante a troca
node bancada/w150/largada.mjs origin/v297/worker-largada --mutante bandeira-demais  # cai «sem o Worker»
```

Saída 0 em qualquer um é defeito da prova.

## 4. Depois, com vaga

- `node bancada/conferir.mjs` da `aud/f148`, sobre a árvore do conserto: 57/57. O conserto não toca na física; é só a regra da casa.
- Navegador, com `?worker=1`, nas duas versões (atual e conserto):
  1. **Largada.** Abra uma pista sem checkpoint. Atrase em 300 ms a mensagem `passo` que chega à página. Durante a espera, clique em Largar e faça `document.getElementById("teste-tela").getContext("2d").isContextLost = () => true`. Quando o aviso aparecer, apague essa propriedade com `delete` e dispare `contextrestored` no canvas. Atual: não larga, botão desligado. Conserto: larga.
  2. **Quanto dura a janela.** Na Tudo Caro e na Cima4, meça do clique em Recomeçar até `testeDoEditor.sim` existir. É o tempo em que o Espaço e a bandeira falham. Abaixo de uns 50 ms ninguém percebe, e os dois últimos commits podem ficar de fora.
  3. **Aba congelada (HIPÓTESE).** No Chrome, `chrome://discards` → Freeze durante «Carregando a física…», espere 90 s e volte. Se cair no modo normal com o Worker vivo, está confirmada.
