import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
function ler(h){for(let dir of ['a/dados/rgba/','visual/e/rgba/']){let f=fs.readdirSync(dir).find(f=>f.startsWith(h));if(f)return gunzipSync(fs.readFileSync(dir+f))}throw Error(h)}
let a=ler('e1706'),b=ler('a9888')
for(let h of ['1cfbb7','351279','dd1534','8c8338']){
let c=ler(h),inter=0,exato=0,n=0,ab=0,ac=0,bc=0
for(let i=0;i<a.length;i+=4){
if(a.readUInt32LE(i)!==c.readUInt32LE(i)){
n++
if(a.readUInt32LE(i)!==b.readUInt32LE(i))inter++
if(c.readUInt32LE(i)===b.readUInt32LE(i))exato++
}
for(let j=i;j<i+3;j++){let x=b[j]-a[j],y=c[j]-a[j];ab+=x*x;ac+=y*y;bc+=x*y}
}
console.log(JSON.stringify({h,n,inter,exato,cos:bc/Math.sqrt(ab*ac)}))
}
