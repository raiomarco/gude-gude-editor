// Sai quando a CPU alheia fica ≤ 25% em duas leituras seguidas (código 5 = jogo ou tela cheia).
import {alheiaAgora,jogo,telaCheia} from './maquina.mjs';
for(let ok=0;ok<2;){if(jogo()||telaCheia())process.exit(5);ok=await alheiaAgora(700)<=25?ok+1:0;if(!ok)await new Promise(r=>setTimeout(r,2000))}
