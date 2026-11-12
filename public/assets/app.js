(function(){
var K="shchilno_cart",d=document,$=function(i){return d.getElementById(i)},q=function(s){return[].slice.call(d.querySelectorAll(s))};
var BR=d.documentElement.dataset.brand||"",CUR="UAH",CAT="Ущільнювачі для дверей";
function ev(n,p){try{if(window.gtag)gtag("event",n,p)}catch(e){}}
function it(o){return{item_id:o.v||o.id,item_name:o.n,item_brand:BR,item_category:CAT,item_variant:o.c||undefined,price:o.u,quantity:o.m||1}}
function val(a){return a.reduce(function(s,i){return s+i.price*i.quantity},0)}
function ld(){try{return JSON.parse(localStorage.getItem(K))||[]}catch(e){return[]}}
function sv(c){try{localStorage.setItem(K,JSON.stringify(c))}catch(e){}bd()}
function bd(){var n=ld().length,e=$("cc");if(e){e.textContent=n||"";e.style.display=n?"inline-grid":"none"}}
function uah(n){return n+" ₴"}
bd();
// Cookie / Consent Mode (є лише коли підключено GA4)
var cb=$("cbn");
if(cb){var st;try{st=localStorage.getItem("shchilno_consent")}catch(e){}
 if(!st)cb.hidden=false;
 var setc=function(v){try{localStorage.setItem("shchilno_consent",v)}catch(e){}cb.hidden=true;if(window.gtag){var s=v==="yes"?"granted":"denied";gtag("consent","update",{analytics_storage:s,ad_storage:s,ad_user_data:s,ad_personalization:s})}};
 $("cby").onclick=function(){setc("yes")};$("cbo").onclick=function(){setc("no")};
 var cs=$("cbs");if(cs)cs.onclick=function(e){e.preventDefault();try{localStorage.removeItem("shchilno_consent")}catch(x){}cb.hidden=false}}
// Галерея
q(".th").forEach(function(b){b.onclick=function(){$("gm").src=b.dataset.s;q(".th").forEach(function(o){o.setAttribute("aria-pressed",o===b)})}});
// Списки товарів: view_item_list / select_item
q(".grid[data-list]").forEach(function(g){
 var items=[].slice.call(g.querySelectorAll("a.card[data-vid]")).map(function(a,i){return{item_id:a.dataset.vid,item_name:a.dataset.n,item_brand:BR,item_category:CAT,price:+a.dataset.p,index:i,item_list_id:g.dataset.list,item_list_name:g.dataset.name}});
 if(items.length)ev("view_item_list",{item_list_id:g.dataset.list,item_list_name:g.dataset.name,items:items});
 g.onclick=function(e){var a=e.target.closest("a.card[data-vid]");if(!a)return;var k=items.filter(function(x){return x.item_id===a.dataset.vid})[0];if(k)ev("select_item",{item_list_id:g.dataset.list,item_list_name:g.dataset.name,items:[k]})}});
// Сторінка товару: view_item, add_to_cart
var pd=$("pd");
if(pd){var u=+pd.dataset.price,col=pd.dataset.c||"",mi=$("mi"),base={id:pd.dataset.id,v:pd.dataset.vid,c:col,n:pd.dataset.n,u:u};
 var mv=function(){return Math.max(1,Math.min(500,+mi.value||1))};
 var up=function(){$("sum").textContent="Разом: "+uah(u*mv())};
 $("mn").onclick=function(){mi.value=Math.max(1,mv()-1);up()};$("pl").onclick=function(){mi.value=mv()+1;up()};mi.oninput=up;
 ev("view_item",{currency:CUR,value:u,items:[it(Object.assign({m:1},base))]});
 $("add").onclick=function(){if(pd.dataset.na)return;var c=ld(),m=mv(),f=c.filter(function(i){return i.id===base.id&&i.c===col})[0];
  if(f){f.m=Math.min(500,f.m+m);f.v=base.v}else c.push(Object.assign({m:m},base));sv(c);
  ev("add_to_cart",{currency:CUR,value:u*m,items:[it(Object.assign({},base,{m:m}))]});
  $("ok").innerHTML='Додано ✓ <a href="/cart">Перейти до кошика</a>'};
 up()}
// Калькулятор
if($("nd")){var cf=function(){var n=Math.max(1,+$("nd").value||1),o=$("np").selectedOptions[0],m=n*5;$("cr").innerHTML="Потрібно приблизно <b>"+m+" м</b> · орієнтовно <b>"+uah(m*o.dataset.p)+"</b>"};$("nd").oninput=$("np").onchange=cf;cf()}
// Кошик: view_cart, remove_from_cart, begin_checkout, add_shipping_info, add_payment_info
var cp=$("cart");
if(cp){var first=true;var draw=function(){var c=ld(),t=0;
 if(!c.length){cp.innerHTML='<p>Кошик порожній.</p><a class="btn" href="/#catalog">До каталогу</a>';$("ord").hidden=true;return}
 $("ord").hidden=false;
 cp.innerHTML=c.map(function(i,k){t+=i.u*i.m;return '<div class="ci"><div><b>'+i.n+'</b><div class="tag">'+(i.c||"колір уточнюється")+" · "+uah(i.u)+'/м</div></div><div class="row"><div class="st"><button data-a="-" data-k="'+k+'" aria-label="Менше">−</button><input value="'+i.m+'" readonly aria-label="Метрів"><button data-a="+" data-k="'+k+'" aria-label="Більше">+</button></div><button class="x" data-a="x" data-k="'+k+'" aria-label="Видалити">✕</button></div></div>'}).join("")+'<p class="pr" style="margin-top:12px"><span>Разом за товар</span><b>'+uah(t)+'</b></p>';
 if(first){first=false;var its=c.map(it);ev("view_cart",{currency:CUR,value:val(its),items:its})}};
 cp.onclick=function(e){var b=e.target.closest("button[data-a]");if(!b)return;var c=ld(),k=+b.dataset.k;
  if(b.dataset.a==="x"){ev("remove_from_cart",{currency:CUR,value:c[k].u*c[k].m,items:[it(c[k])]});c.splice(k,1)}else c[k].m=Math.max(1,Math.min(500,c[k].m+(b.dataset.a==="+"?1:-1)));sv(c);draw()};
 var f=$("ord"),tgl=function(){$("dw").hidden=f.elements.method.value==="pickup"};f.elements.method.onchange=tgl;tgl();
 var began=false;f.addEventListener("focusin",function(){if(began)return;began=true;var its=ld().map(it);ev("begin_checkout",{currency:CUR,value:val(its),items:its})});
 f.onsubmit=function(e){e.preventDefault();var c=ld(),btn=f.querySelector("button[type=submit]"),er=$("er");er.textContent="";
  if(!c.length)return;if(!f.elements.consent.checked){er.textContent="Підтвердіть згоду з умовами оферти";return}
  btn.disabled=true;var E=f.elements;
  fetch("/api/order",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:E.name.value,phone:E.phone.value,email:E.email.value,method:E.method.value,delivery:E.delivery.value,comment:E.comment.value,website:E.website.value,consent:E.consent.checked,items:c.map(function(i){return{id:i.id,c:i.c,m:i.m}})})})
  .then(function(r){var st=r.status;return r.json().then(function(j){j.st=st;return j},function(){return{ok:false,st:st}})}).then(function(j){
   if(j.ok){var its=c.map(it),v=val(its);
    ev("add_shipping_info",{currency:CUR,value:v,shipping_tier:E.method.value==="pickup"?"Самовивіз":"Нова пошта",items:its});
    ev("add_payment_info",{currency:CUR,value:v,payment_type:"bank_transfer",items:its});
    try{sessionStorage.setItem("shchilno_last",JSON.stringify({o:j.order,t:j.total,items:c}))}catch(x){}
    sv([]);location.href="/thanks?o="+encodeURIComponent(j.order||"")+"&t="+encodeURIComponent(j.total||"")}
   else{console.error("order failed",j);er.textContent=j.error||(j.st===404?"Сервер замовлень недоступний (/api/order). Зателефонуйте нам.":"Помилка "+(j.st||"")+", зателефонуйте нам");btn.disabled=false}})
  .catch(function(e){console.error(e);er.textContent="Немає звʼязку, спробуйте ще раз або зателефонуйте";btn.disabled=false})};
 draw()}
// Сторінка «Дякуємо»: purchase (один раз на замовлення)
if($("tn")){var p=new URLSearchParams(location.search),o=(p.get("o")||"").replace(/[^A-Z0-9]/gi,"").slice(0,12),t=(p.get("t")||"").replace(/[^0-9]/g,"").slice(0,9);
 $("tn").textContent=o||"—";$("ts").textContent=t?uah(t):"—";$("tp").textContent=o||"…";
 var last;try{last=JSON.parse(sessionStorage.getItem("shchilno_last"))}catch(e){}
 if(o&&last&&last.o===o&&last.items){var pk="shchilno_p_"+o,done;try{done=localStorage.getItem(pk)}catch(e){}
  if(!done){var its2=last.items.map(it);ev("purchase",{transaction_id:o,currency:CUR,value:+last.t||val(its2),items:its2});try{localStorage.setItem(pk,"1")}catch(e){}}}}
})();
