# Textos para fechar PRs (05/12/2026, depois da auditoria de imagem na GPU)

Substitui o `CORRECOES-janela.md` para os PRs 3, 12 e 17. Esse arquivo continua valendo para o PR 13.

Contexto (não postar): as provas de pixel antigas rodavam em headless, com o Canvas 2D em software. Com o canvas acelerado (RTX), os PRs 3, 12 e 15 mudam pixels da v2.7. Corrigidos, os PRs 3 e 12 não ganham mais nada acima do ruído. O PR 17 também mudava quadros em software; a correção dele está pronta (`fix/pr-worker-testar-identico`), mas ainda falta a prova na RTX (F47).

## PR 3 · queda-sombra (fechar)

```markdown
Vou fechar este. Refiz a prova de pixels com o canvas acelerado pela placa de vídeo e ele muda a sombra durante a queda: o recorte acontece antes do borrado, e uns quadros saem diferentes da v2.7. Corrigindo isso, o ganho some (ficou dentro da variação da medição). Então não vale a pena pra você.
```

## PR 12 · queda-rampa (fechar)

```markdown
Vou fechar este também. Com o canvas acelerado pela placa de vídeo, o recorte das pontas da rampa muda alguns quadros em relação à v2.7. Com a correção, o ganho ficou dentro da variação da medição. Prefiro não te mandar algo que mexe na imagem sem ganho de verdade.
```

## PR 15 · queda-ladrilhos (fechar)

```markdown
Fechando: esse ficou velho depois da v2.7, e com o canvas acelerado ele também mudava alguns quadros da rampa.
```

## PR 6 · pas-rapidas (fechar)

```markdown
Fechando: esse ficou velho depois da v2.7 e conflita com o PR 7.
```

## PR 17 · worker-testar (segurar)

Não postar ainda. Quando a F47 passar na RTX, a liderança manda o texto de atualização junto com o SHA exato para o «push aprovado».
