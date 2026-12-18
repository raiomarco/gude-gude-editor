# F115 · Tudo Caro, RTX, 911×697, custo de 2 ms
**Encerrada em 18/12.** A base repetiu os três alvos na sonda de desenho inteiro. Leia [o resultado](README.md) e a última seção. As instruções de monitoramento abaixo são o histórico da execução.

Investigação da publicada cea94e1. Sem publicação. Auditoria sobre origin/bancada 919bee57. Referências da F113 86ca243 e da F114 687614e. Alvos de DPR 1 nos índices 69 e 72 (4cff04e3 e 0af777b5) e de DPR 2 no 72 (6544104c). No DPR 1 ambos vieram da mesma tomada na F114. Uma ausência em 600 tomadas, por si só, não prova causalidade.

## Coleta sem Worker

17/12/2026 22h04min24, horário de Brasília. Unidade gude-f115-sem iniciada, load1 17,00, média 2.494 MHz nas CPUs 8–15. Lote sem, 600 tomadas por DPR, uma fita de 76 quadros por tomada, três páginas sincronizadas a cada quadro, intervalo zero. A captura verifica no Chromium quantos Workers foram abertos. O ensaio usa as referências w0 da F113 e registra load1 e MHz a cada tomada. Verificar também as câmeras e o estado contra w1.

```bash
t=/tmp/gude-f115.j9pgjE7h
systemctl --user list-units 'gude-f115*' --no-pager --plain
grep '^gude' ~/liderancas/carga.tsv
tail -20 "$t/sem.log"
grep -c '"tipo":"controle"' "$t"/visual/e/sem/*.jsonl
```

Aguardar a conclusão antes de lançar outro lote. A árvore é a própria da sessão. A unidade prepara os roteiros em /tmp com base na F114 e usa o git da auditoria para servir cada commit. Para reproduzir do zero, em pasta nova, na raiz da auditoria:

```bash
t=$(mktemp -d /tmp/gude-f115.XXXXXXXX)
bash bancada/f115/lancar.sh "$t" sem 0 600 cea94e1
```

Próximo passo previsto: comparar um híbrido com desenho.js de d0b95ec e Worker ativo. raster.js não existe na base e continua necessário para os imports de externo.js. Examinar separadamente a limpeza no passo zero condicionada a teste.motor, introduzida antes da F113. Os quadros sob investigação vêm da fase de turbos com a simulação pausada. Sem conclusão sobre o mecanismo até agora.

### Diagnóstico inicial, 22h11

A tomada 53 sem Worker tem uma variante adicional 6cbe6a0f no índice 69 e a 54 tem bf34085a, já vista na base. O verificador parcial confirmou o estado e as câmeras dos primeiros 93 controles contra as duas séries da F113. Acompanhar a unidade acima. Só arquivar com os dois DPRs completos via `bash bancada/f115/arquivar.sh "$t" sem`.

A abertura conta como índice zero, fora do vetor de câmeras 3D. Nos índices 69 e 72 as câmeras são [2637,7955; −1611,0625; 0,13] e [2637,7955; 9988,9375; 0,04]. Projetar os centros dos pixels alterados para o mundo coloca os 298 + 1 + 119 dentro de x de −6 a 7670 e y de 188 a 7083, compatível com um ladrilho de 8192 com a margem de cópia. O 4cff04e3 contém 312 canais diferentes de 8ca30014, todos também em 3c037cf8, que tem mais 15. O único canal diferente de 0af777b5 aparece também em e49b61a2. Nos trios da F113 e da F114 cada ocorrência do par alvo em DPR 1 coincide com outra página produzindo o par 3c037cf8/e49b61a2. O 6544104c coincide com outra página produzindo 5a2f4de9 nas duas campanhas. Investigar composição concorrente. O roteiro desliga motor.adiantar() na prova e o tempo de avanço é zero na pausa.

Híbridos reproduzíveis com índice temporário, sem criar branches de produto. Desenho original com Worker em 21625f2f9b5aa6aafc0f1f5bcf71d60f37d5c7e6. Externo original sem Worker em f7048de3ff730578ed51ba2995c95ce909331218. A sonda anota nascimento e cópias no desenho, mas só lê o RGBA das fontes depois do último quadro da fita. Ainda sem execução no navegador.

