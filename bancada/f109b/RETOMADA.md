# F109b · v2.97

Em 18/12, quatro portes sobre d0b95eca2013a2d4d6f1e82e060cbc415dc1d96b. Cada patch da F109 se aplica à função correspondente da v2.97. Os filtros ainda não têm leitores, os seis raios continuam varrendo as paredes, o pouso filtra pisos a cada quadro e a física acrescenta quedas em ordem de passo. O cursor volta se a fração recuar. O preparo renova o cache dos pousos. As caixas dos obstáculos usadas em outro ponto continuam presentes.

- v297/recorte-morto 5dabbe34e76b4209da6e2595feb714dd144e13fb
- v297/canhao-indice 81c7bb75f5107d00d41456fb4e560e4b4d7564c4
- v297/pouso-cache 6292bc28495c3f432b9f95b02d336b2b0704c3f6
- v297/quedas-cursor 9537084687d1cbaf6da57044036ba000f89a85c3

A liderança autorizou esses quatro SHAs. As 36 mesclas individuais passaram em git merge-tree. O arquivo dados/mesclas.tsv fixa os nove heads e as árvores resultantes.

Física iniciada em /tmp/gude-f109b com bash bancada/f109b/unidade.sh fisica. A unidade grava em fisica.log e fisica/ nessa pasta. Referências de 39535c1, quatro worktrees em recorte, canhao, pouso e quedas. Próximas etapas são a matriz visual com os roteiros R8c, o ganho somente com load1 abaixo de 10 e a limpeza.

Às 02h35, pushes confirmados no fork. Física aprovada em cada uma das quatro árvores. As oito referências somam 57 casos e 6.705 resumos. Os dois diagnósticos deram 120 resumos iguais e as duas diferenças do controle negativo coincidiram com a base. A paridade da F109 em 13 pistas confirmou 1.512 raios reais, 28.800 sintéticos, os pisos do pouso, os recortes e 12 mil quadros de queda, inclusive recuo.

A unidade gude-f109b-imagem começou pela arena. Usa as árvores da coluna 2 de dados/mesclas.tsv sem Worker e da coluna 5 na linha worker-testar com Worker. A base é sempre d0b95ec. Cada caso abre duas páginas da base e quatro candidatas, sincronizadas pelo hash de cada quadro. Se A/A variar, acrescenta um trio da base. Qualquer ausência depois dessa etapa exige outros 100 trios da base. As tomadas ficam em visual/e e cada série concluída é compactada em dados/imagem. Conferência parcial com node bancada/f109b/conferir.mjs --parcial. Para retomar a matriz já preparada, bash bancada/f109b/unidade.sh imagem. O preparo inicial usa bash bancada/f109b/preparar.sh em /tmp/gude-f109b novo e os objetos Git da bancada. Ganho pendente.

Às 02h40, primeira arena passou. Em cortes-rtx-1-2-w0, Tudo Caro, a candidata quedas deu 7b95a9eb, 4d21b747 e c9f644d7 nos índices 1 a 3, ainda na porteira. A unidade iniciou 100 trios completos de controles. A primeira arena e esse primeiro perfil de cortes usam seis páginas sincronizadas no lote inicial, com o comparador de fa80c03f. Para as demais séries dividimos o lote inicial em dois trios consecutivos, cada um com uma base e duas candidatas, para limitar a memória no DPR 2. Cada candidata continua sendo conferida contra os dois controles. Para variantes futuras restritas à abertura e à porteira, os controles adicionais vão até o terceiro quadro 3D e comparam o estado completo até ali. As seis tomadas iniciais continuam integrais. O ganho pode ocupar uma janela de carga baixa entre perfis dentro da própria unidade, sem navegador de imagem aberto.

Às 03h11, concluídos os 100 trios de Tudo Caro. A base reproduziu cada um dos três hashes em 4 das 300 tomadas extras, com a mesma câmera e o mesmo estado. A primeira série de cortes e as duas primeiras arenas passaram. A unidade continua com Worker.

Às 04h11, 20 séries conferidas. Passaram a arena e os cortes em todos os perfis DPR 1 e na RTX DPR 2 a 2 ms, com e sem Worker. Nos três lotes de 300 tomadas (100 trios por lote, 900 tomadas ao todo), nenhum hash exclusivo. Na RTX DPR 2 os controles reproduziram de71e468 em 6/300, 56685148 em 1/300 e 58569efd em 1/300 sem Worker. Com Worker, 56685148 deu 4/300 na base. A janela de ganho ainda não rendeu trio válido.

Às 04h31, concluídas as 32 séries de arena e cortes. Por candidata, 912 + 4.512 comparações aprovadas nos 16 perfis, sem exclusivas. Conferidos 1.034 controles compartilhados, inclusive os 900 dos três lotes. A F73 iniciou na RTX DPR 1. Há 34 trios de ganho válidos na RTX.

