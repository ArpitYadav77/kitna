// Brand and franchise page views for the last 60 days, 50 articles per request.
import fs from 'node:fs';import {api,run} from './client.mjs';
const {info}=JSON.parse(fs.readFileSync('content/probe.json'));const S=JSON.parse(fs.readFileSync('content/subjects.json'));
const want=[...S.brands,...S.franchises].filter(t=>info[t].article);const by={},days=new Set();
await run(async()=>{const arts=[...new Set(want.map(t=>info[t].article))];
 for(let i=0;i<arts.length;i+=50){let cont={};for(let n=0;n<8;n++){const j=await api('en.wikipedia.org',{action:'query',prop:'pageviews',pvipdays:60,titles:arts.slice(i,i+50).join('|'),...cont});
  for(const p of j.query.pages)if(p.pageviews){by[p.title]=Object.values(p.pageviews).reduce((a,b)=>a+(b||0),0);Object.keys(p.pageviews).forEach(d=>days.add(d))}
  if(!j.continue)break;cont=j.continue}}
 const d=[...days].sort();const out=Object.fromEntries(want.map(t=>[t,by[info[t].article]??null]));
 fs.writeFileSync('content/recent.json',JSON.stringify({from:d[0],to:d.at(-1),views:out},null,1));
 console.log(d[0],d.at(-1),'got',Object.values(out).filter(Boolean).length,'of',want.length,JSON.stringify(Object.entries(out).slice(0,6)))});