```bash
h=$(bash bancada/f115/hibrido.sh "$t" desenho)
SONDA=1 bash bancada/f115/lancar.sh "$t" desenho 1 300 "$h"
```

### Primeiro resultado, 22h38

**O Worker não é necessário no DPR 1.** No lote sem, a tomada 470 de cea94e1 reproduziu 4cff04e3 e 0af777b5 byte a byte. As câmeras e o estado coincidem com w0 e w1. A 469 fez 3c037cf8 e e49b61a2 e a 471 voltou à moda nos dois índices. Load1 de 18,53 e média de 3.000 MHz na 470. A unidade continua até 600 em cada DPR. Por este resultado, usar Worker 0 no primeiro híbrido com desenho da base, mantendo o resto de cea94e1.

```bash
h=$(bash bancada/f115/hibrido.sh "$t" desenho)
SONDA=1 bash bancada/f115/lancar.sh "$t" desenho 0 300 "$h"
```

### Retomada, 23h11

A unidade sem continuou ativa durante a interrupção. DPR 1 fechado, 1/600 em cada índice, ambos na 470. **DPR 2 também reproduz 6544104c sem Worker**, na tomada 185 (load1 10,45 e 2.673 MHz). A 184 do mesmo trio produziu 5a2f4de9 e a 186, a moda. Validado byte a byte e contra as duas referências de estado e câmeras. Aguardando fechar as 600 de DPR 2. O ensaio seguinte será desenho com w0.

### Etapa sem Worker concluída e arquivada

Às 23h29min14 terminou sem, 600 tomadas de cada DPR. Ambos os índices de DPR 1 deram 1/600, juntos na tomada 470. DPR 2 deu 1/600 na 185. Estado e câmeras iguais à F113 nas duas séries. Os três RGBA são iguais aos arquivos da F114. O número 591 no log de cada DPR é a contagem do índice 72 da referência w0, que é a variante comum. Ver dados/frequencias.tsv para os alvos. Load1 durante a coleta de 10,25 a 25,08 em DPR 1 e 4,51 a 106,27 em DPR 2, CPUs 8–15 de 1.920 a 4.774 e 1.857 a 5.028 MHz. O pico ocorreu no meio do ensaio. Os dois casos começaram abaixo de 60.

Às 23h29min21 iniciou gude-f115-desenho, load1 44,73 e 2.144 MHz, comando w0 acima. Híbrido viável. A primeira fita do DPR 1 confirma que os índices 69 e 72 usam o mesmo ladrilho -4|0|0, nascido no 69, e simulação pausada no passo 71. Monitorar desenho.log e visual/e/desenho. Arquivar com o mesmo comando trocando sem por desenho.

### 18/12 00h10

Desenho da base, DPR 1, 0/300 em ambos e só a moda. O DPR 2 ainda está em curso. O ladrilho -4|0|0 é criado no 72 em DPR 2 e tem o mesmo SHA-256 modal do DPR 1, 650238db. Para o hash de tela 365fd5d0 o ladrilho muda para 12a9210c. A outra página do trio que produz 5a2f4de9 muda outro ladrilho, -4|-1|1.

Há uma espera leve (PID em "$t/fila-desenho/pid") que só lança externo após o fim normal de desenho. Verificar o PID, os arquivos de log, systemd e a carga antes de retomar. O segundo híbrido usa externo.js da base e desenho otimizado, com sonda, w0, 300 por DPR. Arquivar os completos. O teste piso de 0723b3ff troca apenas o uso de Path2D pelo caminho corrente no raster acelerado da publicada. Ainda não rodou. O roteiro repetir.py é uma sonda opcional de repintura depois da fita que não conta como tomada independente.

### Híbrido desenho concluído, 00h14min28