Às 06h39, primeira série F73 concluída com quatro lotes adicionais de 300. Sem reprodução até aqui no recorte, 712d331e (Cima4 com queda, 911×697, 83), 3d35b8b1 e d8eb32dc (Tudo Caro normal, 1920×1080, 69 e 72), e no pouso, 37e7b21c (Cima4 com queda, 1920×1080, 84). São quadros de zoom com simulação pausada. O diagnóstico repintar.mjs repete o desenho inteiro da base em trios, confere a fita original e os argumentos da chamada e preserva o hash dos bytes finais. A unidade tenta os casos pendentes entre perfis. Ver repinturas.log e ganho.log na pasta temporária.

Às 07h11 a unidade original continuava ativa, com a mesma linha de carga. A repintura da v2.97 reproduziu 712d331e uma vez em 3.666 tentativas, após 305 controles de abertura. O conferidor valida o ambiente da série, a câmera, o passo, a fração e a hora de desenho. Restam três alvos da primeira série F73 em investigação. Medidos 72 trios válidos na RTX e 40 em software.

Às 07h59, a F73 com Worker segue no DPR 1 a 2 ms. Cada um dos três outros alvos do perfil anterior deu 0/8.550 nas repinturas da primeira rodada. Na Tudo Caro, a tomada 238 da base reproduziu o mesmo histórico do recorte nos índices 3, 64 e 68. O roteiro agora testa também a chamada 3 inteira antes da largada, continuando a fita com o desenho da própria base, e inicia o grupo de zoom de interesse no índice 69 para o alvo 72. No índice 84 da Cima4 a nova série começa em 83. Os arquivos de imagem originais e os comparadores da matriz permanecem inalterados.

Às 08h56 a unidade da madrugada continua. A F73 com Worker na RTX, DPR 1 a 2 ms, passou nas quatro versões após os controles de Cima4 em 585×464 e Tudo Caro em 911×697. O alvo 37e7b21c ainda está ausente em 10.950 repinturas. O script registrar.sh permite gravar o progresso entre perfis. A reprodução de terceiros não ativa os registros automáticos nem publica dados.

18/12 09h12 · 34/48 séries. Por candidata, 3340 comparações F73, 4.512 de cortes e 912 de arena. 9 lotes de 300 controles. 3 ocorrências ainda sem reprodução. 112 trios válidos de ganho.

Às 09h14, a base atingiu 1455144a na porteira nas iterações 144 e 404 de dois trios e, seguindo a fita normal com o próprio desenho, produziu os dois alvos 3d35b8b1 e d8eb32dc, um em cada trio. O verificador passou a contar explicitamente essas ocorrências no quadro original da fita adicional em colunas separadas. Ainda falta 37e7b21c. A próxima sonda o busca também no instante do quadro 84, antes de mover a câmera outra vez, repetindo a mesma chamada integral da base.

18/12 11h34 · 35/48 séries. Por candidata, 5010 comparações F73, 4.512 de cortes e 912 de arena. 12 lotes de 300 controles. 1 ocorrências ainda sem reprodução. 112 trios válidos de ganho.

Às 11h36, o caso do canhão d2c9c98a passou em 4.092 repinturas, o do pouso 96d8e82e em 936. Resta 37e7b21c no primeiro perfil, ausente em 18.150 repinturas. Comparado à variante mais frequente c7698df5, há 83 canais diferentes em [1447,1] até [1567,81], máximo de um nível de RGB e mesmo alfa. Para esse caso o roteiro tenta um último trio variando somente a espera externa após a barreira. A hora de desenho continua fixa.

Às 13h, as quatro séries RTX DPR 1 estão gravadas. No último perfil (9 ms, com Worker) ficaram nove ocorrências após os trios, seis delas nos índices 1 a 3 de Cima4 ainda antes da largada. A sonda adicional repete a chamada 1 completa, sempre com o passo e o relógio originais, e acompanha também 2 e 3 no restante da fita da base. Há um alvo anterior no pouso ainda sem reprodução.

Às 13h10 a coleta de ganho terminou, com 144 trios válidos e cinco interrompidos. A análise está em GANHO.md. A série anterior à F73 em software executa as repinturas da RTX. O ganho não precisa ser reiniciado.

18/12 13h55 · 36/48 séries. Por candidata, 6680 comparações F73, 4.512 de cortes e 912 de arena. 16 lotes de 300 controles. 9 ocorrências ainda sem reprodução. 144 trios válidos de ganho.

Às 13h58, 37e7b21c reproduzido em uma das 26.547 repinturas. Passou a série RTX DPR 1 sem Worker a 2 ms. Os nove alvos ainda sem reprodução são do perfil a 9 ms com Worker. Os 5.400 desenhos adicionais do índice 1 em Cima4 a 911×697 deram somente c1a3715b. A sonda seguinte inclui criarDesenho antes da repintura do primeiro quadro, para reconstruir também as sombras. A unidade já começou a matriz SwiftShader DPR 1. A verificação da carga se repete depois dos controles antes de abrir o próximo navegador.

