# F115 · Tudo Caro, RTX, 911×697, custo de 2 ms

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
