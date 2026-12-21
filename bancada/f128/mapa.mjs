import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
const dir='a/dados/rgba/'
function ler(h){let f=fs.readdirSync(dir).find(f=>f.startsWith(h)),b=gunzipSync(fs.readFileSync(dir+f));if(!f.startsWith(createHash('sha256').update(b).digest('hex')))throw Error(f);return b}
for(const [ha,hb] of [['e1706','a9888'],['d0b0','20e05'],['b4f72','a6b9c'],['e1706','8c833'],['8c833','a9888']]){
let a=ler(ha),b=ler(hb),m={},n=0,delta=Buffer.alloc(a.length*2),pos=[],s=[0,0,0],p=0,q=0
for(let i=0;i<a.length;i+=4){
if(a.readUInt32LE(i)===b.readUInt32LE(i))continue
let x=i/4%1280,y=Math.floor(i/5120),k=[Math.floor((x+.5-694.1635613266848)/1626.1586042687557),Math.floor((y+.5-83.45384137377772)/1626.1586042687557)]
m[k]=(m[k]||0)+1;n++;pos.push(i);let t=0
for(let j=0;j<3;j++){let d=b[i+j]-a[i+j];delta.writeInt16LE(d,(i+j)*2);s[j]+=d;t+=d}
p+=t>0;q+=t<0
}
let sha=x=>createHash('sha256').update(x).digest('hex')
console.log(JSON.stringify({ha,hb,n,m,s,p,q,mask:sha(JSON.stringify(pos)),delta:sha(delta)}))
}
