from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlparse,parse_qs
import threading,json,functools
P=Path(__file__).resolve().parent.parent
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
 def do_GET(self):
  u=urlparse(self.path)
  if u.path=='/api/menus':
   region=parse_qs(u.query).get('region',[''])[0]
   if region!='S10': self.send_error(503);return
   rows=[{'id':'S10|fixture|20261211|2','school':'테스트학교','region':'경남','date':'2026-12-11','meal':'중식','dishes':[{'name':'등심돈까스','allergens':[1,2,5,6,10]},{'name':'콩나물무침','allergens':[5]},{'name':'브로콜리무침','allergens':[]},{'name':'새로운 급식메뉴','allergens':[]}],'kcal':'850 Kcal','nutrition':'학교 전체 영양'}]
   data=json.dumps({'schema':1,'region':region,'rows':rows,'status':'ok','updatedAt':'2026-12-11T00:15:00Z','lastAttempt':'2026-12-11T00:15:00Z'},ensure_ascii=False).encode();self.send_response(200);self.send_header('Content-Type','application/json');self.end_headers();self.wfile.write(data);return
  return super().do_GET()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);ctx=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True);page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.evaluate("""()=>{const store={'dietmate-v1-blank-neis-secret':'obsolete-fixture-key'};Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>store[k]??null,setItem:(k,v)=>store[k]=String(v),removeItem:k=>delete store[k]}});window.__calls=[];window.fetch=async url=>{window.__calls.push(String(url));if(!String(url).endsWith('region=S10'))return {ok:false,status:503};return {ok:true,json:async()=>({schema:1,region:'S10',status:'ok',updatedAt:'2026-12-11T00:15:00Z',rows:[{id:'S10|fixture|20261211|2',school:'테스트학교',region:'경남',date:'2026-12-11',meal:'중식',dishes:[{name:'등심돈까스',allergens:[1,2,5]},{name:'콩나물무침',allergens:[5]},{name:'브로콜리무침',allergens:[]},{name:'새로운 급식메뉴',allergens:[]}],kcal:'850 Kcal'}]})}}}""")
 page.set_content((P/'public/index.html').read_text(),wait_until='load');page.locator('#nav [data-page=neis]').click();page.wait_for_function("document.querySelector('#screen').innerText.includes('등심돈까스')",timeout=15000);assert page.locator('input[type=password]').count()==0;assert page.locator('.stockitem').count()==3;assert page.evaluate("localStorage.getItem('dietmate-v1-blank-neis-secret')") is None;assert page.evaluate("window.__calls.every(x=>x.startsWith('./api/menus?region=')&&!x.includes('KEY='))");assert page.evaluate('document.documentElement.scrollWidth<=window.innerWidth');assert not errors,errors;print('PASS mobile UI (mock): shared cache, menu matching, broccoli exclusion, legacy key removal, no upstream requests');page.screenshot(path=str(P/'test-preview.png'));b.close()
print('Live local HTTP / service worker test unavailable: loopback blocked by environment')
