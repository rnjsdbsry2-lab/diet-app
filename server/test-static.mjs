import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {mkdir,writeFile,readdir} from 'node:fs/promises';
import test from 'node:test';import assert from 'node:assert/strict';import {mkdtemp,readFile,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';import {updateSnapshots} from './refresh-static.mjs';
test('17 cached snapshots, previous data retained, server secret never published',async()=>{const dir=await mkdtemp(join(tmpdir(),'dietmate-'));try{const secret='test-secret-not-public',now=Date.parse('2026-12-11T01:00:00Z');let calls=0;const result=await updateSnapshots({secret,dir,now,fetcher:async u=>{const q=new URL(u).searchParams;assert.equal(q.get('KEY'),secret);calls++;return Response.json({mealServiceDietInfo:[{head:[{list_total_count:1},{RESULT:{CODE:'INFO-000'}}]},{row:[{ATPT_OFCDC_SC_CODE:q.get('ATPT_OFCDC_SC_CODE'),SD_SCHUL_CODE:'1234567',SCHUL_NM:'테스트학교',MLSV_YMD:'20261211',MMEAL_SC_CODE:'2',DDISH_NM:'돈가스 (1.2.)'}]}]})}});assert.equal(calls,17);assert.equal(result.length,17);const before=JSON.parse(await readFile(join(dir,'S10.json'),'utf8'));assert.equal(before.rows.length,1);await updateSnapshots({secret,dir,now:now+86400000,fetcher:async()=>{throw Error(secret)}});const raw=await readFile(join(dir,'S10.json'),'utf8');assert(!raw.includes(secret));const after=JSON.parse(raw);assert.equal(after.rows.length,1);assert.equal(after.updatedAt,before.updatedAt);assert.equal(after.status,'upstream_error')}finally{await rm(dir,{recursive:true,force:true})}});

test('missing or blank CI key exits 1 before modifying snapshots',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'dietmate-neis-no-key-'));
 try{
   const cache=join(dir,'public','api','menus');
   await mkdir(cache,{recursive:true});
   const existing='valid snapshot remains intact';
   await writeFile(join(cache,'S10.json'),existing,'utf8');
   const script=fileURLToPath(new URL('./refresh-static.mjs',import.meta.url));
   for(const key of [undefined,'   ']){
     const env={...process.env};
     delete env.NEIS_API_KEY;
     if(key!==undefined)env.NEIS_API_KEY=key;
     const result=spawnSync(process.execPath,[script],{cwd:dir,env,encoding:'utf8'});
     assert.equal(result.status,1);
     assert.match(result.stderr,/NEIS_API_KEY is not configured/);
     assert.equal(result.stdout,'');
     assert.deepEqual(await readdir(cache),['S10.json']);
     assert.equal(await readFile(join(cache,'S10.json'),'utf8'),existing);
   }
 }finally{await rm(dir,{recursive:true,force:true})}
});