18/12 15h24 · 37/48 séries. Por candidata, 8350 comparações F73, 4.512 de cortes e 912 de arena. 16 lotes de 300 controles. 7 ocorrências ainda sem reprodução. 144 trios válidos de ganho.

Às 15h32, a primeira unidade segue na segunda série F73 em SwiftShader. Os sete hashes ainda exclusivos são da RTX DPR 1 a 9 ms com Worker. Em Cima4 normal, são os índices 1 a 3 a 911×697 no recorte e a 1920×1080 no canhão, além do 68 a 1920×1080 no pouso. Os seis primeiros tiveram zero em 302 tomadas da base e os dois primeiros quadros tiveram zero também em 7.200 repinturas cada. O próximo intervalo entre perfis inclui um segundo lote de 100 trios em páginas novas para cada porteira, com uma espera externa variável antes da fita, e a tentativa de cadência variável no índice 68. A sonda original e os resultados negativos são preservados.

Às 15h34, preparado o fechamento pela unidade fechar depois das 48 séries. O arquivo de RGBA inclui todas as imagens coletadas, com diferenças de canais sem perda. O teste de reconstrução e SHA-256 passou em três imagens de Cima4. O procedimento está em REPRODUZIR.md.

Às 16h08, 38 séries concluídas. A base reproduziu simultaneamente os três quadros da porteira do recorte nos trios 26 e 41 e os três do canhão nos trios 10 e 58, contados a partir de zero. Cada um dos seis hashes deu 2/300 no segundo lote, 2/602 com os anteriores. A câmera e o estado do prefixo coincidiram em todas as tomadas. Resta o pouso no quadro 68. Há 5.804 tomadas de controle na matriz até aqui, incluindo 18 lotes extras de 300.

18/12 16h18 · 38/48 séries. Por candidata, 10020 comparações F73, 4.512 de cortes e 912 de arena. 18 lotes de 300 controles. 1 ocorrências ainda sem reprodução. 144 trios válidos de ganho.

18/12 16h25 · 39/48 séries. Por candidata, 11690 comparações F73, 4.512 de cortes e 912 de arena. 18 lotes de 300 controles. 1 ocorrências ainda sem reprodução. 144 trios válidos de ganho.

18/12 16h34 · 40/48 séries. Por candidata, 13360 comparações F73, 4.512 de cortes e 912 de arena. 18 lotes de 300 controles. 1 ocorrências ainda sem reprodução. 144 trios válidos de ganho.

18/12 19h39 · 41/48 séries. Por candidata, 15030 comparações F73, 4.512 de cortes e 912 de arena. 24 lotes de 300 controles. 2 ocorrências ainda sem reprodução. 144 trios válidos de ganho.

Às 19h42, na RTX DPR 2 a 2 ms sem Worker, a base reproduziu 47c7d506 em 1/1.944 repinturas. No quadro 87 de Tudo Caro com queda a 1280×720, 776791fe do recorte deu 0/302 nas tomadas, 0/15.750 nas repinturas e 0/12 nas fitas da sonda. Difere da imagem mais frequente em três canais do pixel (1419,239). A primeira repintura isolada deu um terceiro hash, fa40f7f3. O diagnóstico seguinte usa mais 100 trios completos de páginas novas nos dois casos pendentes, com todos os cortes e todas as câmeras da fita original. A fila está no segundo perfil F73 em DPR 2.

18/12 21h34 · 42/48 séries. Por candidata, 16700 comparações F73, 4.512 de cortes e 912 de arena. 27 lotes de 300 controles. 4 ocorrências ainda sem reprodução. 144 trios válidos de ganho.

Às 21h34 a primeira unidade terminou depois da série 42. A abertura do Chromium para os novos controles e para a série 43 falhou com saída 127 porque o binário saiu do cache do Playwright. O JSONL da série 43 tinha zero bytes. Conferidos o fim dos processos, a saída da linha de carga e os 42 arquivos íntegros. A unidade navegador baixou a mesma versão oficial 159.0.8154.6 para a pasta privada e conferiu o pacote. Às 21h35 voltou a unidade imagem, PID 1044544, partindo dos controles pendentes antes da série 43. Os dois novos alvos são e354cc60 e 3772cb5d, índices 1 e 2 do canhão na Tudo Caro com queda a 585×464 na RTX DPR 2, 2 ms com Worker.

18/12 23h58 · 42/48 séries. Por candidata, 16700 comparações F73, 4.512 de cortes e 912 de arena. 30 lotes de 300 controles. 2 ocorrências ainda sem reprodução. 144 trios válidos de ganho.

