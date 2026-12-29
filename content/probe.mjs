// Looks each subject up on Wikipedia/Wikidata/Commons: image, licence, credit, subscribers.
import fs from 'node:fs';import {api,run} from './client.mjs';
const chunk=(a,n)=>Array.from({length:Math.ceil(a.length/n)},(_,i)=>a.slice(i*n,i*n+n));
const S=JSON.parse(fs.readFileSync('content/subjects.json','utf8'));
await run(async()=>{
const titles=[...new Set(Object.values(S).flat())];const info={};
for(const c of chunk(titles,40)){
 const j=await api('en.wikipedia.org',{action:'query',titles:c.join('|'),redirects:1,prop:'pageprops|pageimages|revisions',ppprop:'wikibase_item',piprop:'name',pilicense:'free',pilimit:50,rvprop:'content',rvslots:'main'});
 const map={};for(const x of [...(j.query.normalized||[]),...(j.query.redirects||[])])map[x.from]=x.to;
 for(const t of c){let k=t;for(let i=0;i<4&&map[k];i++)k=map[k];const p=j.query.pages.find(p=>p.title===k);
  if(!p||p.missing){info[t]={missing:true};continue}
  const w=p.revisions?.[0]?.slots.main.content||'';
  const f=n=>(w.match(new RegExp(`\\|\\s*${n}\\s*=\\s*([^\\n]*)`))||[])[1]?.slice(0,160);
  info[t]={article:k,q:p.pageprops?.wikibase_item,lead:p.pageimage?.replace(/_/g,' '),subs:f('subscribers'),subsDate:f('stats_update')}}
}
const byQ={};for(const [t,i] of Object.entries(info))if(i.q)(byQ[i.q]??=[]).push(t);
for(const c of chunk(Object.keys(byQ),45)){const j=await api('www.wikidata.org',{action:'wbgetentities',ids:c.join('|'),props:'claims'});
 for(const q of c){const cl=j.entities[q].claims;const pick=p=>{const a=(cl[p]||[]).filter(x=>x.rank!=='deprecated'&&x.mainsnak.datavalue);const pr=a.filter(x=>x.rank==='preferred');return (pr.length?pr:a).map(x=>x.mainsnak.datavalue.value)};
  for(const t of byQ[q])Object.assign(info[t],{logos:pick('P154'),image:pick('P18')[0],inception:pick('P571').map(v=>v.time?.slice(1,5))})}}
const files=new Set();for(const i of Object.values(info)){for(const f of [i.lead,i.image,...(i.logos||[])])if(f)files.add(f)}
const F={};for(const c of chunk([...files],40)){const j=await api('commons.wikimedia.org',{action:'query',titles:c.map(f=>'File:'+f).join('|'),prop:'imageinfo',iiprop:'url|extmetadata|size|mime',iiurlwidth:640,iiextmetadatafilter:'LicenseShortName|LicenseUrl|Artist|Copyrighted|Restrictions'});
 const n={};for(const x of j.query.normalized||[])n[x.to]=x.from;
 for(const p of j.query.pages){const ii=p.imageinfo?.[0];if(!ii)continue;const m=ii.extmetadata||{};F[p.title.slice(5)]={thumb:ii.thumburl,page:ii.descriptionurl,w:ii.width,h:ii.height,licence:m.LicenseShortName?.value,licenceUrl:m.LicenseUrl?.value,artist:(m.Artist?.value||'').replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim().slice(0,80)}}}
fs.writeFileSync('content/probe.json',JSON.stringify({info,files:F},null,1));
const L=f=>f?`${f} [${F[f]?.licence??'NOT ON COMMONS'}]`:'-';
for(const [g,a] of Object.entries(S)){console.log('## '+g);for(const t of a){const i=info[t];if(i.missing){console.log(t,'MISSING');continue}
 console.log([t,g==='creators'||g==='celebs'?L(i.lead||i.image):(i.logos||[]).map(L).join(' ; ')||'nologo lead='+L(i.lead),g==='creators'?`${i.subs} @${i.subsDate}`:''].join(' | '))}}

});
