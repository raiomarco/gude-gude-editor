from pathlib import Path
import sys
v=Path(sys.argv[1])
def trocar(nome,a,b):
    p=v/nome
    s=p.read_text()
    assert s.count(a)==1, a
    p.write_text(s.replace(a,b))
trocar('r/perfil.sh','export F73_CHROMIUM="$R5_CHROMIUM" F73_CPUS=8-15', '''if [[ $perfil = software ]]; then export F73_CPUS=16-23 F121_NODE=23; else export F73_CPUS=8-15 F121_NODE=15; fi
export F73_CHROMIUM="$R5_CHROMIUM"''')
trocar('r/perfil.sh','taskset -c 15','taskset -c "$F121_NODE"')
trocar('r5/navegador.sh','taskset -c 8-15','taskset -c "$F73_CPUS"')
trocar('r5/provar.mjs',r'/^Cpus_allowed_list:\s+8-15$/m',r'rtx ? /^Cpus_allowed_list:\s+8-15$/m : /^Cpus_allowed_list:\s+16-23$/m')
trocar('r5/provar.mjs','cpus: "8-15"', 'cpus: process.env.F73_CPUS')
trocar('f/provar.mjs','cpuNode: 15', 'cpuNode: +process.env.F121_NODE')
trocar("r/perfil.sh","exec xvfb-run -a -s",'''tela=$((1195+F121_NODE))
while [[ -e /tmp/.X$tela-lock ]]; do sleep 1; done
exec xvfb-run -n "$tela" -s''')