Às 23h59, passadas as duas entradas da Tudo Caro do canhão em três das 300 páginas novas por quadro. O lote adicional completo da Cima4 reproduziu também os três hashes do canhão a 1920×1080 em mais uma tomada. Os alvos 79594145 e 776791fe permaneceram exclusivos após 602 tomadas cada. O último diagnóstico adicional dessas duas variantes repete o par de chamadas inteiras da troca de zoom, com leitura de RGBA e barreira no quadro anterior, durante a pausa da própria fita. A série 43 está em execução.

19/12 01h35 · 43/48 séries. Por candidata, 18370 comparações F73, 4.512 de cortes e 912 de arena. 34 lotes de 300 controles. 2 ocorrências ainda sem reprodução. 144 trios válidos de ganho.

19/12 07h35 · 44/48 séries. Por candidata, 20040 comparações F73, 4.512 de cortes e 912 de arena. 45 lotes de 300 controles. 4 ocorrências ainda sem reprodução. 144 trios válidos de ganho.

19/12 07h53 · 45/48 séries. Por candidata, 21710 comparações F73, 4.512 de cortes e 912 de arena. 45 lotes de 300 controles. 4 ocorrências ainda sem reprodução. 144 trios válidos de ganho.

19/12 08h10 · 46/48 séries. Por candidata, 23380 comparações F73, 4.512 de cortes e 912 de arena. 45 lotes de 300 controles. 4 ocorrências ainda sem reprodução. 144 trios válidos de ganho.

19/12 08h26 · 47/48 séries. Por candidata, 25050 comparações F73, 4.512 de cortes e 912 de arena. 45 lotes de 300 controles. 4 ocorrências ainda sem reprodução. 144 trios válidos de ganho.

19/12 08h48 · 48/48 séries. Por candidata, 26720 comparações F73, 4.512 de cortes e 912 de arena. 45 lotes de 300 controles. 4 ocorrências ainda sem reprodução. 144 trios válidos de ganho.

19/12 08h51 · Fechamento da imagem, 48/48 séries (conferência final em final.json, 516 imagens RGBA reconstruídas, 14.325 tomadas de controle da base). Por candidata, 912 comparações de arena, 4.512 de cortes e 26.720 da F73. Quatro hashes ficaram exclusivos da candidata depois dos controles e das repinturas integrais da própria v2.97, todos na F73 em RTX DPR 1 e 2 e todos em perfis com 2 ou 9 ms: nenhuma tomada nem repintura da base os reproduziu. Veredito por ideia, sem tocar no critério. canhao-indice (81c7bb7): aprovada, zero hash exclusivo. quedas-cursor (9537084): aprovada, zero hash exclusivo. recorte-morto (5dabbe3): reprovada por 776791fe, caso tudo-caro-queda-2-1280x720, índice 87, perfil RTX DPR 2 a 2 ms sem Worker (f73-rtx-2-2-w0), com 0/300 tomadas extras, 0/17.550 repinturas e 0/15 fitas da sonda na base. pouso-cache (6292bc2): reprovada por três hashes, todos no perfil RTX a 9 ms com Worker: 79594145 em cima4-normal-1-1920x1080, índice 68 (RTX DPR 1, 0/300 tomadas, 0/28.350 repinturas, 0/18 fitas); cf1e1c66 em tudo-caro-normal-2-320x239, índice 1 (RTX DPR 2, 0/300, 0/7.200, 0/6); f67d19fa em cima4-queda-2-585x464, índice 79 (RTX DPR 2, sem lote extra de tomadas, 0/15.750 repinturas, 0/12 fitas). Os demais ausentes das primeiras tomadas foram reproduzidos pela base e não reprovam. O fechamento passou nas asserções de 48 séries, totais, ganho.tsv, faixas.txt e mesclas.tsv.

Ganho, só o que passou do ruído pelo critério pareado de GANHO.md (mediana dos controles → candidata, em ms). Canhão-índice reduz o primeiro quadro: RTX 198 canhões 646,55 → 212,40 e Tudo Caro 192,00 → 72,60; SwiftShader 198 canhões 947,30 → 494,50 e Tudo Caro 281,55 → 195,60. Recorte-morto reduz o zoom com quedas: RTX 198 canhões 130,60 → 122,50 e Tudo Caro 28,43 → 25,55; SwiftShader Tudo Caro 57,53 → 54,20. Pouso-cache reduz o zoom só na RTX com 198 canhões (123,23 → 116,60) e encarece o primeiro quadro nesse cenário (mediana pareada +41,05 ms contra 38,30 de ruído). Quedas-cursor ficou dentro do ruído em tempo e memória. Memória: o índice custa de 188 a 360 KiB de heap quente e o cache de pouso 25 a 27 KiB em 198 canhões.
