// Turns the fetched files into public/quiz/*.webp, src/content.json and src/credits.json.
import fs from 'node:fs';import sharp from 'sharp';
const {info,files}=JSON.parse(fs.readFileSync('content/probe.json'));const views=JSON.parse(fs.readFileSync('content/views.json'));
const recent=JSON.parse(fs.readFileSync('content/recent.json'));
const S=JSON.parse(fs.readFileSync('content/subjects.json'));
const slug=t=>t.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const title=Object.fromEntries(Object.values(S).flat().map(t=>[slug(t),t]));
const B='below'; // the logo has no name in it: a blank taped strip goes underneath
// slug: name, level, group, tape [x,y,w,h,tilt] in % of the trimmed logo, year founded, began in India?
const BRANDS={
'mcdonald-s':["McDonald's",1,'food',[[-4,78,108,26,-1]],1940,false],kfc:['KFC',1,'food',[[27,-4,46,108,2]],null,false],
'domino-s':["Domino's",1,'food',[[22,18,83,100,-1]],1960,false],'pizza-hut':['Pizza Hut',1,'food',[[2,29,96,76,-1]],1958,false],
'burger-king':['Burger King',1,'food',[[0,29,100,48,-2]],null,false],starbucks:['Starbucks',2,'food',[[24,-15,52,130,1]],1971,false],
'subway-restaurant':['Subway',1,'food',[[22,10,56,80,-2]],1965,false],'coca-cola':['Coca-Cola',1,'food',[[22,24,56,46,-2]],1886,false],
pepsi:['Pepsi',1,'food',[[2,35,96,30,-1]],1893,false],'red-bull':['Red Bull',2,'food',[[28,-8,44,116,2]],1987,false],
'lay-s':["Lay's",1,'food',[[8,28,84,46,-9]],null,false],'kit-kat':['KitKat',1,'food',[[14,28,74,46,-9]],1935,false],
nestle:['Nestlé',2,'food',[[22,-8,56,116,1]],1866,false],pringles:['Pringles',2,'food',[[2,24,96,46,-13]],1968,false],
'dunkin-donuts':["Dunkin'",2,'food',[[26,-10,50,120,-2]],1950,false],amul:['Amul',1,'food',[[14,30,72,34,-1],[-2,68,104,24,1]],1946,true],
swiggy:['Swiggy',1,'food',[[35,14,68,78,1]],2014,true],zomato:['Zomato',1,'food',[[4,38,92,24,-2]],2008,true],
'nike-inc':['Nike',1,'fashion',B,1964,false],adidas:['Adidas',1,'fashion',B,1949,false],'puma-brand':['Puma',2,'fashion',[[24,-6,52,112,2]],1948,false],
reebok:['Reebok',2,'fashion',B,1958,false],lacoste:['Lacoste',2,'fashion',[[-2,-4,70,108,-1]],1933,false],'bata-corporation':['Bata',2,'fashion',[[30,8,44,90,2]],1894,false],
nykaa:['Nykaa',3,'fashion',[[18,-2,66,66,-3]],2012,true],'titan-company':['Titan',3,'fashion',[[-3,70,106,32,1]],1984,true],
'apple-inc':['Apple',1,'tech',B,1976,false],google:['Google',1,'tech',[[21,-4,56,108,-2]],1998,false],youtube:['YouTube',1,'tech',[[33,0,70,100,1]],2005,false],
instagram:['Instagram',1,'tech',B,2010,false],whatsapp:['WhatsApp',1,'tech',B,2009,false],facebook:['Facebook',1,'tech',B,2004,false],
netflix:['Netflix',1,'tech',[[17,-6,64,112,2]],1997,false],'amazon-company':['Amazon',1,'tech',[[-2,-4,104,62,-1]],1994,false],
flipkart:['Flipkart',1,'tech',[[-3,18,68,70,-1]],2007,true],uber:['Uber',2,'tech',[[29,-4,45,108,1]],2009,false],
'ola-cabs':['Ola',2,'tech',[[42,-6,26,112,3]],2010,true],phonepe:['PhonePe',1,'tech',[[32,8,71,92,-1]],2015,true],jio:['Jio',1,'tech',[[10,28,80,46,-2]],null,true],
'bharti-airtel':['Airtel',1,'tech',[[-3,64,106,40,1]],1995,true],microsoft:['Microsoft',1,'tech',[[25,2,78,96,1]],1975,false],spotify:['Spotify',1,'tech',[[27,8,74,88,-1]],2006,false],
samsung:['Samsung',2,'tech',[[17,-14,64,128,1]],1938,false],'lg-corporation':['LG',1,'tech',[[51,6,52,90,2]],1947,false],xiaomi:['Xiaomi',1,'tech',B,2010,false],
oneplus:['OnePlus',2,'tech',[[24,18,79,84,-1]],2013,false],infosys:['Infosys',3,'tech',[[26,-2,50,96,-1]],1981,true],wipro:['Wipro',3,'tech',[[-3,4,86,100,1]],1945,true],
'mercedes-benz':['Mercedes-Benz',1,'auto',[[29,16,74,68,1]],null,false],audi:['Audi',1,'auto',B,1909,false],toyota:['Toyota',1,'auto',[[27,-4,76,108,-1]],1937,false],
honda:['Honda',3,'auto',[[21,-10,58,120,1]],1948,false],'hyundai-motor-company':['Hyundai',1,'auto',[[28,-2,75,104,1]],1967,false],'tata-motors':['Tata Motors',3,'auto',[[-2,-10,43,120,1]],1945,true],
'tata-group':['Tata',2,'auto',[[-4,58,108,46,-1]],1868,true],'maruti-suzuki':['Maruti Suzuki',3,'auto',[[14,-20,28,140,1],[48,-20,55,140,-1]],1981,null],
'hero-motocorp':['Hero',2,'auto',[[-3,70,106,33,1]],null,true],'royal-enfield':['Royal Enfield',3,'auto',[[9,-6,40,112,1],[56,-6,34,112,-1]],1901,null],'bajaj-auto':['Bajaj',2,'auto',[[-4,80,108,24,-1]],1945,true],
ferrari:['Ferrari',2,'auto',[[27,14,46,92,1]],null,false],lamborghini:['Lamborghini',3,'auto',[[15,36,70,66,-2]],1963,false],volkswagen:['Volkswagen',1,'auto',B,1937,false],'ford-motor-company':['Ford',2,'auto',[[24,16,54,66,-3]],1903,false],
'state-bank-of-india':['SBI',2,'money',[[39,0,64,100,1]],1955,true],'hdfc-bank':['HDFC Bank',2,'money',[[19,8,82,84,-1]],1994,true],'icici-bank':['ICICI Bank',2,'money',[[19,34,84,78,0]],1994,true],
mastercard:['Mastercard',1,'money',B,1966,false],'visa-inc':['Visa',1,'money',[[30,-4,42,108,2]],1958,false],
'air-india':['Air India',3,'travel',[[14,36,62,62,1]],1932,true],indigo:['IndiGo',2,'travel',[[20,-4,46,108,1]],2006,true]};
const FR={
'marvel-studios':['Marvel',1,'screen',[[10,-4,30,108,2],[52,0,50,100,-1]],'Marvel Cinematic Universe'],'dc-comics':['DC',1,'screen',[[24,32,52,36,-6]]],
'harry-potter':['Harry Potter',1,'screen',[[13,34,33,38,-2],[60,34,40,38,1]]],'fast-furious':['Fast & Furious',1,'screen',[[19,24,60,26,-1],[14,70,88,30,1]]],
'poke-mon':['Pokémon',1,'screen',[[24,24,52,52,-3]]],'star-wars':['Star Wars',1,'screen',[[24,6,52,40,1],[24,48,52,36,-1]]],
'jurassic-park':['Jurassic Park',2,'screen',[[14,12,42,78,-2],[72,12,24,78,2]]],transformers:['Transformers',2,'screen',[[17,-12,66,124,1]]],
batman:['Batman',1,'screen',B],superman:['Superman',1,'screen',B],'avengers-endgame':['Avengers: Endgame',2,'screen',[[36,-2,33,22,1],[34,34,62,42,-4],[26,80,72,22,0]]],
'game-of-thrones':['Game of Thrones',2,'screen',[[7,-4,28,108,1],[53,-4,40,108,-1]]],'stranger-things':['Stranger Things',1,'screen',[[14,10,68,40,1],[30,52,40,44,-1]]],
naruto:['Naruto',2,'screen',[[24,20,52,46,-7],[58,68,40,24,-6]]],'dragon-ball':['Dragon Ball',2,'screen',[[13,-4,42,68,1],[66,-4,28,68,-1]]],
minecraft:['Minecraft',1,'game',[[22,-4,56,96,1]]],'grand-theft-auto':['GTA',2,'game',[[24,2,60,30,1],[36,36,56,28,-1],[26,70,56,28,1]]],'call-of-duty':['Call of Duty',2,'game',[[11,-6,30,112,1],[66,-6,32,112,-1]]],
'super-mario':['Super Mario',1,'game',[[10,6,32,84,-2],[55,6,36,84,2]]],'the-lord-of-the-rings-film-series':['The Lord of the Rings',2,'screen',[[12,18,28,80,1],[59,22,36,74,-1]]],
'toy-story':['Toy Story',1,'screen',[[14,14,72,34,-2],[22,52,56,34,2]]],'despicable-me':['Despicable Me',2,'screen',[[-3,-3,106,25,-1],[14,28,60,34,1]]],'squid-game':['Squid Game',2,'screen',[[14,12,72,36,1]]],
friends:['Friends',1,'screen',[[25,-4,50,108,1]]],'breaking-bad':['Breaking Bad',2,'screen',[[40,10,62,36,1],[68,54,34,46,-1]]],'the-big-bang-theory':['The Big Bang Theory',2,'screen',[[14,30,72,40,1]]],
wwe:['WWE',1,'sport',B],'among-us':['Among Us',2,'game',[[14,0,40,100,1]]],fortnite:['Fortnite',2,'game',[[24,-4,52,108,1]]],barbie:['Barbie',1,'toy',[[27,8,48,84,-4]]],
'hot-wheels':['Hot Wheels',1,'toy',[[24,24,52,50,-3]]],lego:['Lego',1,'toy',[[27,20,46,60,2]]],'ben-10':['Ben 10',2,'screen',[[8,14,46,72,1]]],'attack-on-titan':['Attack on Titan',3,'screen',[[14,-4,50,78,1],[22,78,56,30,0]]],
'star-trek':['Star Trek',3,'screen',[[24,8,52,84,1]]],'assassin-s-creed':["Assassin's Creed",3,'game',[[13,2,62,52,-1],[14,60,72,40,1]]],'the-simpsons':['The Simpsons',1,'screen',[[24,34,54,46,-2]]],
'sonic-the-hedgehog':['Sonic',2,'game',[[24,8,52,58,1],[1,70,96,34,-1]]],'demon-slayer-kimetsu-no-yaiba':['Demon Slayer',3,'screen',[[14,20,60,50,1]]],'x-men':['X-Men',1,'screen',B],ufc:['UFC',2,'sport',[[34,-4,34,108,2]]],'formula-one':['Formula 1',1,'sport',B]};
// photo crops for shots where the face is small: [left, top, width] in % of the original, 4:5 tall
const CROP={'arijit-singh':[25,2,50],zoella:[22,3,52],'kapil-sharma':[18,3,55],'justin-bieber':[8,0,84]};
const G={yt_in:'carryminati bhuvan-bam amit-bhadana dhruv-rathee gaurav-chaudhary khan-sir prajakta-koli tanmay-bhat samay-raina zakir-khan-comedian elvish-yadav',
yt:'mrbeast pewdiepie logan-paul ksi jake-paul ishowspeed markiplier marques-brownlee mark-rober jacksepticeye lilly-singh emma-chamberlain kai-cenat ninja-streamer casey-neistat',
hero:'shah-rukh-khan salman-khan aamir-khan amitabh-bachchan ranveer-singh ranbir-kapoor akshay-kumar hrithik-roshan rajinikanth allu-arjun prabhas nawazuddin-siddiqui pankaj-tripathi vicky-kaushal kapil-sharma',
heroine:'deepika-padukone priyanka-chopra alia-bhatt katrina-kaif rashmika-mandanna samantha-ruth-prabhu kareena-kapoor-khan',
sport:'virat-kohli ms-dhoni rohit-sharma sachin-tendulkar jasprit-bumrah neeraj-chopra p-v-sindhu cristiano-ronaldo lionel-messi neymar kylian-mbappe',
hollywood:'dwayne-johnson tom-cruise robert-downey-jr tom-holland zendaya elon-musk',music_in:'arijit-singh a-r-rahman diljit-dosanjh badshah-rapper yo-yo-honey-singh',
music:'taylor-swift selena-gomez justin-bieber ed-sheeran ariana-grande billie-eilish eminem'};
const NAME={'gaurav-chaudhary':'Technical Guruji','zakir-khan-comedian':'Zakir Khan','ninja-streamer':'Ninja','badshah-rapper':'Badshah','p-v-sindhu':'PV Sindhu','yo-yo-honey-singh':'Honey Singh','robert-downey-jr':'Robert Downey Jr.','samantha-ruth-prabhu':'Samantha','kareena-kapoor-khan':'Kareena Kapoor'};
// main-channel subscribers in millions, from each article's infobox and its stated date
const SUBS={mrbeast:[533,'Dec 2026'],carryminati:[45.2,'Dec 2025'],pewdiepie:[109,'Oct 2026'],'logan-paul':[23.6,'Aug 2026'],ksi:[18.5,'Jul 2026'],'bhuvan-bam':[26.5,'Jun 2026'],'amit-bhadana':[24.4,'Jan 2026'],'dhruv-rathee':[33.2,'Oct 2026'],'gaurav-chaudhary':[23.7,'Jun 2026'],'prajakta-koli':[7.25,'May 2026'],'tanmay-bhat':[5.41,'Jul 2026'],'samay-raina':[12.4,'Nov 2026'],'zakir-khan-comedian':[8.44,'Mar 2026'],'jake-paul':[21,'Aug 2026'],ishowspeed:[64.5,'Dec 2026'],markiplier:[39,'Dec 2026'],'marques-brownlee':[20.9,'May 2026'],'mark-rober':[89.6,'Dec 2026'],jacksepticeye:[31.1,'Nov 2026'],'lilly-singh':[14.1,'Nov 2026'],'emma-chamberlain':[12,'Nov 2026'],'kai-cenat':[8.31,'Dec 2026'],'elvish-yadav':[15.8,'Dec 2025'],'ninja-streamer':[23.4,'Nov 2026'],'casey-neistat':[12.7,'Jul 2026']};
fs.mkdirSync('public/quiz',{recursive:true});const credits=[],miss=[];const people=[],logos=[];
const credit=(s,name,f)=>{const d=files[f];credits.push({name,by:d.artist||'Unknown author',licence:d.licence,licenceUrl:d.licenceUrl,page:d.page})};
const has=s=>fs.existsSync('content/raw/'+s);
await Promise.all(Object.entries(G).flatMap(([group,l])=>l.split(' ').map(async s=>{
 if(!has(s)){miss.push(s);return}const i=info[title[s]];let im=sharp('content/raw/'+s).rotate();const m=await im.metadata();
 if(CROP[s]){const [l,t,w]=CROP[s].map(v=>v/100);const W=Math.round(m.width*w);im=im.extract({left:Math.round(m.width*l),top:Math.round(m.height*t),width:W,height:Math.min(Math.round(W*1.25),m.height-Math.round(m.height*t))})}
 await im.resize(480,600,{fit:'cover',position:'top'}).webp({quality:78}).toFile(`public/quiz/${s}.webp`);
 const name=NAME[s]??title[s];people.push({id:s,name,img:`/quiz/${s}.webp`,group,...(SUBS[s]?{subs:SUBS[s][0],subsOn:SUBS[s][1]}:{}),...(!SUBS[s]&&views[title[s]]?{views:views[title[s]]}:{})});credit(s,name,i.lead||i.image)})));
