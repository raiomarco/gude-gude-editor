# F114 · 17/12/2026, 12h04 de Brasília

A unidade gude-f114-base iniciou às 12h04min06 com load1 18,02. A pasta é /tmp/gude-f114.CgQyeZh6. A worktree é a da própria sessão. Não criei outras. Verifique antes de retomar.

```bash
t=/tmp/gude-f114.CgQyeZh6
systemctl --user list-units 'gude-f114*' --no-pager --plain | cut -c1-78
grep '^gude' ~/liderancas/carga.tsv
tail "$t/base.log"
grep -c '"tipo":"controle"' "$t"/visual/e/base/*
```

A F113 em 86ca243 já inclui 300 controles com barreira para DPR 1. Aqui são três lotes novos de 300, sequenciais, em trios com barreira em cada quadro. A referência é d0b95ec com o motor original. O parâmetro w1 identifica a série onde a candidata usou Worker. A versão otimizada em opt.worker é cea94e1 e só será usada na etapa seguinte se ainda faltar hash. Consulte o quadro de exclusivas no README da F113.

Se o serviço acabar, confira a contagem e o estado de cada controle. Não sobrescreva os JSONL. O script da R8c abre a saída em modo exclusivo. Para continuar depois de uma falha prepare outro diretório de ensaio e limite o laço aos casos e quantidades restantes. Não duplique a unidade. O lançador da R8c adaptado na preparação e o script da carga fazem a reserva. Aguarde load1 até 60, sem medir tempo.

```bash
# Só se a etapa base não cobrir os cinco índices.
bash "$t/r/lancar.sh" "$t" opt bash "$PWD/bancada/f114/trios.sh" "$t" opt
```

Se restar variante só da F113, testar repetibilidade em 96a7ae8, fazer bisseção sobre cea94e1 e provar eventual correção -c na RTX Worker e na física. Só a reprodução pela base libera cada hash. Nenhuma publicação autorizada. Push pelo helper HTTPS somente de aud/f114 em bancada/f114. Solicitar à liderança autorização por SHA exato para qualquer branch de produto nova. Limpar a pasta de ensaio após arquivamento e verificação.
