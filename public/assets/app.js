(function(){
var K="shchilno_cart",d=document,$=function(i){return d.getElementById(i)},q=function(s){return[].slice.call(d.querySelectorAll(s))};
function ld(){try{return JSON.parse(localStorage.getItem(K))||[]}catch(e){return[]}}
function sv(c){try{localStorage.setItem(K,JSON.stringify(c))}catch(e){}bd()}
function bd(){var n=ld().length,e=$("cc");if(e){e.textContent=n||"";e.style.display=n?"inline-grid":"none"}}
function uah(n){return n+" ₴"}
bd();
// Галерея
q(".th").forEach(function(b){b.onclick=function(){$("gm").src=b.dataset.s;q(".th").forEach(function(o){o.setAttribute("aria-pressed",o===b)})}});
// Сторінка товару
var pd=$("pd");
if(pd){var base=+pd.dataset.price,x=JSON.parse(pd.dataset.x||"{}"),col=pd.dataset.c0||"",mi=$("mi");
 var unit=function(){return base+(x[col]||0)},mv=function(){return Math.max(1,Math.min(500,+mi.value||1))};
 var up=function(){$("pp").textContent=uah(unit());$("sum").textContent="Разом: "+uah(unit()*mv())};
 q(".sws button").forEach(function(b){b.onclick=function(){col=b.dataset.c;q(".sws button").forEach(function(o){o.setAttribute("aria-pressed",o===b)});$("ph").style.setProperty("--c",b.dataset.h);$("cl").textContent=col;up()}});
 $("mn").onclick=function(){mi.value=Math.max(1,mv()-1);up()};$("pl").onclick=function(){mi.value=mv()+1;up()};mi.oninput=up;
 $("add").onclick=function(){var c=ld(),m=mv(),f=c.filter(function(i){return i.id===pd.dataset.id&&i.c===col})[0];
  if(f)f.m=Math.min(500,f.m+m);else c.push({id:pd.dataset.id,c:col,m:m,n:pd.dataset.n,u:unit()});sv(c);$("ok").innerHTML='Додано ✓ <a href="/cart">Перейти до кошика</a>'};
 up()}
// Калькулятор
if($("nd")){var cf=function(){var n=Math.max(1,+$("nd").value||1),o=$("np").selectedOptions[0],m=n*5;$("cr").innerHTML="Потрібно приблизно <b>"+m+" м</b> · орієнтовно <b>"+uah(m*o.dataset.p)+"</b>"};$("nd").oninput=$("np").onchange=cf;cf()}
// Кошик
var cp=$("cart");
if(cp){var draw=function(){var c=ld(),t=0;
 if(!c.length){cp.innerHTML='<p>Кошик порожній.</p><a class="btn" href="/#catalog">До каталогу</a>';$("ord").hidden=true;return}
 $("ord").hidden=false;
 cp.innerHTML=c.map(function(i,k){t+=i.u*i.m;return '<div class="ci"><div><b>'+i.n+'</b><div class="tag">'+(i.c||"колір уточнюється")+" · "+uah(i.u)+'/м</div></div><div class="row"><div class="st"><button data-a="-" data-k="'+k+'" aria-label="Менше">−</button><input value="'+i.m+'" readonly aria-label="Метрів"><button data-a="+" data-k="'+k+'" aria-label="Більше">+</button></div><button class="x" data-a="x" data-k="'+k+'" aria-label="Видалити">✕</button></div></div>'}).join("")+'<p class="pr" style="margin-top:12px"><span>Разом (без доставки)</span><b>'+uah(t)+'</b></p>'};
 cp.onclick=function(e){var b=e.target.closest("button[data-a]");if(!b)return;var c=ld(),k=+b.dataset.k;
  if(b.dataset.a==="x")c.splice(k,1);else c[k].m=Math.max(1,Math.min(500,c[k].m+(b.dataset.a==="+"?1:-1)));sv(c);draw()};
 $("ord").onsubmit=function(e){e.preventDefault();var f=e.target,c=ld(),btn=f.querySelector("button[type=submit]"),er=$("er");er.textContent="";
  if(!c.length)return;btn.disabled=true;
  fetch("/api/order",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:f.elements.name.value,phone:f.elements.phone.value,delivery:f.elements.delivery.value,comment:f.elements.comment.value,website:f.elements.website.value,items:c.map(function(i){return{id:i.id,c:i.c,m:i.m}})})})
  .then(function(r){var st=r.status;return r.json().then(function(j){j.st=st;return j},function(){return{ok:false,st:st}})}).then(function(j){
   if(j.ok){sv([]);cp.innerHTML='<p class="ok">Дякуємо! Замовлення прийнято — ми зателефонуємо для підтвердження.</p><a class="btn" href="/">На головну</a>';f.hidden=true}
   else{console.error("order failed",j);er.textContent=j.error||(j.st===404?"Сервер замовлень недоступний (/api/order). Зателефонуйте нам.":"Помилка "+(j.st||"")+", зателефонуйте нам");btn.disabled=false}})
  .catch(function(e){console.error(e);er.textContent="Немає звʼязку, спробуйте ще раз або зателефонуйте";btn.disabled=false})};
 draw()}
})();
