import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
export function sanitizeFeed(doc,items,now=Date.now()){
 if(!doc||doc.schema!==1||!Array.isArray(doc.offers)||doc.offers.length>10000)throw Error("지원하지 않는 상품 피드 형식");
 const seen=new Set(),out=[];
 for(const x of doc.offers){
  if(!x||typeof x.id!=="string"||!Object.hasOwn(items,x.key)||seen.has(x.id)||x.unit!==items[x.key].unit||!Number.isFinite(x.price)||x.price<=0||!Number.isFinite(x.qty)||x.qty<=0||typeof x.name!=="string"||typeof x.store!=="string"||/브로콜리|해외직구|구매대행/.test(x.name)||x.available===false||x.key==="tuna"&&!Number.isInteger(x.qty))continue;
  const time=Date.parse(x.checkedAt);if(!Number.isFinite(time)||time>now+60000||now-time>86400000)continue;
  if(typeof x.link!=="string"||!/^https:\/\/[a-z0-9.-]+(?::443)?(?:\/|$)/i.test(x.link)||/[\x00-\x20\\]/.test(x.link)||/[?&](?:[^=&#]*(?:token|secret|api.?key|session|signature|auth)[^=&#]*)=/i.test(x.link))continue;
  const threshold=typeof x.threshold==="number"&&Number.isFinite(x.threshold)&&x.threshold>=0?x.threshold:null;
  const cut=(v,n)=>typeof v==="string"?v.slice(0,n):"";
  out.push({id:cut(x.id,160),key:x.key,name:cut(x.name,300),store:cut(x.store,120),price:x.price,qty:x.qty,unit:x.unit,link:x.link,group:cut(x.group,120),threshold,shippingNote:cut(x.shippingNote,300)||"공급원 배송비 미확인",sourceDate:cut(x.checkedAt,50),checkedAt:new Date(time).toISOString()});seen.add(x.id)
 }
 return out
}
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export async function refresh(){
 const configured=process.env.SHOP_FEED_URL;
 if(!configured){console.log('No approved shopping feed configured; existing public data preserved.');return;}
 let u;try{u=new URL(configured)}catch{throw Error('Invalid feed configuration')}
 if(u.protocol!=='https:'||u.username||u.password)throw Error('Feed must use HTTPS');
 const headers={Accept:'application/json'};if(process.env.SHOP_FEED_TOKEN)headers.Authorization='Bearer '+process.env.SHOP_FEED_TOKEN;
 let resp;try{resp=await fetch(u,{headers,redirect:'error',signal:AbortSignal.timeout(25000)})}catch{throw Error('Approved source request failed')}
 if(!resp.ok)throw Error('Approved source HTTP '+resp.status);
 const size=Number(resp.headers.get('content-length')||0);if(size>5000000)throw Error('Feed size limit');
 const body=await resp.text();if(body.length>5000000)throw Error('Feed size limit');
 let doc;try{doc=JSON.parse(body)}catch{throw Error('Invalid JSON feed')}
 const items=JSON.parse(await fs.readFile(path.join(root,'source/catalog.json'),'utf8')).items;
 const offers=sanitizeFeed(doc,items);if(!offers.length)throw Error('No current valid products; previous data preserved');
 const result=JSON.stringify({schema:1,status:'provider-snapshot',updatedAt:new Date().toISOString(),offers},null,2);
 for(const secret of [process.env.SHOP_FEED_TOKEN,process.env.SHOP_FEED_URL])if(secret&&result.includes(secret))throw Error('Sensitive source config excluded');
 const dest=path.join(root,'public/api/shopping/offers.json');await fs.mkdir(path.dirname(dest),{recursive:true});await fs.writeFile(dest+'.tmp',result);await fs.rename(dest+'.tmp',dest);
 console.log('Public product snapshots:',offers.length);
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))refresh().catch(e=>{console.error(e.message);process.exitCode=1});
