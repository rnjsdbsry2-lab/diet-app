/* Dietmate shopping candidate matching. No GPT calls, no automatic external checkout. */
function validOffers(raw,items){
 const seen=new Set();
 return (Array.isArray(raw)?raw:[]).filter(o=>{if(!o||typeof o.id!=="string"||seen.has(o.id)||!Object.hasOwn(items,o.key)||o.unit!==items[o.key].unit||!Number.isFinite(o.price)||o.price<=0||!Number.isFinite(o.qty)||o.qty<=0||typeof o.name!=="string"||typeof o.store!=="string"||typeof o.link!=="string"||!/^https:\/\//i.test(o.link)||/브로콜리|해외직구|구매대행/.test(o.name)||((o.key==="tuna")&&!Number.isInteger(o.qty)))return false;seen.add(o.id);return true});
}
function fresh(o,now=Date.now()){const t=Date.parse(o.checkedAt);return Number.isFinite(t)&&t<=now+60000&&now-t<=86400000}
function rankOffers(need,offers,items,now=Date.now()){
 return need.map(n=>({key:n.key,qty:n.qty,status:n.status,options:offers.filter(o=>o.key===n.key).map(o=>({...o,count:Math.ceil(n.qty/o.qty),unitPrice:o.price/o.qty*(items[n.key].unit==="g"?100:1),current:fresh(o,now)})).filter(o=>o.count>0&&o.count<=20).sort((a,b)=>Number(b.current)-Number(a.current)||a.unitPrice-b.unitPrice||a.count*a.price-b.count*b.price).slice(0,3)}));
}
if(typeof document==='undefined'){module.exports={validOffers,fresh,rankOffers};}else{(function shopAssist(){
 let offers=[],feedStatus="idle",feedError="",showAll=false,lastLoad=0,feedMeta={};const originalRender=render;
 const esc=h;
 const getNeeds=()=>E.needs(getWeek(),state.stock).need.filter(x=>x.status!=="수량 확인"&&selection[x.key]!==false);
 function initialCard(){
   if(!state.history.length&&!state.purchases.length&&!Object.values(state.stock).some(v=>v.qty!==null||v.certainty==="보유·수량 미확인")){
     return '<section class="card stack"><h2>기존 내 기록 한 번에 가져오기</h2><p class="muted">백업 JSON에 저장된 개인 식사·재고·건강·설정을 이 기기에만 복원합니다. 공개 앱의 기본 데이터와 분리됩니다.</p>'+btn("개인 기록 가져오기","import","","primary")+'</section>';
   }return "";
 }
 function card(){
  const needs=getNeeds(),groups=rankOffers(needs,offers,D.items),matched=groups.filter(g=>g.options.length),freshCount=offers.filter(o=>fresh(o)).length;
  const display=showAll?matched:matched.slice(0,6);
  const listing=display.map(g=>'<div class="stockitem" style="display:block"><b>'+esc(D.items[g.key].name)+'</b> <small>필요 '+fmt(g.qty)+esc(D.items[g.key].unit)+'</small>'+g.options.map(o=>'<div style="border-top:1px solid #dfe5db;padding:12px 0"><div><b>'+esc(o.name)+'</b><small> · '+esc(o.store)+'</small></div><div class="row wrap"><b>'+won(o.price)+'</b><span>'+fmt(o.qty)+esc(o.unit)+' · '+(o.unit==="g"?"100g당 ":"단위당 ")+won(Math.round(o.unitPrice))+'</span></div><small>'+esc(o.unitEstimated?"포장 "+fmt(o.packQty)+o.packUnit+" · 조리 단위 환산 추정 · ":"")+esc(o.shippingNote||"배송조건 미확인")+' · '+esc(o.sourceDate||o.checkedAt||"가격 확인일 미확인")+'</small><div>'+tag(o.current?"24시간 내 검색 응답 · 판매가/배송 미확정":"과거 참고가 · 재확인 필요","warn")+(Number.isFinite(o.rating)?" "+esc("평점 "+o.rating+" · 후기 "+fmt(o.reviews??0)+"건"):"")+'</div><div class="toolbar">'+aLink(o.linkKind||"상품 열기",o.link)+'<button class="btn small" type="button" data-shop-auto="prefill" data-offer="'+esc(o.id)+'">확인 후 견적 등록</button></div></div>').join("")+'</div>').join("");
  return '<section id="shop-assist-card" class="card stack"><div class="sectionhead"><div><h2>상품 후보 자동 매칭</h2><p class="muted">재고 부족량에 맞춰 등록된 상품 정보를 자동 조회하고 단가를 계산합니다.</p></div></div><div class="toolbar"><button class="btn primary" type="button" data-shop-auto="load">'+(feedStatus==="loading"?"조회 중…":"최신 상품 검색 자료 불러오기")+'</button><button class="btn" type="button" data-shop-auto="partial">확인 완료 품목만 조합</button></div><div class="grid3">'+metric("매칭 품목",matched.length+" / "+needs.length,"선택한 필요 재료")+metric("가격 자료",offers.length+"건","현재 자료 "+freshCount+"건")+metric("배송비 목표","0원","검증된 견적만 계산")+'</div><div class="callout">'+(feedStatus==="error"?esc(feedError):freshCount>0?"최근 검색 자료를 불러왔습니다. 옵션·판매 상태·회원 조건·배송지 기준 무료배송을 확인해야 최종 계산에 포함됩니다.":feedMeta.lastAttemptDay?"최신 확인 가능 상품이 없거나 공급원 갱신에 실패했습니다. 오래된 결과는 참고용입니다.":"상품 검색 공급원 인증 설정 대기 중입니다. 과거 검색 자료는 현재 가격으로 간주하지 않습니다.")+' 실제 쇼핑몰 장바구니 담기/결제는 아직 지원하지 않습니다.</div>'+(feedMeta.lastAttemptDay?'<small>공급원: '+esc(feedMeta.provider||'상품 피드')+' · 최근 수집 시도 '+esc(feedMeta.lastAttemptDay)+' · 성공 '+fmt(feedMeta.successfulQueries??0)+' / '+fmt(feedMeta.attemptedQueries??0)+'회</small>':'<small>서버 인증키 연결 시 자동 갱신 · 1일 최대 12회 검색</small>')+(feedStatus==="ready"?(listing||'<p class="muted">이번 식단에 일치하는 등록 후보가 아직 없습니다.</p>'):'')+(matched.length>6?'<button class="btn" type="button" data-shop-auto="more">'+(showAll?"접기":"나머지 "+(matched.length-6)+"종 보기")+'</button>':'')+'</section>';
 }
 function enhance(){const screen=document.querySelector("#screen");if(!screen)return; if(page==="home"||page==="stock"||page==="shop"){const s=screen.querySelector(".stack");const c=initialCard();if(s&&c)s.insertAdjacentHTML("afterbegin",c)}if(page==="shop"){const s=screen.querySelector(".stack");if(s){s.insertAdjacentHTML("afterbegin",card());if(feedStatus==="idle")setTimeout(load,0)}}}
 render=function(){originalRender();enhance()};
 async function load(){if(feedStatus==="loading")return;feedStatus="loading";if(page==="shop")render();try{let x;for(const url of ["https://raw.githubusercontent.com/rnjsdbsry2-lab/diet-app/main/public/api/shopping/offers.json","./api/shopping/offers.json"]){try{const c=new AbortController(),timer=setTimeout(()=>c.abort(),7000);try{let r=await fetch(url,{cache:"no-store",credentials:"omit",signal:c.signal});if(!r.ok)throw Error("HTTP "+r.status);const d=await r.json();if(d.schema!==1||!Array.isArray(d.offers))throw Error("format");x=d;break;}finally{clearTimeout(timer)}}catch{}}if(!x)throw Error("상품 자료 연결 실패");feedMeta=x;offers=validOffers(x.offers,D.items);lastLoad=Date.now();feedStatus="ready";}catch(e){feedStatus="error";feedError="상품 자료를 불러오지 못했습니다. 기존 확인 견적은 유지됩니다."}if(page==="shop")render()}
 document.addEventListener("click",e=>{let b=e.target.closest("[data-shop-auto]");if(!b)return;const a=b.dataset.shopAuto;
  if(a==="load")return load();
  if(a==="more"){showAll=!showAll;return render()}
  if(a==="partial"){let needs=getNeeds();let ok=needs.filter(n=>state.offers.some(o=>o.key===n.key&&o.verified===true&&o.quality===true&&o.inStock===true&&o.freeEligible===true&&fresh(o)));
    if(!ok.length)return toast("최신 가격·품질·재고·무료배송이 모두 확인된 견적이 없습니다.",true);
    let r=E.optimize(ok,state.offers,D.items);if(r.status==="ok"){r.scope="부분 구매 목록: "+ok.length+" / "+needs.length+"개 품목 · 미확인 품목 제외 · 실제 최종 배송비 확인 필요";}quoteResult=r;render();return;}
  if(a==="prefill"){let o=offers.find(x=>x.id===b.dataset.offer);if(!o)return;quoteForm(o.key);let form=document.querySelector("#quoteForm");if(!form)return;let fields={name:o.name,store:o.store,group:o.group||"",price:o.price,qty:o.qty,threshold:o.threshold??"",link:o.link,note:"공급 자료 참고: "+(o.sourceDate||o.checkedAt||"확인일 미확인")+" / "+(o.shippingNote||"배송 미확인")+" / "+(o.unitEstimated?"조리단위 환산 추정값 확인 / ":"")+"실제 상품에서 가격·옵션·배송 확인 후 체크"};
    for(const [k,v] of Object.entries(fields)){const f=form.elements.namedItem(k);if(f)f.value=String(v)}
    for(const k of ["verified","quality","inStock","freeEligible"]){form.elements.namedItem(k).checked=false}
    const d=document.createElement("div");d.className="callout";d.textContent="자동으로 입력한 값은 참고 정보입니다. 현재 페이지에서 다시 확인하고, 네 가지 검증 항목을 직접 체크해야 최적화에 포함됩니다.";form.prepend(d);
  }
 });
 window.addEventListener("online",()=>{if(page==="shop"&&Date.now()-lastLoad>300000)load()});
 enhance();
})();}
