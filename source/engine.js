/* Standalone deterministic meal planner. No network or AI dependency. */
(function(root){
'use strict';
const clone=x=>JSON.parse(JSON.stringify(x));
const round=x=>Math.round(x*1000)/1000;
const day=(offset=0)=>{const d=new Date(Date.now()+offset*864e5);return new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(d)};
const addDays=(d,n)=>new Date(Date.parse(d+'T12:00:00Z')+n*864e5).toISOString().slice(0,10);
const sum=(...args)=>{let z={};for(let a of args){for(let [k,v] of Object.entries(a||{}))z[k]=round((z[k]||0)+v)}return z};
const scale=(a,n)=>Object.fromEntries(Object.entries(a).map(([k,v])=>[k,round(v*n)]));
const validQty=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
const available=s=>s&&s.qty!==null&&validQty(s.qty)?s.qty:null;
function calc(ing,stock,items){let lo=0,hi=0,kcal=0,protein=0,unknown=[];for(let [k,q]of Object.entries(ing)){let i=items[k];if(!i||!validQty(q)){unknown.push(k);continue;}let c=stock[k]?.unitCost;if(validQty(c)){lo+=c*q;hi+=c*q;}else{lo+=i.low*q;hi+=i.high*q;unknown.push(k);}kcal+=i.kcal*q;protein+=i.protein*q;}return {low:Math.round(lo),high:Math.round(hi),mid:Math.round((lo+hi)/2),kcal:Math.round(kcal),protein:Math.round(protein),unknown}};
function shortage(ing,stock){return Object.entries(ing).flatMap(([k,q])=>{let s=stock[k],a=available(s);if(a===null)return [{key:k,qty:q,status:s?.certainty==='보유·수량 미확인'?'수량 확인':'보유 확인 또는 구매'}];if(a+1e-6<q)return [{key:k,qty:round(q-a),status:'부족'}];return []})}
const isKnown=(s)=>available(s)!==null||s?.certainty==='보유·수량 미확인';
function foodPenalty(ing,stock,items){let p=0;for(let m of shortage(ing,stock)){const g=items[m.key].group;if(m.status==='수량 확인'){p+=.8;continue}p+=g==='meat'?5:g==='veg'?1.9:g==='season'?1.3:2.2;}return p;}
function riceFor(m,profile={}){
 const staple=m.staple||'밥';
 // Keep rice available with every meal, but avoid duplicating a full portion of starch.
 if(staple==='김밥'||staple==='죽')return 220;
 if(staple==='주먹밥')return 230;
 if(profile.keepFullRice===true)return 250;
 if(['면','빵','떡','만두'].includes(staple))return 100;
 if(staple==='잡채')return 150;
 return 250;
}
function planOne({date,slot,state,data,stock=state.stock,recent=[],weekly=false,forceMain=null,excludeIds=[]}){
 const {items,mains,sides}=data;const budget=Number(state.profile.budget)||7000;
 const past=state.history.filter(h=>h.status==='완료'&&h.date>=addDays(date,-7)&&h.date<=date);
 const recentWindow=recent.filter(p=>p.date>=addDays(date,-7)&&p.date<=date);
 const recentNames=new Set([...past.map(h=>h.name),...recent.map(p=>p.mainName)]);
 const recentIds=new Set([...past.map(h=>h.mainId),...recent.map(p=>p.mainId)]);
 const last=recentWindow.at(-1),last3=recentWindow.slice(-3);
 const basketWindow=recent.filter(p=>p.date>=addDays(date,-6)&&p.date<=date);
 const usedBasket=new Set(basketWindow.flatMap(p=>Object.keys(p.ingredients||{})));
 const introducedMeats=new Set(basketWindow.map(p=>p.proteinKey).filter(k=>!isKnown(state.stock[k])||available(state.stock[k])===0));
 const newBuyPenalty=(ing)=>weekly?Object.keys(ing).reduce((z,k)=>{const i=items[k];if(usedBasket.has(k)||isKnown(state.stock[k])&&available(state.stock[k])!==0)return z;return z+(i.group==='veg'?1.4:i.group==='season'?2.0:i.group==='staple'?1.0:0);},0):0;
 const recentFamilies=new Set([...recentWindow.map(p=>p.family),...past.map(h=>mains.find(m=>m.id===h.mainId||m.name===h.name)?.family)].filter(Boolean));
 const pastToday=new Set(past.filter(h=>h.date===date).flatMap(h=>[h.mainId,h.name]));
 const recentFat=last3.filter(x=>['pork','ham','sausage'].includes(x.proteinKey)).length;
 const soupChoices=['soup1','soup2','soup3'].filter(k=>available(stock[k])>0);
 const soup=soupChoices.sort((a,b)=>((stock[b].qty||0)-(stock[a].qty||0))||a.localeCompare(b))[0];
 const baseFor=m=>({rice:riceFor(m,state.profile),kimchi:m.ingredients.kimchi?20:35,...(soup?{[soup]:1}:{})});
 const eligible=mains.filter(m=>(!forceMain||m.id===forceMain)&&!excludeIds.includes(m.id)&&!pastToday.has(m.id)&&!pastToday.has(m.name)&&(!m.avoid||state.profile.allowCurry===true||forceMain===m.id));
 const candidates=eligible.map((m,idx)=>{
   let base=baseFor(m),p=foodPenalty(m.ingredients,stock,items)*(weekly?.65:1)+newBuyPenalty(m.ingredients);
   if(weekly&&introducedMeats.size>=3&&!introducedMeats.has(m.protein)&&(!isKnown(state.stock[m.protein])||available(state.stock[m.protein])===0))p+=18;
   if(recentIds.has(m.id)||recentNames.has(m.name))p+=650;
   if(state.neis?.inspire&&Array.isArray(state.neis.recipeIds)&&state.neis.recipeIds.includes(m.id))p-=2.5;
   if(recentFamilies.has(m.family))p+=180;
   if(past.some(h=>h.mainId===m.id&&h.score!==null&&h.score<70))p+=25;
   p+=last3.filter(x=>x.method===m.method).length*9+last3.filter(x=>x.proteinKey===m.protein).length*8+last3.filter(x=>x.cuisine===m.cuisine).length*3;
   if(last?.taste&&last.taste===m.taste)p+=4;if(last?.shape&&last.shape===m.shape)p+=2;
   if(['pork','ham','sausage'].includes(m.protein))p+=3+recentFat*5;
   if(m.ingredients.onion>.25)p+=20;
   if(slot==='아침'&&m.time>25)p+=4;
   if(slot==='저녁'&&new Date(date+'T12:00:00Z').getUTCDay()===6&&['팬프라이','완자','만두','파스타','그라탱','팬피자'].includes(m.method))p-=9;
   const c=calc(sum(m.ingredients,base),stock,items);if(c.high>budget)p+=10000+(c.high-budget)/10;
   p+=((date.split('-').reduce((a,b)=>a+Number(b),0)+idx*11+(slot==='저녁'?3:0))%17)*.08;
   return {m,p,base};
 }).sort((a,b)=>a.p-b.p).slice(0,forceMain?1:24);
 const nonSeason=r=>Object.keys(r.ingredients).filter(k=>!['season','base','soup'].includes(items[k].group));
 const veg=r=>Object.keys(r.ingredients).some(k=>items[k].group==='veg'&&!['onion','scallion'].includes(k));
 const sideRank=sides.map(s=>({s,keys:nonSeason(s),veg:veg(s),penalty:foodPenalty(s.ingredients,stock,items)*.8+newBuyPenalty(s.ingredients)-(state.neis?.inspire&&Array.isArray(state.neis.sideIds)&&state.neis.sideIds.includes(s.id)?1.5:0),metric:calc(s.ingredients,stock,items)}));
 let best=null;
 for(const {m,p,base} of candidates){
  const mainKeys=nonSeason(m),mainIng=sum(m.ingredients,base),mainMetric=calc(mainIng,stock,items);
  const processed=['ham','sausage'].includes(m.protein),starchMain=m.staple&&m.staple!=='밥'&&m.staple!=='덮밥';
  let pool=sideRank.filter(({s})=>!(processed&&(s.ingredients.ham||s.ingredients.sausage))&&!(m.ingredients.egg>=2&&s.ingredients.egg)&&(!starchMain||!Object.keys(s.ingredients).some(k=>items[k].group==='staple'))).map(x=>{
   let r=x.penalty,s=x.s;
   r+=x.keys.filter(k=>mainKeys.includes(k)).length*6;
   if(s.method&&m.method===s.method)r+=4;if(s.taste&&m.taste===s.taste)r+=3;if(s.color&&m.color===s.color)r+=2;if(s.shape&&m.shape===s.shape)r+=1;
   r+=recentWindow.slice(-4).filter(z=>z.sideIds?.includes(s.id)).length*3;
   if(!x.veg)r+=2;if(s.id==='friedegg')r-=1;
   if(mainMetric.high+x.metric.high>budget)r+=1000;
   return {...x,r};
  }).sort((a,b)=>a.r-b.r);
  // A diverse bounded shortlist avoids O(all sides² × all mains) latency.
  const top=[...pool.slice(0,22),...pool.filter(x=>x.veg).slice(0,8),...pool.filter(x=>!x.veg).slice(0,5)];
  pool=[...new Map(top.map(x=>[x.s.id,x])).values()];
  for(let i=0;i<pool.length;i++)for(let j=i+1;j<pool.length;j++){
   const x=pool[i],y=pool[j],a=x.s,b=y.s;
   if((m.ingredients.onion||0)+(a.ingredients.onion||0)+(b.ingredients.onion||0)>.25)continue;
   if((m.ingredients.egg||0)+(a.ingredients.egg||0)+(b.ingredients.egg||0)>2)continue;
   if(x.keys.some(k=>y.keys.includes(k)))continue;
   if([a,b].filter(s=>s.ingredients.ham||s.ingredients.sausage).length>1)continue;
   if(mainMetric.high+x.metric.high+y.metric.high>budget&&best&&best.c.high<=budget)continue;
   let penalty=p+x.r+y.r;
   if(!x.veg&&!y.veg)penalty+=22;
   if(a.method&&a.method===b.method)penalty+=4;if(a.taste&&a.taste===b.taste)penalty+=3;if(a.color&&a.color===b.color)penalty+=2;if(a.shape&&a.shape===b.shape)penalty+=1;
   let high=mainMetric.high+x.metric.high+y.metric.high;
   if(high>budget)penalty+=10000+(high-budget)/10;
   const protein=mainMetric.protein+x.metric.protein+y.metric.protein;
   if(protein<30)penalty+=(30-protein)*.55;
   penalty+=(a.time+b.time)*.07;
   if(best&&penalty>=best.penalty)continue;
   const ing=sum(mainIng,a.ingredients,b.ingredients);if(ing.tuna!==undefined&&!Number.isInteger(ing.tuna))continue;
   const c=calc(ing,stock,items);if(c.high>budget&&best&&best.c.high<=budget)continue;
   best={m,a,b,ing,c,penalty};
  }
 }
 if(!best)throw Error('식단을 구성할 수 없습니다. 재료/예산을 확인하세요.');
 const {m,a,b,ing,c}=best;
 return {id:date+'_'+slot,date,slot,mainId:m.id,mainName:m.name,proteinKey:m.protein,family:m.family,cut:m.cut,cuisine:m.cuisine,method:m.method,taste:m.taste,shape:m.shape,color:m.color,staple:m.staple||'밥',sideIds:[a.id,b.id],soup:soup||null,ingredients:ing,metrics:c,shortages:shortage(ing,stock),minutes:m.time+a.time+b.time,createdAt:new Date().toISOString()};
}
function week(state,data,start=day(),count=7){const virtual=clone(state.stock),out=[];for(let n=0;n<count;n++)for(const slot of ['아침','저녁']){let date=addDays(start,n),key=date+'_'+slot;const done=state.history.some(h=>h.date===date&&h.slot===slot&&h.status==='완료');if(done)continue;let p=state.plans[key]||planOne({date,slot,state,data,stock:virtual,recent:out,weekly:true,excludeIds:out.filter(z=>z.date===date).map(z=>z.mainId)});out.push({...p,shortages:shortage(p.ingredients,virtual)});for(let [k,q]of Object.entries(p.ingredients)){if(available(virtual[k])!==null)virtual[k].qty=round(Math.max(0,virtual[k].qty-q));}}return out;}
function needs(plans,stock){const total=sum(...plans.map(p=>p.ingredients));const need=shortage(total,stock);const noSoup=plans.filter(p=>!p.soup).length;return {total,need,noSoup};}
function confirmMeal(state,{date,slot,name,mainId,usage={},scores=[],note='',cost=null,costKind='추정',financeRef=null,replacePending=true},data){
 if(!date||!slot||!name)throw Error('날짜, 끼니, 메뉴를 입력하세요.');
 if(state.history.some(h=>h.date===date&&h.slot===slot&&h.status==='완료'&&['아침','저녁','점심'].includes(slot)))throw Error('이미 완료한 끼니입니다. 중복 차감을 방지했습니다.');
 for(let [k,q]of Object.entries(usage)){if(!data.items[k]||!validQty(q))throw Error('사용량이 올바르지 않습니다.');if(k==='tuna'&&!Number.isInteger(q))throw Error('참치 재고는 개봉한 캔 수(정수)로 입력하세요. 실제 섭취량이 다르면 메모에 기록하세요.');}
 const next=clone(state),deltas=[];for(let[k,q]of Object.entries(usage)){if(!q)continue;let s=next.stock[k],before=available(s);if(before===null){deltas.push({key:k,used:q,before:null,after:null,status:'기존 잔량 미확인'});continue;}
 if(before+1e-6<q){s.qty=null;s.certainty='미확인';s.note=`실제 사용 ${q}${data.items[k].unit} 보고, 이전 재고 ${before}보다 많아 재실사 필요`;deltas.push({key:k,used:q,before,after:null,status:'재고 불일치'});continue;}
 s.qty=round(before-q);deltas.push({key:k,used:q,before,after:s.qty,status:s.certainty});}
 const sc=scores.length===5?scores.reduce((a,b)=>a+b,0):null;if(sc!==null&&scores.some(x=>!validQty(x)||x>20))throw Error('평점 범위는 0~20입니다.');
 const entry={id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8),date,slot,name,mainId,usage:clone(usage),score:sc,scores,note,cost,costKind,financeRef,status:'완료',deltas,source:'사용자 확인',recordedAt:new Date().toISOString()};
 if(replacePending){const prior=next.history.findIndex(h=>h.date===date&&h.slot===slot&&h.status!=='완료');if(prior>=0){entry.previousPending=next.history[prior];entry.financeRef=financeRef??entry.previousPending.financeRef;if(entry.financeRef&&entry.previousPending.costKind==='실제 결제'){entry.cost=entry.previousPending.cost;entry.costKind='실제 결제';}next.history.splice(prior,1);}}
 next.history.push(entry);return next;
}
function addPurchase(state,p,data){if(p.key==='tuna'&&!Number.isInteger(p.qty))throw Error('참치는 수령한 미개봉 캔 수로 입력하세요.');if(!data.items[p.key]||!validQty(p.qty)||p.qty<=0||!validQty(p.price)||!p.date||!p.received)throw Error('수령 확인, 품목, 수량, 실제 결제 배분액과 날짜가 필요합니다.');if(p.ref&&state.purchases.some(x=>x.ref===p.ref&&x.key===p.key))throw Error('이미 같은 구매 참조와 품목이 등록되었습니다.');let next=clone(state),s=next.stock[p.key],before=available(s);let old=s.unitCost;
 // Unknown existing quantity is preserved as unknown until inventory recount; purchase quantity remains in receipt.
 if(before===null&&s.certainty==='미확인'&&p.noPrevious){s.qty=p.qty;s.certainty='사용자 확인';s.unitCost=p.price/p.qty;}else if(before===null){s.note='기존 잔량 미확인 + 수령 '+p.qty+data.items[p.key].unit+'; 재고 실사 필요';s.unitCost=null;}else{s.qty=round(before+p.qty);s.unitCost=before===0?p.price/p.qty:(validQty(old)?(before*old+p.price)/(before+p.qty):null);}
 s.bought=p.date;if(!s.expiry||before===0)s.expiry=p.expiry||'';else if(p.expiry)s.expiry=[s.expiry,p.expiry].sort()[0];next.purchases.push({...p,id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8)});return next;}
