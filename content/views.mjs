import fs from 'node:fs';import {getJson,run} from './client.mjs';
const {info}=JSON.parse(fs.readFileSync('content/probe.json'));const S=JSON.parse(fs.readFileSync('content/subjects.json'));
const out={};await run(async()=>{for(const t of [...S.celebs]){const a=info[t].article;if(!a||out[t])continue;
 const j=await getJson(`https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user/${encodeURIComponent(a.replace(/ /g,'_'))}/monthly/2025120100/2026113000`,700);
 out[t]=j?.items.length===12?j.items.reduce((s,x)=>s+x.views,0):null}});
fs.writeFileSync('content/views.json',JSON.stringify(out,null,1));console.log('views',Object.keys(out).length);
