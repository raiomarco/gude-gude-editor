// Rastro do Chrome inteiro (todas as threads), gravado comprimido.
import {writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
const CATEGORIAS=['blink.user_timing','toplevel','cc','gpu','viz','blink','benchmark','devtools.timeline','disabled-by-default-devtools.timeline','v8','__metadata'];
export async function rastrear(b){
  const c=await b.newBrowserCDPSession(), eventos=[];
  c.on('Tracing.dataCollected',({value})=>{for(const e of value) eventos.push(e)});
  await c.send('Tracing.start',{transferMode:'ReportEvents',traceConfig:{recordMode:'recordAsMuchAsPossible',includedCategories:CATEGORIAS}});
  return async arquivo=>{
    const fim=new Promise(ok=>c.once('Tracing.tracingComplete',ok));
    await c.send('Tracing.end'); await fim;
    writeFileSync(arquivo,gzipSync(JSON.stringify(eventos)));
  };
}
