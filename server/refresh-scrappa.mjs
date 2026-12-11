import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export const core=[["hind","돼지 뒷다리살 1kg 2kg","뒷다리|후지"],["front","돼지 앞다리살 1kg 2kg","앞다리|전지"],["loin","돼지 등심 돈가스용 1kg","등심"],["thigh","냉동 닭다리살 정육 껍질 포함 2kg","닭다리살|닭정육|닭다리정육|닭다리 순살"]];
export const rotation=[["pork","냉동 대패삼겹살 1kg","대패.*삼겹|삼겹.*대패"],["breast","냉동 닭가슴살 정육 1kg","닭가슴살"],["neck","돼지 목살 1kg","목살"],["mince","돼지 다짐육 500g","다짐육|다진.*돼지|돼지.*다진|돈민찌"],["beef","소고기 우둔 설도 500g","우둔|설도"],["duck","생 오리 슬라이스 500g","오리"],["chickentender","닭 안심 1kg","닭.*안심"],["rib","돼지 순살 갈비용 정육 1kg","갈비살|순살갈비|갈비용"],["chickenmince","닭 다짐육","닭.*다짐|다진.*닭"],["beefmince","소 다짐육","소.*다짐|소고기.*다진|다진.*소고기|우민찌"],["fish","냉동 흰살생선 순살 500g","순살|필렛"],["shrimp","냉동 손질 새우 500g","새우"],["mackerel","고등어 순살 냉동","고등어"],["squid","손질 오징어 냉동","오징어"],["clam","손질 조갯살 냉동","조개|조갯살|바지락살"],["ham","마늘 통햄 1kg","마늘.*햄|햄.*마늘"],["sausage","비엔나 소시지","비엔나"],["egg","계란 30구","계란|달걀"],["tuna","참치캔 100g 묶음","참치"],["tofu","두부 300g","두부"],["kimchi","포기김치 1kg","김치"],["soup1","풀무원 반듯한식 황태미역국 블럭","황태미역국"],["soup2","풀무원 반듯한식 계란북엇국 블럭","계란북엇국|계란북어국"],["soup3","풀무원 반듯한식 미역미소된장국 블럭","미역미소"],["onion","양파 소포장 개입","양파"],["scallion","대파 소포장","대파"],["cabbage","양배추 반통 500g","양배추"],["bean","콩나물 300g","콩나물"],["cucumber","오이 3개","오이"],["mushroom","새송이버섯 400g","버섯"],["potato","감자 1kg","감자"],["spinach","냉동 시금치 500g","시금치"],["carrot","당근 500g","당근"],["zucchini","애호박 2개","애호박"],["bok","청경채 300g","청경채"],["sprout","숙주 300g","숙주"],["tomato","토마토 1kg","토마토"],["pepperveg","파프리카 500g","파프리카"],["radish","무 1kg","무우|무 1|무 [0-9]|세척무|조선무"],["eggplant","가지 500g","가지"],["pumpkin","단호박 500g","단호박"],["sweetpotato","고구마 1kg","고구마"],["lotus","연근 500g","연근"],["burdock","우엉 500g","우엉"],["leek","부추 200g","부추"],["perilla","깻잎 묶음","깻잎"],["lettuce","상추 300g","상추"],["garlic","냉동 다진마늘 500g","다진.*마늘|마늘.*다진"],["starch","감자전분 500g","감자전분|감자 전분"],["crumb","빵가루 500g","빵가루"],["flour","부침가루 500g","부침가루"],["oyster","굴소스","굴소스"],["douban","두반장","두반장"],["curry","카레가루 100g","카레"],["milk","우유 1L","우유"],["glass","당면 500g","당면"],["pasta","스파게티 마른면 500g","스파게티|파스타면"],["tteok","떡볶이떡 500g","떡볶이떡|떡볶이 떡"],["udon","우동 생면 200g","우동"],["somyeon","소면 500g","소면"],["fishcake","어묵 500g","어묵"],["yogurt","무가당 플레인 요거트","요거트|요구르트"],["ramen","라면 5봉","라면"],["butter","버터 450g","버터"],["cheese","슬라이스 치즈","치즈"],["katsu","돈가스소스","돈가스소스|돈까스소스"],["mayo","마요네즈","마요네즈"],["gochu","고추장","고추장"],["doenjang","된장","된장"],["soy","국간장","국간장|국.*간장"],["vinegar","식초","식초"],["oil","식용유","식용유"],["sesame","참기름","참기름"],["nori","김 구운 김","구운김|구운 김|김밥김"],["corn","옥수수 통조림","옥수수"],["peas","냉동 완두콩","완두콩"],["driedanchovy","잔멸치","잔멸치|지리멸치"],["apple","사과 1kg","사과"],["pear","배 1kg","신고배|배 1|배 [0-9]"],["tortilla","또띠아","또띠아|토르티야"],["wrapper","만두피","만두피"],["bread","식빵","식빵"],["quail","메추리알","메추리알"],["beans","익힌 병아리콩","병아리콩"],["tomatopaste","토마토 파스타 소스","토마토.*소스"],["blackbean","춘장","춘장"],["miso","미소 된장","미소"],["honey","꿀","꿀"],["mustard","머스터드","머스터드|머스타드"],["ketchup","케첩","케첩|케찹"],["chili","고춧가루","고춧가루"],["ginger","다진 생강","다진.*생강|생강.*다진"],["sugar","설탕","설탕"],["pepper","후추","후추"]];
export function planQueries(day,core,rotation){
 const d=Math.floor(Date.parse(day+"T00:00:00Z")/86400000);
 const start=((d*8)%rotation.length+rotation.length)%rotation.length;
 return [...core,...Array.from({length:8},(_,i)=>rotation[(start+i)%rotation.length])];
}
export function packQuantity(title,item,key){
 const t=title.replace(/,/g,"").replace(/\s+/g," ").trim();
 if(/(?:[0-9]\s*(?:~|–|∼|\/|-)\s*[0-9])|(?:택\s*[0-9]|선택|옵션별|랜덤|외\s*[0-9]+종)|(?:[0-9]+(?:\.\d+)?\s*(?:kg|g|그램|킬로그램|ml|l)\s*(?:~|–|∼|\/|-)\s*[0-9])/i.test(t))return null;
 const weights=[...t.matchAll(/(\d+(?:\.\d+)?)\s*(킬로그램|kg|그램|g)(?![a-z])/gi)];
 const volumes=[...t.matchAll(/(\d+(?:\.\d+)?)\s*(밀리리터|ml|리터|l)(?![a-z])/gi)];
 function singleAmount(matches,volume){
  if(matches.length!==1)return null;
  const m=matches[0],factor=/^(kg|킬로그램|l|리터)$/i.test(m[2])?1000:1;
  const rest=t.slice(m.index+m[0].length);
  const mult=rest.match(/^\s*(?:[x×*]\s*(\d{1,3})(?:\s*(?:개|팩|봉|병|캔|통|세트))?|\s+(\d{1,3})\s*(?:개|팩|봉|병|캔|통|세트)(?![가-힣]))/i);
  const count=mult?Number(mult[1]||mult[2]):1;
  const amount=Number(m[1])*factor*count;
  return amount>0&&amount<=50000?{amount,count,unit:volume?"mL":"g"}:null;
 }
 if(item.unit==="g"||item.unit==="mL"){const a=singleAmount(item.unit==="g"?weights:volumes,item.unit==="mL");return a?{qty:a.amount,packQty:a.amount,packUnit:a.unit,estimated:false}:null}
 const units={egg:"구|알|개",tuna:"캔|개|통",sausage:"알|개",onion:"개|알",cucumber:"개",scallion:"줄|대",ramen:"봉|개|팩",soup1:"개|블럭|블록|인분",soup2:"개|블럭|블록|인분",soup3:"개|블럭|블록|인분",cheese:"매|장|개",perilla:"매|장|개",wrapper:"매|장|개",tortilla:"매|장|개",bread:"장|매",quail:"알|개"};
 if(units[key]){
  const matches=[...t.matchAll(new RegExp("(\\d{1,3})\\s*(?:"+units[key]+")(?:입)?(?![가-힣])","g"))];
  if(matches.length===1){const q=Number(matches[0][1]);return q>0&&q<=300?{qty:q,packQty:q,packUnit:item.unit,estimated:false}:null;}
  const a=singleAmount(weights,false);if(key==="tuna"&&a&&a.count>1)return {qty:a.count,packQty:a.count,packUnit:item.unit,estimated:false};
  return null;
 }
 const measure=String(item.measure||"").match(/≈\s*(\d+(?:\.\d+)?)\s*(g|mL)(?![a-z])/);
 if(measure&&["작은술","큰술"].includes(item.unit)){
  const a=singleAmount(measure[2]==="g"?weights:volumes,measure[2]==="mL");
  if(a&&Number(measure[1])>0)return {qty:Math.round(a.amount/Number(measure[1])*100)/100,packQty:a.amount,packUnit:a.unit,estimated:true};
 }
 return null;
}
export function parseProducts(body,spec,item,now){
 if(body?.success!==true||!Array.isArray(body?.data?.shopping_results))throw Error("provider format");
 const [key,,pattern]=spec,results=[],seen=new Set();
 for(const p of body.data.shopping_results){
  if(!p||typeof p.title!=="string"||typeof p.link!=="string"||!/^https:\/\/[a-z0-9.-]+(?:\/[^?#\s]+)(?:[?#][^\s]*)?$/i.test(p.link)||/[\x00-\x20\\]/.test(p.link)||/[?&][^=&#]*(?:token|secret|api.?key|session|signature|auth)[^=&#]*=/i.test(p.link))continue;
  const title=p.title.trim();
  if(!new RegExp(pattern,"i").test(title)||/브로콜리|해외직구|구매대행|중고|품절|체험팩|샘플|동결건조.*간식|반려동물|강아지|고양이/.test(title)||p.sponsored===true||p.currency!=="KRW"||p.free_delivery!==true||p.delivery_fee!==0||typeof p.extracted_price!=="number"||!Number.isFinite(p.extracted_price)||p.extracted_price<=0)continue;
  if(item.group==="meat"&&/육포|양념육|양념된|완제품|소스만|뼈다귀/.test(title))continue;
  if(key==="thigh"&&/껍질 제거|껍질제거|스킨리스|무피|탈피|뼈포함|뼈 포함|통닭다리|북채|드럼스틱/.test(title))continue;
  const pack=packQuantity(title,item,key);
  const id=String(p.product_id??"");if(!/^\d{4,30}$/.test(id)||seen.has(id)||!pack)continue;seen.add(id);
  const info=[ "검색 결과 무료배송 표시 · 주소/옵션·판매 상태 재확인 필요" ];
  if(key==="thigh")info.push("껍질 포함 순살인지 확인");
  if(pack.estimated)info.push("조리 단위 환산 추정 · 포장 라벨 확인");
  const rating=typeof p.rating==="number"&&p.rating>=0&&p.rating<=5?p.rating:null;
  const reviews=Number.isInteger(p.reviews)&&p.reviews>=0?p.reviews:null;
  results.push({id:"scrappa-"+key+"-"+id,key,name:title.slice(0,240),store:typeof p.source==="string"&&p.source.trim()?p.source.trim().slice(0,100):"네이버쇼핑 비교",price:p.extracted_price,qty:pack.qty,unit:item.unit,packQty:pack.packQty,packUnit:pack.packUnit,unitEstimated:pack.estimated,link:p.link,linkKind:"가격비교 또는 판매처 링크",group:"",threshold:null,shippingNote:info.join(" · "),checkedAt:now,sourceDate:now.slice(0,10)+" 검색 응답",provider:"Scrappa",rating,reviews});
 }
 return results.sort((a,b)=>a.price/a.qty-b.price/b.qty||b.reviews-a.reviews||a.price-b.price).slice(0,8);
}
export async function refresh(){
 const apiKey=process.env.SCRAPPA_API_KEY;
 if(!apiKey){console.log('Scrappa key not set; current reference catalog preserved.');return;}
 const dest=path.join(root,'public/api/shopping/offers.json');
 let old;try{old=JSON.parse(await fs.readFile(dest,'utf8'))}catch{old={schema:1,offers:[]}}
 const now=new Date().toISOString();const day=new Date(Date.now()+9*3600000).toISOString().slice(0,10);
 if(old.lastAttemptDay===day){console.log('Already attempted today; no duplicate provider calls.');return;}
 const items=JSON.parse(await fs.readFile(path.join(root,'source/catalog.json'),'utf8')).items;
 const specs=planQueries(day,core,rotation);
 const fresh=[];
 const succeeded=new Set(),errors=[];
 let queries=0;
 for(const spec of specs){
  if(!items[spec[0]])continue;
  const u=new URL('https://scrappa.co/api/naver-shopping/search');
  u.searchParams.set('query',spec[1]);u.searchParams.set('free_delivery','true');u.searchParams.set('allow_ads','false');
  queries++;
  try{
   const resp=await fetch(u,{headers:{'Accept':'application/json','X-API-KEY':apiKey},redirect:'error',signal:AbortSignal.timeout(12000)});
   if([401,403,402,429].includes(resp.status)){errors.push('provider auth/quota '+resp.status);break;}
   if(!resp.ok){errors.push('provider HTTP '+resp.status);continue;}
   const size=Number(resp.headers.get('content-length')||0);if(size>2000000){errors.push('response too large');continue;}
   const raw=await resp.text();if(raw.length>2000000){errors.push('response too large');continue;}
   const offers=parseProducts(JSON.parse(raw),spec,items[spec[0]],new Date().toISOString());
   fresh.push(...offers);succeeded.add(spec[0]);
  }catch{errors.push('request or schema error');}
  await new Promise(r=>setTimeout(r,900));
 }
 const retained=(old.offers||[]).filter(x=>x.provider==='Scrappa'?!succeeded.has(x.key)&&Number.isFinite(Date.parse(x.checkedAt))&&Date.now()-Date.parse(x.checkedAt)<=8*86400000:!succeeded.has(x.key));
 const out={schema:1,status:succeeded.size?'provider-snapshot':(old.status||'reference-only'),provider:'Scrappa',updatedAt:succeeded.size?now:old.updatedAt||null,lastAttemptDay:day,attemptedQueries:queries,successfulQueries:succeeded.size,errors,offers:[...fresh,...retained]};
 const result=JSON.stringify(out,null,2);
 if(result.includes(apiKey))throw Error('Sensitive key excluded from output');
 await fs.mkdir(path.dirname(dest),{recursive:true});await fs.writeFile(dest+'.tmp',result);await fs.rename(dest+'.tmp',dest);
 console.log('Provider queries:',queries,'successful:',succeeded.size,'matched offers:',fresh.length,'errors:',errors.length);
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))refresh().catch(e=>{console.error('Shopping refresh failed; existing data preserved.');process.exitCode=1});
