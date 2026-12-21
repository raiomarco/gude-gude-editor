source a/perfil.sh
p=sw
rodar a/ciclo.mjs antes sw tudo-caro 1 1 |tee -a /dev/stderr|tail -1 >dados/ciclo.json
