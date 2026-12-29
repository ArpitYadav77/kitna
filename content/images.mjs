import fs from 'node:fs';
const {info,files}=JSON.parse(fs.readFileSync('content/probe.json'));const S=JSON.parse(fs.readFileSync('content/subjects.json'));
fs.mkdirSync('content/raw',{recursive:true});const T0=Date.now();let n=0,left=0,bad=[];
const slug=t=>t.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const jobs=[];for(const g of ['creators','celebs'])for(const t of S[g]){const f=info[t].lead||info[t].image;if(f)jobs.push([slug(t),f])}
for(const g of ['brands','franchises'])for(const t of S[g])(info[t].logos||[]).slice(0,2).forEach((f,i)=>jobs.push([slug(t)+(i?'-b':''),f]));
for(const [s,f] of new Map(jobs)){const d=files[f];if(!d?.thumb)continue;const p=`content/raw/${s}`;if(fs.existsSync(p))continue;
 if(Date.now()-T0>Number(process.env.LIMIT_MS??50000)){left++;continue}
 const r=await fetch(d.thumb,{headers:{'User-Agent':'quiz-content-fetcher/1.0 (local script)'},signal:AbortSignal.timeout(15000)}).catch(()=>null);
 if(r?.ok){fs.writeFileSync(p,Buffer.from(await r.arrayBuffer()));n++}else{bad.push(s+':'+r?.status);const w=Number(r?.headers.get('retry-after'))||2;await new Promise(z=>setTimeout(z,Math.min(w,65)*1000))}
 await new Promise(z=>setTimeout(z,900))}
console.log('images new',n,'left',left,'bad',bad.join(' '));
