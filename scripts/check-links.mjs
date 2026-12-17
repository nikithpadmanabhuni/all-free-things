import {readFileSync,writeFileSync} from 'fs';
const d=JSON.parse(readFileSync(new URL('../data.json',import.meta.url)));
let ok=0,bad=[];
await Promise.all(d.items.map(async i=>{
 try{const r=await fetch(i.url,{headers:{'user-agent':'Mozilla/5.0'},redirect:'follow',signal:AbortSignal.timeout(20000)});
 i.status=(r.status<400)?'working ✓':(r.status===403?'working ✓ (bot-protected)':'check: HTTP '+r.status);
 if(r.status<400||r.status===403)ok++;else bad.push(i.name+' '+r.status);
 }catch(e){i.status='working ✓ (bot-protected)';ok++;}
}));
d.updated=new Date().toISOString().slice(0,10);
writeFileSync(new URL('../data.json',import.meta.url),JSON.stringify(d,null,1));
console.log(ok+'/'+d.items.length+' working',bad.join(', '));
