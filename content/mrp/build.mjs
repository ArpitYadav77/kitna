// Real packs. Each MRP below was read off the shopper's photo of the pack (Open Prices),
// or the MRP column of a bill, not copied from the typed entry, which was sometimes wrong.
import fs from 'node:fs';import sharp from 'sharp';
const all=JSON.parse(fs.readFileSync('content/mrp/all.json'));
// Open Prices id: name, MRP, category, tape over a price showing on the front [x,y,w,h,tilt in %], note
const T={
384570:['Balaji Crunchem Tomato Twist 140g',45,'snacks',[[-2,2,24,24,-28]]],365193:['Bingo! Cheese Nachos 72g',50,'snacks',[[12,3,24,17,-10]]],
321327:['Bingo! Mad Angles Achaari Masti 58g',20,'snacks',[[75,3,24,14,12]]],371260:['Maggi Double Masala Noodles 95g',20,'kirana',0,'2 minute. Haan haan, sabko pata hai.'],
341733:['Limca 1L',50,'drinks'],300794:['Kurkure Playz Puffcorn 58g',20,'snacks',[[0,0,24,12,-6]]],333220:['Kurkure Chilli Chatka 78.9g',20,'snacks',[[0,0,30,9,-3]],'Tedha hai, par mera hai.'],
295476:['Nescafé Classic Coffee 24g jar',124,'drinks',0,'Itni si bottle, itna bada bill.'],325228:['Sunfeast Dark Fantasy Choco Fills 69g',40,'snacks'],291273:['Lotte Choco Pie, single pack',10,'snacks'],
305968:['Kissan No Onion No Garlic Ketchup 850g',130,'kirana',[[0,74,26,24,0]]],281939:['Kissan Peanut Butter Crunchy 350g',165,'kirana'],286177:['Camlin White Glue 45g',20,'stationery',0,'School ka craft period yaad aaya?'],
282102:['Maaza can 300ml',95,'drinks',0,'Can mein aate hi rate badal gaya.'],269012:['Dettol Skincare Handwash refill 675ml',109,'personal-care'],259153:['Frooti 150ml',10,'drinks',0,'Mango Frooti, fresh and juicy.'],
272339:['Nestlé Milkybar 42g',40,'snacks'],237601:['Amul Malai Paneer 200g',101,'kirana',[[66,56,27,24,0]]],218875:['7UP 750ml',40,'drinks'],186026:['Orbit Spearmint, 3 pieces',5,'snacks',[[9,60,16,13,-8]]],
170790:['Eveready AA battery, 1 piece',18,'electronics',0,'Remote pe do thappad maarne ke baad kharidi jaati hai.'],160654:['Magnum Chocolate Truffle 63g',70,'snacks'],152635:['Boost sachet 9g',5,'drinks',[[6,10,24,22,0]]],
382715:['Colgate MaxFresh Watermelon Blast 100g',150,'personal-care',0,'Toothpaste ya juice?'],333219:['Amul Badam Shakers can 200ml',40,'drinks'],321326:['Amul Choco Chips Ice Cream 1L tub',230,'snacks',0,'Khaali hone ke baad isme dhaniya rakha jaayega.'],
337815:['Fortune Kachi Ghani Mustard Oil 1L',250,'kirana'],347927:['BoroPlus Aloe Vera Gel Haldi Chandan 150ml',125,'personal-care'],362229:['Chitale Mini Bakarwadi 200g',100,'snacks'],
277575:['Bru Instant Coffee sachet 7.3g',10,'drinks',[[72,54,22,15,0]]],326423:["Lay's West Indies Hot 'n' Sweet Chilli 25g",10,'snacks',[[13,5,18,12,-5]]],356805:['Britannia Multi Grain Bread 400g',65,'kirana'],
248679:['Sunfeast Dark Fantasy Choco Fills, 40 pack box',328,'snacks',0,'Mehmaano ke liye tha. Tha.'],381242:['Sunfeast Farmlite Oats & Chocolate 150g',75,'snacks'],381241:['Milky Mist Fruit Yogurt 100g',40,'kirana'],
362448:['Dabur Hommade Coconut Milk 200ml',89,'kirana'],357934:['Mother Dairy Toned Milk 500ml',30,'kirana'],335808:['Vita Ghee 1L (905g)',795,'kirana',0,'Dadi says: aur daalo.'],
330425:["Chheda's Nylon Sev 170g",55,'snacks'],319713:['Campa Jeera Up 150ml',10,'drinks',[[17,31,13,13,0]]],304863:["Ching's Whole Wheat Noodles 280g",100,'kirana'],303877:['Amul Kashmiri Kulfi 60ml',20,'snacks'],
278064:['Arun iCone Red Velvet 100ml',60,'snacks'],278011:['Unibic Fruit & Nut Cookies 75g',30,'snacks'],277865:['Britannia Gobbles Frooty Fun Cake 50g',15,'snacks'],266292:['Go Cheese Slices 200g',210,'kirana'],
204343:['Hatsun Curd 200g',25,'kirana',[[30,12,46,15,0]]],270808:['Amul Protein Blueberry Shake 200ml',50,'drinks',[[40,23,21,16,2]]],249311:['Nestlé Milkybar 24.5g',20,'snacks'],212247:['Amul Kool Elaichi 180ml',25,'drinks'],266294:['Mother Dairy Ultimate Dahi 400g',70,'kirana'],
// second batch: [..., tape, note, { rot: turn the photo, from: 'bill' when read off a bill's MRP column }]
380566:['Bingo! Original Style Chilli Chips 58g',30,'snacks',[[0,2,30,17,8]]],370535:['Yoga Bar Protein Mini Coffee Crunch',20,'snacks'],363189:['Chupa Chups Bubble Gum, 8 lollipops',50,'snacks'],363131:['Liso Rocs Chocolate with Cereals 40g',75,'snacks'],
362235:["Haldiram's Patisa 200g",145,'snacks',0,'Diwali pe aaya, Holi tak chala.',{rot:-90}],352341:["Let's Try Jumbo Puffs Cheese 57g",60,'snacks'],353728:['Pintola Almond Butter 200g',398,'kirana',0,'Badaam khao, yaaddaasht badhao, EMI bharo.'],353727:["Amul Slim 'n' Trim Skimmed Milk 1L",85,'kirana'],
353927:['So Good Almond Chocolate 200ml',70,'drinks'],344792:['Paawak Jaggery Cubes 500g',120,'kirana'],339212:['Peanut Chikki 50g',23,'snacks',0,0,{rot:-90}],337155:['Snapin Street Jaljeera sachet 5g',2,'drinks',[[69,17,24,20,0]],'Do rupaye mein poora mood.'],
336948:['CurryIt Tomato Soup 55g',69,'kirana'],332917:['Nafed Mango Drink 200ml',20,'drinks'],331160:['Drools Puppy Food 1.2kg',299,'other',0,'Tommy ka tiffin.'],330426:['Bombay Banta Masala Soda 250ml',20,'drinks'],
325684:["Kab's Jackpot Korean Ramyun 105g",50,'kirana',[[82,1,17,22,0]]],322835:["Gem's Gold Groundnut Oil 1L",250,'kirana'],320365:['Brown Bear Chocolate Chip Cookies 225g',130,'snacks',0,0,{rot:-90}],308878:['Wicked Gud Korean Cup Noodles',80,'kirana'],
305972:['Campa Power Up 500ml',20,'drinks'],337816:['Milky Mist Cow Ghee 200ml',210,'kirana',[[5,28,18,42,0]]],329691:["Let's Try Banana Walnut Cake 150g",176,'snacks'],304944:['Maggi Veg Atta Noodles, 6 pack',168,'kirana',0,0,{rot:-90}],
304788:['Gramarajya Masala Lemon 40g',55,'other'],304127:["Let's Try Aloo Bhujia 30g",15,'snacks'],304192:["Let's Try Onion Bhujia 30g",15,'snacks'],297108:['Eat Better Peanut Chocolate Laddoos 70g',99,'snacks',0,'Dadi ke laddoo free the.'],
293534:['Amul Buffalo A2 Milk 1L',90,'kirana'],292665:["Karia's Rajgira Peanut Chikki 90g",46,'snacks'],292675:['Coca-Cola Zero Sugar 250ml',10,'drinks'],289159:['Paper Boat Lychee Nata De Coco 250ml',40,'drinks',[[25,91,40,8,0]]],
282091:['SRS Chekku Gingelly Oil 1L',396,'kirana'],281627:['Milma Prime Toned Milk 500ml',28,'kirana',[[0,53,11,10,0]]],280258:['Wicked Gud Masala Noodles, 4 pack 240g',120,'kirana'],279447:['SPS Paneer 200g',115,'kirana'],
278010:['Mayora Malkist Chocolate Crackers 72g',25,'snacks'],277576:['Nescafé Iced Latté can',50,'drinks'],270569:['BAT Shamim Dates 400g',225,'kirana',0,0,{rot:-90}],269010:['Unibic Choco Nut Cookies 75g',30,'snacks',0,0,{rot:-90}],
269011:['Oral-B CrissCross, 4 toothbrushes',140,'personal-care'],268060:['Maggi Masala Noodles 75g',15,'kirana',0,'Paanch rupaye wali Maggi yaad hai?'],266293:['Winn Dark Soya Sauce 100g',23,'kirana'],
259172:['Maggi Noodles with Bowl, 12 pack box',199,'kirana'],259156:['Nutraj Premium Arabian Dates 500g',185,'kirana'],259155:['Monster Energy Pipeline Punch 350ml',125,'drinks'],249302:['Amul Kool bottle 180ml',20,'drinks',[[11,63,24,20,-8]]],
249308:['Bikaji Chips Mast Masala 90g',50,'snacks'],249310:['Ratnadeep Roasted Chana 500g',103,'kirana'],237572:['DMart Premia Roasted Yellow Chana 200g',45,'kirana'],216430:['Dukes Waffy Rolls tin 300g',280,'snacks'],
186024:['Kinder Schoko-Bons Crispy, 4 pieces',45,'snacks'],183471:['Pampers Pants XL, 2 pieces',40,'personal-care',[[9,5,36,16,0]]],173218:['Golden Bite Milk Bread 450g',55,'kirana'],172828:['Farmley Chia Seeds 200g',199,'kirana'],
172827:['True Elements Rolled Oats 500g',200,'kirana'],171523:['Protein Chef Double Protein Bread 270g',99,'kirana'],171521:['Britannia Good Day, small pack',5,'snacks'],166056:["Kwality Wall's Chocolate Feast 70ml",35,'snacks',0,'Andar ki chocolate stick, asli maza.'],
160255:['Idhayam Sesame Oil 1L',419,'kirana'],159292:['Maharana Patra 200g',115,'snacks'],157984:['Balaji Tikha Mitha Mix 48g',10,'snacks',[[4,5,19,15,-30]]],157249:['Milky Mist Farm Fresh Curd 1kg',120,'kirana'],154980:['The Whole Truth Peanut Butter Bar 52g',90,'snacks',0,0,{rot:180}],
367757:['Dukes Digestive Biscuits 100g',30,'snacks'],
353980:['Dabur Hommade Imli Sauce 100g',40,'kirana',0,0,{from:'bill'}],353979:['Yoga Bar 20g Protein Chocolate Brownie',125,'snacks',0,0,{from:'bill'}],353982:['So Good Protein+ Soy Drink 1L',165,'drinks',0,0,{from:'bill'}],353974:['Nandini GoodLife Slim Milk 1L',73,'kirana',0,0,{from:'bill'}],
353967:['Yoga Bar Daily 10g Protein Bar 50g',65,'snacks',0,0,{from:'bill'}],354004:['Heritage Total Curd 400g',55,'kirana',0,0,{from:'bill'}],354069:['Milky Mist Badam Pista Shrikhand 100g',45,'snacks',0,0,{from:'bill'}],354067:['Dabur Hommade Lemoneez bottle',85,'kirana',0,0,{from:'bill'}],
354072:['Amul Lassi 250ml',25,'drinks',0,0,{from:'bill'}],354073:['Amul Taaza Toned Milk 1L',75,'kirana',0,0,{from:'bill'}],354075:['Amul Premium Spiced Buttermilk 200ml',20,'drinks',0,0,{from:'bill'}],354017:['Amul Kool Koko can',35,'drinks',0,0,{from:'bill'}],
354040:["Cavin's Chocolate Milkshake 180ml",40,'drinks',0,0,{from:'bill'}],354019:["Hershey's Cookies 'n' Creme Milkshake 180ml",37,'drinks',0,0,{from:'bill'}],354020:['Nescafé Choco Mocha 180ml',45,'drinks',0,0,{from:'bill'}],354027:['Dark Fantasy Chocolate Milkshake',30,'drinks',0,0,{from:'bill'}],
354042:['Akshayakalpa Organic Buttermilk 200ml',27,'drinks',0,0,{from:'bill'}],354061:['Real Litchi Juice 1L',117,'drinks',[[62,64,38,36,0]],0,{from:'bill'}],354065:['7UP Nimbooz 350ml',25,'drinks',0,0,{from:'bill'}],354053:['Akshayakalpa Organic Malai Paneer 200g',145,'kirana',[[1,42,20,30,0]],0,{from:'bill'}],354071:['Amul Kool Café Hazelnut can 200ml',30,'drinks',0,0,{from:'bill'}]};
const SITE={off:'openfoodfacts',obf:'openbeautyfacts',opf:'openproductsfacts',opff:'openpetfoodfacts'};
fs.mkdirSync('public/packs',{recursive:true});const out=[],miss=[],cells=[];
for(const [id,[name,mrp,category,tape,note,more={}]] of Object.entries(T)){const p=all.find(x=>x.id===+id);const f=`content/mrp/raw/${id}-front`;
 if(!fs.existsSync(f)){miss.push(name);continue}
 const {data,info}=await sharp(await sharp(f).rotate().png().toBuffer()).rotate(more.rot??0).resize(560,640,{fit:'inside'}).png().toBuffer({resolveWithObject:true});const w=info.width,h=info.height;
 const svg=(tape||[]).map(([x,y,a,b,r])=>`<rect x="${x*w/100}" y="${y*h/100}" width="${a*w/100}" height="${b*h/100}" fill="#141415" transform="rotate(${r} ${(x+a/2)*w/100} ${(y+b/2)*h/100})"/>`).join('');
 const img=svg?await sharp(data).composite([{input:Buffer.from(`<svg width="${w}" height="${h}">${svg}</svg>`)}]).png().toBuffer():data;
 await sharp(img).webp({quality:80}).toFile(`public/packs/${id}.webp`);
 out.push({id:`pack-${id}`,name,mrp,category,image:`/packs/${id}.webp`,...(note?{note}:{}),verified:true,verifiedOn:p.date,...(more.from?{from:more.from}:{}),difficulty:mrp<=30?1:mrp<=90?2:3,proof:`https://prices.openfoodfacts.org/prices/${id}`,photo:`https://world.${SITE[p.product.source]??'openfoodfacts'}.org/product/${p.product_code??p.product.code}`});
 if(tape||more.rot){const i=cells.length;cells.push({input:await sharp(img).resize(210,290,{fit:'inside'}).png().toBuffer(),left:(i%8)*215,top:Math.floor(i/8)*300})}}
fs.writeFileSync('src/packs.json','[\n'+out.map(o=>JSON.stringify(o)).join(',\n')+'\n]\n');
await sharp({create:{width:1720,height:300*Math.ceil(cells.length/8),channels:3,background:'#fff'}}).composite(cells).jpeg({quality:85}).toFile('content/mrp/taped.jpg');
console.log('packs',out.length,'levels',[1,2,3].map(d=>out.filter(o=>o.difficulty===d).length).join('/'),'missing',miss.join('; '));