await Promise.all([['brand',BRANDS],['franchise',FR]].flatMap(([kind,T])=>Object.entries(T).map(async([s,[name,level,group,tape,x,india]])=>{
 if(!has(s)){miss.push(s);return}const im=sharp('content/raw/'+s).ensureAlpha();
 await sharp(await im.png().toBuffer()).trim({threshold:8}).toBuffer().then(b=>sharp(b).resize(560,420,{fit:'inside'}).webp({quality:88}).toFile(`public/quiz/${s}.webp`));
 const v=recent.views[kind==='franchise'&&x?x:title[s]];
 logos.push({id:s,name,img:`/quiz/${s}.webp`,kind,level,group,tape:tape===B?[[10,112,80,22,-1]]:tape,...(v?{views:v}:{}),...(kind==='brand'?{founded:x??undefined,india:india??undefined}:{})});credit(s,name,info[title[s]].logos[0])})));
const by=(a,b)=>a.id<b.id?-1:1;people.sort(by);logos.sort(by);credits.sort((a,b)=>a.name<b.name?-1:1);
fs.writeFileSync('src/content.json',JSON.stringify({viewsPeriod:'Dec 2025 to Nov 2026',logoPeriod:'Nov and Dec 2026',people,logos}));fs.writeFileSync('src/credits.json',JSON.stringify(credits));
console.log('people',people.length,'logos',logos.length,'missing',miss.join(' '),'no views',[...people,...logos].filter(p=>!p.views&&!p.subs).map(p=>p.id).join(' '));
// taped preview for checking by eye
const W=250,H=170,C=6;for(const kind of ['brand','franchise']){const L=logos.filter(l=>l.kind===kind);const cells=[];for(const [i,l] of L.entries()){
 const b=await sharp('public'+l.img).resize(180,110,{fit:'inside'}).png().toBuffer({resolveWithObject:true});const w=b.info.width,h=b.info.height,x=(i%C)*W+20,y=Math.floor(i/C)*H+8;
 cells.push({input:b.data,left:x,top:y},{input:Buffer.from(`<svg width="${W-20}" height="${H-8}">${process.argv[2]==='raw'?'':l.tape.map(([a,c,e,g,r])=>`<rect x="${a*w/100}" y="${c*h/100}" width="${e*w/100}" height="${g*h/100}" transform="rotate(${r} ${(a+e/2)*w/100} ${(c+g/2)*h/100})" fill="#111"/>`).join('')}<text x="0" y="158" font-size="13" font-family="Arial">${l.name.replace('&','&amp;')}</text></svg>`),left:x,top:y})}
 await sharp({create:{width:W*C,height:H*Math.ceil(L.length/C),channels:3,background:'#fff'}}).composite(cells).jpeg({quality:82}).toFile(`content/taped-${kind}.jpg`)}