Arquivado em dados/desenho. Sem Worker, desenho de d0b95ec e resto de cea94e1. Zero em 300 por alvo. DPR 1 com 300 imagens comuns em cada índice. DPR 2 com 292 comuns e 8 outras, incluindo fbadc2d8 e 8dfeba9f, também vistas na F114 na otimizada. A sonda está em dados/fontes.tsv e os RGBA dos ladrilhos de coordenadas 0,0 estão em dados/desenho/rgba. Não atribuir o resultado de um evento raro só à ausência em 300.

A espera leve encerrou e externo iniciou às 00h14min31 com load1 21,76 e 2.525 MHz. Viável com w0. A próxima sonda é uma repetição diagnóstica na base, fora da contagem das provas. Confere o quadro com o ladrilho antigo, depois repinta apenas -4|0|0. Lote repbase. Verificar a fila em "$t/fila-externo/pid".

### Híbrido externo em curso, 00h35

A tomada 56 em DPR 1 reproduziu 0af777b5. Nas duas imagens em estudo as sete fontes mantêm o hash modal, exceto o ladrilho -4|0|0, que passa de 650238db a a7b3db1a. No 69 saiu becebeb7. Os 305 canais que diferem da moda são subconjunto dos 312 de 4cff04e3. O teste com o desenho otimizado e externo da base confirma que o controlador otimizado não é necessário para 0af777b5. A sonda informa rasterDeCobertura falso, sem atlas parcial, lotes de pontas ou recorte do ladrilho da otimização para software.

Fila leve para repbase, 3 tomadas por DPR com 300 repinturas por página, após o término de externo. A opção BARREIRA=1, se usada em lote separado com SONDA=1 e REPETIR positivo, faz uma leitura de 1×1 em pontos sucessivos de uma repintura do ladrilho. Tudo depois da fita. Isso é uma sonda de mecanismo, não uma prova de liberação.

### Híbrido externo concluído, 01h02

Arquivado em dados/externo. Com 300 tomadas por DPR, deu 0/300 em 4cff04e3 e 1/300 em cada 0af777b5 e 6544104c. O último veio na tomada 39, com 17 das 18 fontes iguais à moda e só -4|0|0 diferente (f27314c2 em vez de 650238db). A 37 do mesmo trio fez 5a2f4de9, mudando a fonte -4|-1|1. Em ambos os DPRs o híbrido conservou as matrizes de cópia.

A fila encerrou e repbase iniciou às 01h02min52, load1 15,35 e 2.447 MHz nas CPUs 8–15. Ver repbase.log.

### Isolamento por troca de uma única fonte, 01h15

O lote troca executou uma fita de cada página de um trio da base d0b95ec por DPR. Depois da fita, com a câmera e o passo 71 preservados, refez a cena. Com as fontes originais, deu o mesmo quadro nas seis páginas. A sonda transferiu separadamente sete conteúdos RGBA de -4|0|0, conferindo o hash ao reler o canvas. A troca apenas por bb364a91 reproduziu exatamente 4cff04e3 e 0af777b5, e por f27314c2 reproduziu 6544104c, em 3/3 por DPR. Os bytes conferem com a F114. bb364a91 saiu inclusive no próprio pintor da base, em repbase no DPR 2. Isso isola a fonte. Não é uma tomada da base para efeito de liberação. Nos lotes repbase e repopt houve 900 repinturas por DPR após a fita, em três páginas. A primeira série de leituras depois de cada operação encontrou pelo menos uma fonte comum em todos os 600 pontos (300 por DPR). O restante está em barbase2 e baropt2.

Aguardar baropt2. A fila leve com PID em "$t/fila-baropt2/pid" inicia sensibilidade e depois vizinho, com 600 repinturas por página do par de ladrilhos da base, na mesma ordem da fita. Usar arquivar-sondas.sh com os lotes repbase repopt troca barbase baropt barbase2 baropt2 vizinho após o fechamento. Em sensibilidade a tabela sai na raiz de /tmp do ensaio. O script comparar.py recebe a pasta dos lotes e os sufixos vazio e 2.

### Ladrilho nativo da base, 01h22

