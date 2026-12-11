import {REGIONS,parse} from './neis-parser.mjs';
// Only the scheduled job may contact NEIS. Public HTTP never forwards an upstream request.
const UPSTREAM='https://open.neis.go.kr/hub/mealServiceDietInfo';
const PAGE_SIZE=30, MAX_ROWS=65, MAX_DAYS=21;
const regionCodes=new Set(REGIONS.map(x=>x[0]));
const cacheKey=region=>'neis:v4:'+region;
const dateOnly=ms=>new Date(ms+9*3600000).toISOString().slice(0,10);
const json=(body,status=200,ttl=0)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':ttl?`public, max-age=${ttl}, stale-while-revalidate=60`:'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}});
function safeSnapshot(raw,region){try{let x=JSON.parse(raw||'null');if(x?.schema===1&&x.region===region&&Array.isArray(x.rows))return x}catch{}return {schema:1,region,rows:[],updatedAt:null,lastAttempt:null,status:'pending',total:null,nextPage:1};}
function keepRows(oldRows,fresh,now){const cutoff=dateOnly(now-MAX_DAYS*86400000);return [...new Map([...oldRows,...fresh].filter(r=>r.date>=cutoff).map(r=>[r.id,r])).values()].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,MAX_ROWS);}
export async function refreshRegion(env,region,now=Date.now(),fetcher=fetch){
 if(!regionCodes.has(region))throw new Error('invalid region');
 if(!env.NEIS_API_KEY)throw new Error('missing server secret');
 const old=safeSnapshot(await env.NEIS_CACHE.get(cacheKey(region)),region);
 const today=dateOnly(now),previous=dateOnly(now-6*86400000);
 const page=Math.max(1,Math.min(1000,Number(old.nextPage)||1));
 async function request(p){
   const q=new URLSearchParams({KEY:env.NEIS_API_KEY,Type:'json',pIndex:String(p),pSize:String(PAGE_SIZE),ATPT_OFCDC_SC_CODE:region,MLSV_FROM_YMD:previous.replaceAll('-',''),MLSV_TO_YMD:today.replaceAll('-','')});
   const resp=await fetcher(UPSTREAM+'?'+q,{signal:AbortSignal.timeout(15000),redirect:'error',headers:{Accept:'application/json'}});
   if(!resp.ok)throw new Error('upstream_http');
   return parse(await resp.json());
 }
 let snapshot;
 try{
   let result=await request(page),used=page;
   if(!result.rows.length&&page>1){result=await request(1);used=1;}
   const pages=Math.max(1,Math.ceil((result.total??result.rows.length)/PAGE_SIZE));
   snapshot={schema:1,region,rows:keepRows(old.rows,result.rows,now),updatedAt:new Date(now).toISOString(),lastAttempt:new Date(now).toISOString(),status:result.rows.length?'ok':'no_new_rows',total:result.total,nextPage:used>=pages?1:used+1};
 }catch{
   // Never echo exception strings or upstream URLs: they may contain the secret.
   snapshot={...old,lastAttempt:new Date(now).toISOString(),status:'upstream_error'};
 }
 await env.NEIS_CACHE.put(cacheKey(region),JSON.stringify(snapshot));
 return {region,status:snapshot.status,count:snapshot.rows.length,updatedAt:snapshot.updatedAt};
}
export function regionForSchedule(ms){const hour=new Date(ms).getUTCHours();return REGIONS[hour]?.[0]??null;}
export default {
 async scheduled(controller,env,ctx){const region=regionForSchedule(controller.scheduledTime);if(region)await refreshRegion(env,region,controller.scheduledTime);},
 async fetch(request,env){const u=new URL(request.url);
   if(u.pathname==='/api/menus'){
      if(request.method!=='GET')return json({error:'read_only'},405);
      if([...u.searchParams.keys()].some(k=>k!=='region')||u.searchParams.getAll('region').length!==1)return json({error:'invalid_query'},400);
      const region=u.searchParams.get('region');if(!regionCodes.has(region))return json({error:'invalid_region'},400);
      let raw;try{raw=await env.NEIS_CACHE.get(cacheKey(region),{cacheTtl:60});}catch{return json({error:'cache_unavailable'},503);}
      if(!raw)return json({region,status:'pending',rows:[],updatedAt:null},503);
      // Cache is exclusively written by refreshRegion, not by public clients.
      return new Response(raw,{status:200,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'public, max-age=300, stale-while-revalidate=60','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}});
   }
   if(u.pathname.startsWith('/api/'))return json({error:'not_found'},404);
   if(request.method!=='GET'&&request.method!=='HEAD')return json({error:'read_only'},405);
   return env.ASSETS.fetch(request);
 }
};
