# F147: aproveitar a montagem ao desfazer, trocar de tema e testar pista nova

**Nada foi testado nem medido ainda (23/12/2026, fase de escrita).** O que rodar está em [RODAR.md](RODAR.md).

Base: `v297/reuso-editor` (c74bdf8b). Branch: `v297/montagem-guardada`, dois commits independentes na revisão:

1. `45f331a9` guarda a penúltima montagem completa (+9/−2, `editor.js`). Inclui a linha de 389067ee, que solta a montagem ao voltar para a lista: sem ela, seriam duas presas.
2. `746fbffd` tira o nome e o tema da chave (+13/−8, `blocos.js`, `editor.js`, `externo.js`). Se só eles mudam, a pista vira uma cópia rasa com os atuais.

## O que a leitura do código mostrou

- **Quem lê `pista.tema` depois da montagem:** o Testar 2D e 3D (`externo.js`, `desenharSimples` e `criarDesenho`) e a miniatura (`desenharPistaPequena`). O quadro do editor usa `rascunho.tema`; a lista de temas passa o tema de cada botão. `pista.nome`: ninguém; o título do Testar usa `def.nome`. A física e o Worker (`pr/worker-testar`) não leem nenhum dos dois.
- **Quem escreve na montagem depois de guardada:** ninguém, por busca. `reanalisar` copia a análise e a lista de avisos; `conferirCampo` troca `erros` por uma lista nova. A prova congela tudo para confirmar.
- **Caches por objeto:** os `WeakMap` com a pista como chave (caminhos, caixa do chão) refazem quando o tema muda, como hoje, porque a cópia é outro objeto; ao desfazer, passam a acertar. A imagem pronta do editor usa a `analise`, que é nova a cada `reanalisar`: a espera de 150 ms é a mesma.
- **Quando a segunda é solta:** abrir pista (por código ou não), pista nova, voltar à lista e fechar o editor. Nunca há mais de duas; durante uma montagem nova, a antiga só sai no fim, então o pico é de três.
- **Encontros:** `msDosEncontros` passa a ser o tempo medido quando aquela montagem foi feita. Hoje, desfazer mede de novo. Uma medida ruim (acima de 8 ms por acaso) volta junto com a montagem ao desfazer e ao trocar de tema.
- **Memória:** a F144 mediu 10,7 MB por montagem na Tudo Caro, 6,5 na Cima4 e 3,3 nos 198 canhões. Por essa conta a segunda fica abaixo do corte de 30 MB; falta medir aqui, e o navegador ainda soma os `Path2D`.

## Junção com `v297/lados-perto` (F144)

Um conflito, na linha de `reanalisar` que monta. Fica a desta branch com o `anterior` da F144 (`arvores.mjs` faz essa junção na árvore J):

```js
montagemCompleta = chave !== null && outra?.chave === chave ? outra : { chave, analise: montarPista(rascunho, { quantas: 1000, campo: TAMANHO_DO_CAMPO, anterior: ultima?.analise }) };
```

Depois de um desfazer, a base é `ultima`: **a montagem que voltou para a tela**, e não a da edição desfeita. A próxima edição parte dela e muda só uma coisa; a outra teria duas diferenças. As duas dariam o mesmo resultado, porque a F144 compara valores.

`v297/lados-adiados`, `v297/lados-adiados-faixas` e `v297/lados-ociosos` também passam a ter conflito nessa linha. `v297/codigo-guardado` (arquivada) **não dá conflito, mas quebraria**: usa a mesma chave para guardar o código gerado, e o código leva nome e tema.
