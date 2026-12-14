# Capturas da F98b

Cada pasta tem o prefixo do **alvo procurado**, mesmo quando não foi encontrado. O arquivo [indice.jsonl](indice.jsonl) traz os hashes completos das imagens realmente salvas, calculados sobre o RGBA de 8 bits em ordem de linhas. A primeira coluna de cada nome de captura no índice identifica a revisão, v27 para 5299be8 e candidata para 39f4f3b.

- Em `reteste`, base.png e comparada.png são capturas novas da base e da candidata com o mesmo hash. O mapa diferenca.png preto confirma zero pixel alterado nesse par. Nunca atribuir esse zero ao desvio da F98.
- Um diretório começado por `alvo-` só existe quando o PNG comparado tem o SHA-256 exato do alvo. Se capturado na base, ele recupera a imagem RGBA por coincidência do hash, sem atribuir a captura à candidata.
- `outra-` identifica uma variante observada nas novas tomadas. Não substitui um alvo.
- O mapa de diferença tem o tamanho nativo, branco quando qualquer canal difere e preto no restante. A caixa [x mínimo, y mínimo, x máximo, y máximo] inclui os dois extremos, com origem no canto superior esquerdo. `maximo` é a maior diferença absoluta em um canal.

Em `cruzado`, o quadro 2 de Tudo Caro **normal** é comparado com dois controles diferentes, pela frequência modal e pela primeira referência da queda. Os três hashes desse diretório foram capturados no modo normal. Esses PNGs identificam os bytes pela igualdade do SHA-256. A frequência oficial para aprovação de 64c88674 considera exclusivamente o modo queda.
