import {readFile,writeFile,mkdir,rename} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {REGIONS} from './neis-parser.mjs';
import {refreshRegion} from './worker.mjs';
const allowed=new Set(REGIONS.map(r=>r[0]));
export async function updateSnapshots({secret,dir,now=Date.now(),fetcher=fetch}){
 if(!secret?.trim())throw new Error('NEIS_API_KEY is not configured');
 await mkdir(dir,{recursive:true});
 function path(k){const r=k.split(':').at(-1);if(!allowed.has(r))throw new Error('invalid region');return resolve(dir,r+'.json');}
 const env={NEIS_API_KEY:secret,NEIS_CACHE:{get:async k=>{try{return await readFile(path(k),'utf8')}catch(e){if(e.code==='ENOENT')return null;throw e}},put:async(k,v)=>{const target=path(k);if(v.includes(secret))throw new Error('secret in snapshot');await writeFile(target+'.tmp',v,'utf8');await rename(target+'.tmp',target)}}};
 const results=[];
 for(const [region] of REGIONS){results.push(await refreshRegion(env,region,now,fetcher));}
 return results;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const secret=process.env.NEIS_API_KEY;
 if(!secret?.trim()){
   console.error('NEIS_API_KEY is not configured. Add the NEIS_API_KEY repository Actions secret. Existing snapshots were not changed.');
   process.exitCode=1;
 }else{
   try{
     const result=await updateSnapshots({secret,dir:resolve('public/api/menus')});
     console.log(JSON.stringify(result.map(({region,status,count})=>({region,status,count}))));
     if(result.every(x=>x.status==='upstream_error')){
       console.error('NEIS upstream failed for all regions. Check provider availability and key validity.');
       process.exitCode=1;
     }
   }catch{
     // An exception may contain the credential or the full upstream URL.
     console.error('NEIS snapshot refresh failed during processing or storage.');
     process.exitCode=1;
   }
 }
}
