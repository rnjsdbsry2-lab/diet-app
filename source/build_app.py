import json
from pathlib import Path
P=Path(__file__).parent
OUT=P.parent/'public'
catalog=json.loads((P/'catalog.json').read_text())
css=(P/'style.css').read_text();engine=(P/'engine.js').read_text();app=(P/'neis.js').read_text()+'\n'+(P/'app.js').read_text()+'\n'+(P/'neis-ui.js').read_text()+'\nsave();render();neisInit();'
def safejson(x):return json.dumps(x,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c').replace('>','\\u003e').replace('&','\\u0026')
for name,data in [('index.html',None)]:
 html='''<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="theme-color" content="#345f48"><meta name="color-scheme" content="light"><link rel="manifest" href="./manifest.webmanifest"><link rel="apple-touch-icon" href="./icon-192.png"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="default"><meta name="apple-mobile-web-app-title" content="Dietmate"><title>Dietmate · 다이어트 메이트</title><style>'''+css+'''</style></head><body><main><aside><div class="brand"><div class="brandmark"><svg width="26" height="26" viewBox="0 0 24 24"><path d="M20 4C8 3 3 8 5 15c2 7 16 5 15-11z M5 20L15 10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></div><div class="brandtext"><strong>Dietmate</strong><small>나만의 식단 관리</small></div></div><nav id="nav" class="nav" aria-label="주 메뉴"></nav><div class="navfoot"><p>독립 실행 · GPT API 0회</p><p>개인 데이터는 로컬 저장</p></div></aside><section class="content"><header id="topbar" class="topbar"></header><div id="screen"></div></section></main><div id="overlay" class="overlay hidden"></div><div id="toast" role="status" class="toast hidden"></div><input type="file" accept="application/json,.json" id="importFile"><script id="catalog" type="application/json">'''+safejson(catalog)+'''</script><script id="seed" type="application/json">'''+safejson(data)+'''</script><script>'''+engine+'''</script><script>'''+app+'''</script><script src="./shop-assist.js?v=42"></script></body></html>'''
 (OUT/name).write_text(html)
 print(name,len(html.encode()))