Na varredura completa, base e publicada tiveram a mesma sequência de operações de pintura registrada (método, canvas e composição, sem contar alterações de caminho). Há 917 operações no DPR 1 e 918 no DPR 2. Nos 1.835 pontos há pelo menos um hash da fonte em comum e em 1.833 as frequências coincidem. As duas exceções são um stroke com darken na camada da rampa, onde 1/3 da base variou. Nenhum corte reproduziu os três alvos. A tabela de sensibilidade compara os canais alterados de cada leitura aos da fonte habitual.

No lote vizinho, após o fim da fita, a própria base d0b95ec gerou bb364a91 **três vezes em 1.800 repinturas de DPR 1** e f27314c2 uma vez no mesmo DPR, pintando o vizinho antes do central. Recompôs 4cff04e3 e 0af777b5 byte a byte na primeira ocorrência de bb364a91 em cada uma das duas páginas que o produziram. No DPR 2 houve 0/1.800 para f27314c2. O lote só atualiza o quadro completo ao ver uma fonte inédita por página. Os números na tabela são frequências da fonte. O controle de cada página coincide com a fita. As repinturas não são tomadas desde a navegação.

A sonda inteiro vai além. Chama desenharQuadro da v2.97 inteira, inclusive seleção e construção dos ladrilhos, sem importar nem injetar nenhuma fonte, restaurando os dados de desenho antes de 69 no DPR 1 e 72 no DPR 2. O relógio é o da fita, o passo está pausado. Na divergência em 69 segue também por 70, 71 e 72. Piloto inicial passou o controle em seis páginas inclusive em 5191e012. Unidade gude-f115-inteiro lançada às 01h21min57 (load1 23,04 e 2.514 MHz), INTEIRO=600 SONDA=1, 3 tomadas por DPR, script lancar.sh com ref d0b95ec. Arquivar com arquivar-sondas.sh "$t" inteiro. Sem fila pendente.

### Repintura inteira, 01h27

O lote inteiro passou a conferência de estado e câmera das fitas e de controle pós-fita, com 600 repetições por página de cada trio. Em 1.800 repinturas por DPR, o par no índice 69 seguido de 72 e o alvo de DPR 2 não saíram. No DPR 2 a base gerou bb364a91 na repetição 409, novamente com eeaf556e em outra página. Não se somam essas repinturas a uma estatística de navegações completas.

A unidade gude-f115-busca iniciou às 01h27min00, load1 11,55, 2.458 MHz. Mantém a sonda inteiro e para por DPR quando uma das páginas acertar o par ou o alvo, até 2.400 repetições por página. Para reconstituir: PARAR=1 INTEIRO=2400 SONDA=1 bash bancada/f115/lancar.sh "$t" busca 0 3 d0b95ec. O mecanismo de parada vale apenas após o término da fita original. Arquivar com arquivar-sondas.sh "$t" busca.

### Resultado final, 18/12

Busca terminou às 01h35min06. A v2.97 d0b95ec, desenho inteiro em estado pausado sem Worker, reproduziu os três RGBA exatos, sem troca de fontes. O par de DPR 1 saiu na página 2 da repetição 676 com o ladrilho bb364a91. Houve 2.028 repinturas de 69 e 28 continuações até 72. O de DPR 2 saiu na página 2 da repetição 1.614 com f27314c2, em 4.842 repinturas. Parada no primeiro acerto de cada DPR. O verificador de arquivos passou às 01h38min58, unidade de conferência iniciada com load1 4,84 e 1.797 MHz. As contagens não são de novas navegações da F73.

Sem alteração no produto ou no Pages. Manter a publicada. A -c fica dispensada. A liderança decide a aceitação da repintura pós-fita na prova da -b. A hipótese de restringir o cache de caminhos foi descartada, pois a base usa o caminho corrente e reproduz os alvos.

Limpeza conferida em 18/12. O ensaio usou a worktree preexistente da sessão, sem criar worktrees extras. A pasta de ensaio foi removida. Zero unidades, escopos, filas ou linhas da F115 na carga. A segunda conferência passou às 01h40min14 com load1 inicial 6,99 e 2.389 MHz após explicitar as listas vazias de tomadas com traço no TSV.