// Free-shipping optimizer: verified user-entered quote rows only; exact combination search with bounded candidate set.
function optimize(need,offers,items,{maxAgeHours=24,now=Date.now(),maxNodes=150000}={}){
 const required=need.filter(x=>x.status==='부족'||x.status==='보유 확인 또는 구매').filter(x=>x.qty>0);
 if(!required.length)return {status:'empty',message:'구매 필요 품목이 없습니다.'};
 const latest=offers.filter(o=>o.verified===true&&o.quality===true&&o.inStock===true&&o.freeEligible===true&&o.link&&/^https?:\/\//i.test(o.link)&&validQty(o.price)&&o.price>0&&validQty(o.qty)&&o.qty>0&&o.group&&o.checkedAt&&Number.isFinite(Date.parse(o.checkedAt))&&now-Date.parse(o.checkedAt)<=maxAgeHours*3600000&&now-Date.parse(o.checkedAt)>=-60000&&validQty(o.threshold));
 const choices=required.map(r=>({r,options:latest.filter(o=>o.key===r.key).map(o=>{const count=Math.ceil(r.qty/o.qty);return {...o,count,paid:count*o.price,quantity:count*o.qty,unitCost:o.price/o.qty};}).filter(o=>o.count<=20&&o.quantity<=Number(o.maxQty||Math.max(r.qty,items[r.key]?.group==='meat'?2000:items[r.key]?.group==='veg'&&items[r.key]?.unit==='g'?500:r.qty*3))).sort((a,b)=>a.paid-b.paid).slice(0,6)}));
 let missing=choices.filter(x=>!x.options.length).map(x=>x.r.key);if(missing.length)return {status:'missing',missing,message:'최신 확인된 무료배송 후보가 없는 품목이 있습니다.'};
 choices.sort((a,b)=>a.options.length-b.options.length);let best=null,nodes=0,cutoff=false;
 const lower=new Array(choices.length+1).fill(0);for(let i=choices.length-1;i>=0;i--)lower[i]=lower[i+1]+choices[i].options[0].paid;
 function visit(i,arr,cost){if(++nodes>maxNodes){cutoff=true;return;}if(best&&cost+lower[i]>best.total)return;
 if(i===choices.length){let groups={};for(let o of arr){let g=groups[o.group]??={total:0,threshold:o.threshold};g.total+=o.paid;g.threshold=Math.max(g.threshold,o.threshold);}if(Object.values(groups).some(g=>g.total<g.threshold))return;let excess=arr.reduce((x,o)=>x+o.quantity/Math.max(1,required.find(r=>r.key===o.key).qty)-1,0);if(!best||cost<best.total||(cost===best.total&&excess<best.excess))best={total:cost,shipping:0,lines:arr.slice(),groups,excess};return;}
 for(let o of choices[i].options){visit(i+1,[...arr,o],cost+o.paid);if(cutoff)return;}}
 visit(0,[],0);return best?{status:'ok',...best,nodes,cutoff,scope:'품목별 최대 6개 후보, 필요한 수량만 구매; 배송조건 재검증 필요'}:{status:'no-combination',nodes,cutoff,message:'검증된 후보에서 무료배송 조합을 찾지 못했습니다. 불필요한 상품을 자동 추가하지 않습니다.'};}
function blank(data){return {version:1,unitSchema:'tuna-can-v1',profile:{budget:7000,goal:'',morning:'10:00',evening:'17:00',notes:'브로콜리 제외 · 무료배송 필수 · 육류 포함 · 생활 계량 · 참치는 개봉한 캔 전량 사용'},stock:Object.fromEntries(Object.keys(data.items).map(k=>[k,{qty:null,certainty:'미확인',unitCost:null,note:'',expiry:'',bought:''}])),history:[],purchases:[],plans:{},offers:[],health:[],workouts:[],source:'새 사용자',sourceUrl:''};}
function validate(s,data){if(!s||s.version!==1||!s.profile||!validQty(s.profile.budget)||s.profile.budget<1||!s.stock||!Array.isArray(s.history)||!Array.isArray(s.purchases)||!Array.isArray(s.offers)||!Array.isArray(s.health)||!Array.isArray(s.workouts)||!s.plans||typeof s.plans!=='object')throw Error('지원하지 않는 백업 형식입니다.');const x=clone(s);if(x.unitSchema!=='tuna-can-v1'){const old=x.stock.tuna;const hasOld=(old&&(old.qty!==null||old.unitCost!=null))||x.history.some(h=>h.usage?.tuna)||x.purchases.some(p=>p.key==='tuna')||x.offers.some(o=>o.key==='tuna')||Object.values(x.plans).some(p=>p.ingredients?.tuna)||(x.customMains||[]).some(m=>m.ingredients?.tuna);if(hasOld)throw Error('이전 참치 g 단위 백업입니다. 캔 단위로 환산할 수 없어 자동 이관하지 않습니다. 원본을 보관하고 실제 캔 수를 확인하세요.');x.unitSchema='tuna-can-v1';}for(let k of Object.keys(data.items)){let a=x.stock[k];if(!a)x.stock[k]=blank(data).stock[k];else if(a.qty!==null&&(!validQty(a.qty)||(k==='tuna'&&!Number.isInteger(a.qty))))throw Error('재고 수량 오류: '+k);if(a&&a.unitCost!==null&&a.unitCost!==undefined&&!validQty(a.unitCost))throw Error('재고 단가 오류: '+k);}return x;}
const E={clone,round,day,addDays,sum,scale,validQty,available,calc,shortage,riceFor,planOne,week,needs,confirmMeal,addPurchase,optimize,blank,validate};if(typeof module==='object')module.exports=E;else root.DietEngine=E;
})(typeof globalThis!=='undefined'?globalThis:this);
