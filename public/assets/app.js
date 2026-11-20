(function(){
var K="shchilno_cart",d=document,$=function(i){return d.getElementById(i)},q=function(s){return[].slice.call(d.querySelectorAll(s))};
var BR=d.documentElement.dataset.brand||"",CUR="UAH",CAT="Ущільнювачі для дверей";
function ev(n,p){try{if(window.gtag)gtag("event",n,p)}catch(e){}}
function fb(n,p,id){try{if(window.fbq)fbq("track",n,p,id?{eventID:id}:undefined)}catch(e){}}
function fbi(a){return{content_type:"product",content_ids:a.map(function(i){return i.item_id}),contents:a.map(function(i){return{id:i.item_id,quantity:i.quantity,item_price:i.price}}),currency:CUR,num_items:a.length}}
function it(o){return{item_id:o.v||o.id,item_name:o.n,item_brand:BR,item_category:CAT,item_variant:o.c||undefined,price:o.u,quantity:o.m||1}}
function val(a){return a.reduce(function(s,i){return s+i.price*i.quantity},0)}
function ld(){try{return JSON.parse(localStorage.getItem(K))||[]}catch(e){return[]}}
function sv(c){try{localStorage.setItem(K,JSON.stringify(c))}catch(e){}bd()}
function bd(){var n=ld().length,e=$("cc");if(e){e.textContent=n||"";e.style.display=n?"inline-grid":"none"}}
function uah(n){return n+" ₴"}
bd();

// Cookie / Consent Mode
var cb=$("cbn");
if(cb){var st;try{st=localStorage.getItem("shchilno_consent")}catch(e){}
 if(!st)cb.hidden=false;
 var setc=function(v){try{localStorage.setItem("shchilno_consent",v)}catch(e){}cb.hidden=true;if(window.fbq)fbq("consent",v==="yes"?"grant":"revoke");if(window.gtag){var s=v==="yes"?"granted":"denied";gtag("consent","update",{analytics_storage:s,ad_storage:s,ad_user_data:s,ad_personalization:s})}};
 $("cby").onclick=function(){setc("yes")};$("cbo").onclick=function(){setc("no")};
 var cs=$("cbs");if(cs)cs.onclick=function(e){e.preventDefault();try{localStorage.removeItem("shchilno_consent")}catch(x){}cb.hidden=false}}

// Галерея
q(".th").forEach(function(b){b.onclick=function(){$("gm").src=b.dataset.s;q(".th").forEach(function(o){o.setAttribute("aria-pressed",o===b)})}});

// Списки товарів: view_item_list / select_item
q(".grid[data-list]").forEach(function(g){
 var items=[].slice.call(g.querySelectorAll("a.card[data-vid]")).map(function(a,i){return{item_id:a.dataset.vid,item_name:a.dataset.n,item_brand:BR,item_category:CAT,price:+a.dataset.p,index:i,item_list_id:g.dataset.list,item_list_name:g.dataset.name}});
 if(items.length)ev("view_item_list",{item_list_id:g.dataset.list,item_list_name:g.dataset.name,items:items});
 g.onclick=function(e){var a=e.target.closest("a.card[data-vid]");if(!a)return;var k=items.filter(function(x){return x.item_id===a.dataset.vid})[0];if(k)ev("select_item",{item_list_id:g.dataset.list,item_list_name:g.dataset.name,items:[k]})}});

// Сторінка товару: view_item, add_to_cart + підтримка ?m= з калькулятора
var pd=$("pd");
if(pd){var u=+pd.dataset.price,col=pd.dataset.c||"",mi=$("mi"),base={id:pd.dataset.id,v:pd.dataset.vid,c:col,n:pd.dataset.n,u:u};
 var qm=+(new URLSearchParams(location.search).get("m")||0);
 if(qm>=1&&qm<=500)mi.value=Math.round(qm);
 var mv=function(){return Math.max(1,Math.min(500,+mi.value||1))};
 var up=function(){$("sum").textContent=uah(u*mv());q(".qk .chip").forEach(function(c){c.setAttribute("aria-pressed",+c.dataset.m===mv())})};
 $("mn").onclick=function(){mi.value=Math.max(1,mv()-1);up()};$("pl").onclick=function(){mi.value=mv()+1;up()};mi.oninput=up;q(".qk .chip").forEach(function(c){c.onclick=function(){mi.value=c.dataset.m;up()}});
 var vi=[it(Object.assign({m:1},base))];ev("view_item",{currency:CUR,value:u,items:vi});fb("ViewContent",Object.assign(fbi(vi),{value:u,content_name:base.n}));
 $("add").onclick=function(){if(pd.dataset.na)return;var c=ld(),m=mv(),f=c.filter(function(i){return i.id===base.id&&i.c===col})[0];
  if(f){f.m=Math.min(500,f.m+m);f.v=base.v}else c.push(Object.assign({m:m},base));sv(c);
  var ai=[it(Object.assign({},base,{m:m}))];ev("add_to_cart",{currency:CUR,value:u*m,items:ai});fb("AddToCart",Object.assign(fbi(ai),{value:u*m}));
  $("ok").innerHTML='Додано ✓ <a href="/cart">Перейти до кошика</a>';var ab=$("add");ab.textContent="Додано ✓";setTimeout(function(){ab.textContent="До кошика"},1800)};
 up()}

// Головна: демо-профіль у героєві
var hd=$("hd");
if(hd){var hb=q("#hsw button");hb.forEach(function(b){b.onclick=function(){hb.forEach(function(o){o.setAttribute("aria-pressed",o===b)});hd.style.setProperty("--c",b.dataset.h);$("hn").textContent=b.dataset.t;$("hl").href=b.dataset.u}})}

// Каталог: фільтр за кольором + лічильник
var fc=$("fchips");
if(fc){var cards=q("#cgrid a.card"),cm=cards.map(function(a){try{return JSON.parse(a.dataset.colors||"{}")}catch(e){return{}}}),hrefs=cards.map(function(a){return a.getAttribute("href")}),fb=q("#fchips button"),fcnt=$("fcnt");
 var setCnt=function(n,c){if(fcnt)fcnt.textContent=c?n+" із "+cards.length+" профілів":cards.length+" профілів"};
 setCnt(cards.length,"");
 fb.forEach(function(b){b.onclick=function(){var c=b.dataset.c,n=0;fb.forEach(function(o){o.setAttribute("aria-pressed",o===b)});
  cards.forEach(function(a,i){var u=c?cm[i][c]:hrefs[i];a.hidden=!u;if(u){n++;a.setAttribute("href",u);var ph=a.querySelector(".ph:not(.has)");if(ph)ph.style.setProperty("--c",c?b.dataset.h:a.dataset.h0)}});
  setCnt(n,c);$("fnone").hidden=n>0}})}

// Калькулятор із посиланням на обраний профіль
if($("nd")){var cf=function(){var n=Math.max(1,+$("nd").value||1),o=$("np").selectedOptions[0],m=n*5;$("cr").innerHTML="Потрібно приблизно <b>"+m+" м</b> · орієнтовно <b>"+uah(m*o.dataset.p)+"</b>";var cl=$("cl");if(cl&&o.dataset.u)cl.href=o.dataset.u+"?m="+m};$("nd").oninput=$("np").onchange=cf;cf()}

// Кошик: view_cart, remove_from_cart (з Undo), begin_checkout, add_shipping_info, add_payment_info
var cp=$("cart");
if(cp){var first=true,lastDel=null;var draw=function(){var c=ld(),t=0;
 if(!c.length&&!lastDel){cp.innerHTML='<p>Кошик порожній.</p><a class="btn" href="/#catalog">До каталогу</a>';$("ord").hidden=true;return}
 $("ord").hidden=!c.length;
 var undoHtml=lastDel?'<div class="undo"><span>Видалено: <b>'+lastDel.item.n+'</b> ('+lastDel.item.m+' м)</span><button type="button" data-a="undo">Повернути</button></div>':'';
 cp.innerHTML=undoHtml+c.map(function(i,k){t+=i.u*i.m;return '<div class="ci"><div><b>'+i.n+'</b><div class="tag">'+(i.c||"колір уточнюється")+" · "+uah(i.u)+'/м</div></div><div class="row"><div class="st"><button data-a="-" data-k="'+k+'" aria-label="Менше">−</button><input value="'+i.m+'" readonly aria-label="Метрів"><button data-a="+" data-k="'+k+'" aria-label="Більше">+</button></div><button class="x" data-a="x" data-k="'+k+'" aria-label="Видалити">✕</button></div></div>'}).join("")+(c.length?'<p class="pr" style="margin-top:12px"><span>Разом за товар</span><b>'+uah(t)+'</b></p>':'');
 if(first){first=false;var its=c.map(it);ev("view_cart",{currency:CUR,value:val(its),items:its})}};
 cp.onclick=function(e){var b=e.target.closest("button[data-a]");if(!b)return;var c=ld(),k=+b.dataset.k;
  if(b.dataset.a==="undo"&&lastDel){c.splice(lastDel.idx,0,lastDel.item);lastDel=null;sv(c);draw();return}
  if(b.dataset.a==="x"){lastDel={idx:k,item:c[k]};ev("remove_from_cart",{currency:CUR,value:c[k].u*c[k].m,items:[it(c[k])]});c.splice(k,1)}else{lastDel=null;c[k].m=Math.max(1,Math.min(500,c[k].m+(b.dataset.a==="+"?1:-1)))}sv(c);draw()};
 var f=$("ord"),tgl=function(){$("dw").hidden=f.elements.method.value==="pickup"};f.elements.method.onchange=tgl;tgl();
 var began=false;f.addEventListener("focusin",function(){if(began)return;began=true;var its=ld().map(it);ev("begin_checkout",{currency:CUR,value:val(its),items:its});fb("InitiateCheckout",Object.assign(fbi(its),{value:val(its)}))});
 f.onsubmit=function(e){e.preventDefault();var c=ld(),btn=f.querySelector("button[type=submit]"),er=$("er");er.textContent="";
  if(!c.length)return;if(!f.elements.consent.checked){er.textContent="Підтвердіть згоду з умовами оферти";return}
  btn.disabled=true;var E=f.elements;
  fetch("/api/order",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:E.name.value,phone:E.phone.value,email:E.email.value,method:E.method.value,delivery:E.delivery.value,comment:E.comment.value,website:E.website.value,consent:E.consent.checked,items:c.map(function(i){return{id:i.id,c:i.c,m:i.m}})})})
  .then(function(r){var st=r.status;return r.json().then(function(j){j.st=st;return j},function(){return{ok:false,st:st}})}).then(function(j){
   if(j.ok){var its=c.map(it),v=val(its);
    ev("add_shipping_info",{currency:CUR,value:v,shipping_tier:E.method.value==="pickup"?"Самовивіз":"Нова пошта",items:its});
    ev("add_payment_info",{currency:CUR,value:v,payment_type:"bank_transfer",items:its});fb("AddPaymentInfo",Object.assign(fbi(its),{value:v}));
    try{sessionStorage.setItem("shchilno_last",JSON.stringify({o:j.order,t:j.total,items:c}))}catch(x){}
    sv([]);location.href="/thanks?o="+encodeURIComponent(j.order||"")+"&t="+encodeURIComponent(j.total||"")}
   else{console.error("order failed",j);er.textContent=j.error||(j.st===404?"Сервер замовлень недоступний (/api/order). Зателефонуйте нам.":"Помилка "+(j.st||"")+", зателефонуйте нам");btn.disabled=false}})
  .catch(function(e){console.error(e);er.textContent="Немає звʼязку, спробуйте ще раз або зателефонуйте";btn.disabled=false})};
 draw()}

// Сторінка «Дякуємо»
if($("tn")){var p=new URLSearchParams(location.search),o=(p.get("o")||"").replace(/[^A-Z0-9]/gi,"").slice(0,12),t=(p.get("t")||"").replace(/[^0-9]/g,"").slice(0,9);
 $("tn").textContent=o||"—";$("ts").textContent=t?uah(t):"—";$("tp").textContent=o||"…";
 var last;try{last=JSON.parse(sessionStorage.getItem("shchilno_last"))}catch(e){}
 if(o&&last&&last.o===o&&last.items){var pk="shchilno_p_"+o,done;try{done=localStorage.getItem(pk)}catch(e){}
  if(!done){var its2=last.items.map(it);ev("purchase",{transaction_id:o,currency:CUR,value:+last.t||val(its2),items:its2});fb("Purchase",Object.assign(fbi(its2),{value:+last.t||val(its2)}),"order_"+o);try{localStorage.setItem(pk,"1")}catch(e){}}}}
})();