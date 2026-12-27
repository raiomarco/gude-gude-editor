# Limite de peças

Na v2.97 e na v3.0 pura, abra uma pista com 197 Bumpers. Arraste Botão e Porta da biblioteca, selecione os dois por retângulo e aperte Ctrl+D. O contador chega a **201/200** apesar do aviso de limite. A colagem para antes da Porta. Ao reanalisar, o editor cria a Porta que ficou faltando.

- Com as 197 avulsas, Testar acusa falta do Começo. Gerar código aponta dois problemas, a falta de Começo e Final.
- Com 195 Bumpers, Começo e Final conectados, o mesmo gesto dá 201. Testar abre nas duas versões. Na v3.0 a corrida com 300 bolinhas termina a 8× e anuncia que já dá para gerar o código. Ao confirmar os nomes, aparece «No máximo 200 blocos.» nas duas versões. Nenhum código de 201 para reabrir.
- Delete com a cópia selecionada remove o par. Ctrl+Z também desfaz a duplicação. Com 199, o código foi gerado e abriu novamente nas duas versões.
- Com `3f847b97`, a cópia fica de fora quando só sobra uma vaga. Com duas entra inteira. Os códigos de 199 e 200 reabriram. A mesma reserva vale para Azul e Rosa. Cada canal só reserva uma saída.

[Gestos no Chromium](dados/limite.jsonl) com abertura da pista inicial pela função do editor, arrasto real da biblioteca, seleção e teclas pelo Playwright. [Colagens](dados/pares.jsonl) por Ctrl+C/V com seleção preparada, de uma a quatro vagas. A = Azul, R = Rosa, B = Botão, P = Porta, X = Bumper. Em 13 de 68 a v3.0 passou do limite, chegando a 202 ao intercalar dois pares. A correção preservou as outras 55, inclusive posições e canais. [Quatro erros plantados](dados/erros.jsonl) mudaram o resultado como esperado.
