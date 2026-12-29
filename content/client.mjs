// One request at a time, honours Retry-After, caches every reply, stops itself after ~55s (rerun to continue).
import fs from 'node:fs';import crypto from 'node:crypto';
const DIR='content/.cache';fs.mkdirSync(DIR,{recursive:true});
const T0=Date.now(),LIMIT=Number(process.env.LIMIT_MS??55000);const sleep=ms=>new Promise(r=>setTimeout(r,ms));
export class Later extends Error{}
export async function getJson(u,gap=700){
 const f=`${DIR}/${crypto.createHash('sha1').update(u).digest('hex')}.json`;
 if(fs.existsSync(f))return JSON.parse(fs.readFileSync(f,'utf8'));
 for(;;){if(Date.now()-T0>LIMIT)throw new Later('time');
  const r=await fetch(u,{headers:{'User-Agent':'quiz-content-fetcher/1.0 (local script)'},signal:AbortSignal.timeout(15000)}).catch(()=>null);
  if(r?.ok){const j=await r.json();fs.writeFileSync(f,JSON.stringify(j));await sleep(gap);return j}
  if(r&&r.status===404){fs.writeFileSync(f,'null');return null}
  if(r&&r.status!==429&&r.status<500)throw new Error(r.status+' '+u);
  const w=(Number(r?.headers.get('retry-after'))||5)*1000+500;
  if(Date.now()-T0+w>LIMIT){throw new Later(`server asks to wait ${w/1000}s`)}await sleep(w)}}
export const api=(host,p)=>getJson(`https://${host}/w/api.php?format=json&formatversion=2&${new URLSearchParams(p)}`);
export const run=async fn=>{try{await fn();console.log('DONE')}catch(e){if(e instanceof Later)console.log('PARTIAL:',e.message,'- rerun');else throw e}};
