// Генерує статичний сайт у public/ з data/products.json:  node scripts/build.js
const fs = require('fs'), path = require('path');
const D = require('../data/products.json'), S = D.site, L = D.legal, P = D.products, C = D.colors, CS = D.colorSlugs;
const SITE = (process.env.SITE_URL || `https://${S.domain}`).replace(/\/$/, '');
const BRAND = process.env.FEED_BRAND || S.name;
const root = path.join(__dirname, '..'), out = path.join(root, 'public');
const w = (f, t) => { const p = path.join(out, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, t); };
const crypto = require('crypto');
const hv = f => crypto.createHash('md5').update(fs.readFileSync(path.join(out, 'assets', f))).digest('hex').slice(0, 8);
const V = { css: hv('style.css'), js: hv('app.js') }; // ?v=… скидає кеш браузера після кожної зміни файлу
const GA = /^G-[A-Z0-9]{4,}$/.test(process.env.GA_ID || '') ? process.env.GA_ID : '';
if (process.env.GA_ID && !GA) console.warn('УВАГА: GA_ID має вигляд G-XXXXXXXXXX — значення проігноровано');
const EEA = ['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'IS', 'LI', 'NO', 'GB', 'CH'];
const GATAG = GA ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${GA}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',region:${JSON.stringify(EEA)}});gtag('consent','default',{ad_storage:'granted',ad_user_data:'granted',ad_personalization:'granted',analytics_storage:'granted'});try{var c=localStorage.getItem('shchilno_consent');if(c){var s=c==='yes'?'granted':'denied';gtag('consent','update',{ad_storage:s,ad_user_data:s,ad_personalization:s,analytics_storage:s})}}catch(e){}gtag('js',new Date());gtag('config','${GA}');</script>` : '';
const VER = [...new Set([process.env.GSC_VERIFY, process.env.GMC_VERIFY].flatMap(x => (x || '').split(',')).map(x => x.trim().replace(/["<>]/g, '')).filter(Boolean))].map(c => `<meta name="google-site-verification" content="${c}">`).join('');
const BANNER = GA ? `<div id="cbn" class="cookie" role="dialog" aria-label="Cookie" hidden><p>Ми використовуємо cookie для статистики відвідувань. <a href="/konfidentsiinist">Докладніше</a></p><div class="row"><button class="btn" id="cby" type="button">Добре</button><button class="btn o" id="cbo" type="button">Відхилити</button></div></div>` : '';
if (/\[.*\]/.test(L.fop)) { const m = 'у data/products.json → legal.fop лишився шаблон [ПІБ ФОП]: вкажіть ПІБ підприємця'; if (process.env.VERCEL) { console.error('ПОМИЛКА: ' + m); process.exit(1); } console.warn('УВАГА: ' + m); }
const SH = { h: 'M26 50V32H12L30 8l18 24H34v18z', p: 'M24 50V30h-8V10h28v20h-8v20z', d: 'M25 50V34a14 14 0 1 1 10 0v16z', w: 'M20 50V34l-8-6 6-4 12 8 12-8 6 4-8 6v16z' };
const svg = s => `<svg viewBox="0 0 60 56" aria-hidden="true"><path d="${SH[s]}"/></svg>`;
const dot = c => `<span class="sw" style="background:${C[c]}" title="${c}"></span>`;
const j = o => JSON.stringify(o).replace(/</g, '\\u003c');
const low = s => s.charAt(0).toLowerCase() + s.slice(1);
const logo = '<svg width="40" height="40" viewBox="0 0 100 100" aria-hidden="true"><defs><clipPath id="lc"><rect width="80" height="100"/></clipPath></defs><path d="M8 96V6H92V96H80V18H20V96Z" fill="var(--la)"/><rect x="24" y="22" width="52" height="74" fill="var(--lb)"/><circle cx="80" cy="58" r="13" fill="var(--bg)" clip-path="url(#lc)"/><circle cx="80" cy="58" r="8.5" fill="var(--la)"/><circle cx="35" cy="60" r="3.4" fill="var(--la)"/></svg>';
const mark = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="20" fill="#fff"/><g transform="translate(10 10) scale(.8)"><clipPath id="c"><rect width="80" height="100"/></clipPath><path d="M8 96V6H92V96H80V18H20V96Z" fill="#233d7a"/><rect x="24" y="22" width="52" height="74" fill="#47c7f6"/><circle cx="80" cy="58" r="13" fill="#ffffff" clip-path="url(#c)"/><circle cx="80" cy="58" r="8.5" fill="#233d7a"/><circle cx="35" cy="60" r="3.4" fill="#233d7a"/></g></svg>';
const price = (p, c) => p.price + ((p.x && p.x[c]) || 0);
const variants = p => (p.colors.length ? p.colors : ['']).map((c, i) => ({ c, cs: c ? CS[c] : '', i }));
const vid = (p, v) => v.cs ? `${p.slug}-${v.cs}` : p.slug;
const vurl = (p, v) => v.i === 0 ? `/product/${p.slug}` : `/product/${vid(p, v)}`; // перший колір = сторінка товару
// Наявність: data/stock.json → "out": ["ud-004" (весь тип), "ud-004-prozoryi" (один колір)]
let STOCK; try { STOCK = JSON.parse(fs.readFileSync(path.join(root, 'data', 'stock.json'), 'utf8')); } catch (e) { console.error('ПОМИЛКА: data/stock.json — ' + (e.code === 'ENOENT' ? 'файл не знайдено' : 'синтаксична помилка (перевірте коми та лапки): ' + e.message)); process.exit(1); }
const OUT = new Set((Array.isArray(STOCK.out) ? STOCK.out : []).map(x => String(x).trim()).filter(Boolean));
const soldOut = (p, v) => OUT.has(p.slug) || OUT.has(vid(p, v));
const ALLIDS = new Map(); for (const p of P) { ALLIDS.set(p.slug, `${p.code} (весь тип)`); for (const v of variants(p)) if (v.cs) ALLIDS.set(vid(p, v), `${p.code}, ${v.c}`); }
const unknown = [...OUT].filter(x => !ALLIDS.has(x));
if (unknown.length) { console.error('ПОМИЛКА: data/stock.json містить невідомі ідентифікатори: ' + unknown.join(', ') + '\nСписок дійсних — у data/stock-ids.txt'); process.exit(1); }
fs.writeFileSync(path.join(root, 'data', 'stock-ids.txt'), '# Дозволені значення для data/stock.json → "out"\n# (скопіюйте ідентифікатор ліворуч; "ud-004" вимикає весь тип, "ud-004-prozoryi" лише колір)\n' + [...ALLIDS].map(([k, v]) => `${k.padEnd(28)} ${v}`).join('\n') + '\n');
const nat = (a, b) => a.localeCompare(b, undefined, { numeric: true });
// Фото: public/assets/img/<slug>/<колір>.jpg (для кольору) та 1.jpg, 2.jpg … (загальні)
const imgsFor = (p, cs) => { let f = []; try { f = fs.readdirSync(path.join(out, 'assets', 'img', p.slug)); } catch (e) {}
  const u = n => `/assets/img/${p.slug}/${n}`;
  return { col: cs ? f.filter(n => new RegExp(`^${cs}(-\\d+)?\\.(jpe?g|png|webp)$`, 'i').test(n)).sort(nat).map(u) : [], gen: f.filter(n => /^\d+\.(jpe?g|png|webp)$/i.test(n)).sort(nat).map(u) }; };
const minP = Math.min(...P.map(p => p.price));
const FL = [['Про нас', '/pro-nas'], ['Контакти', '/kontakty'], ['Доставка й оплата', '/dostavka-i-oplata'], ['Повернення й обмін', '/povernennya'], ['Публічна оферта', '/oferta'], ['Конфіденційність', '/konfidentsiinist']];

function page({ title, desc, url, body, ld = [], img, noindex }) {
  return `<!DOCTYPE html>
<html lang="uk" data-brand="${BRAND}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title><meta name="description" content="${desc}"><meta name="theme-color" content="#233d7a">
${noindex ? '<meta name="robots" content="noindex">' : ''}${VER}${GATAG}
<link rel="canonical" href="${SITE}${url}"><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta property="og:type" content="website"><meta property="og:title" content="${title}"><meta property="og:description" content="${desc}"><meta property="og:url" content="${SITE}${url}"><meta property="og:locale" content="uk_UA">${img ? `<meta property="og:image" content="${SITE}${img}">` : ''}
<link rel="stylesheet" href="/assets/style.css?v=${V.css}">
${ld.map(o => `<script type="application/ld+json">${j(o)}</script>`).join('\n')}
</head><body>
<header><div class="w bar"><a class="logo" href="/" aria-label="${S.name} — на головну">${logo}<span><b>${S.name}</b><small>дверні ущільнювачі</small></span></a>
<nav class="m"><a href="/#catalog">Каталог</a><a href="/#calc">Калькулятор</a><a href="/dostavka-i-oplata">Доставка й оплата</a><a href="/kontakty">Контакти</a></nav>
<a class="btn o" href="/cart">Кошик <span id="cc"></span></a></div></header>
<main>${body}</main>
<footer><div class="w"><nav class="fl" aria-label="Інформація">${FL.map(([n, u]) => `<a href="${u}">${n}</a>`).join('')}</nav>
<p>ФОП ${L.fop} · ${S.address}</p><p>Тел.: <a href="tel:${S.tel}">${S.phone}</a> · <a href="mailto:${S.email}">${S.email}</a></p><p>© ${new Date().getFullYear()} ${S.name} — інтернет-магазин дверних ущільнювачів.${GA ? ' · <a href="#" id="cbs">Налаштування cookie</a>' : ''}</p></div></footer>
${BANNER}<script src="/assets/app.js?v=${V.js}" defer></script></body></html>`;
}

const card = p => { const im = imgsFor(p, variants(p)[0].cs), src = im.col[0] || im.gen[0], allOut = variants(p).every(v => soldOut(p, v));
  return `<a class="card p${allOut ? ' sold' : ''}" href="/product/${p.slug}" data-vid="${vid(p, variants(p)[0])}" data-n="Ущільнювач ${p.code}" data-p="${p.price}">${src ? `<div class="ph has"><img src="${src}" alt="Ущільнювач ${p.code}, ${p.type}" loading="lazy"></div>` : `<div class="ph" style="--c:${p.colors[0] ? C[p.colors[0]] : '#b9c3c0'}">${svg(p.shape)}</div>`}
<div><h3>${p.code}</h3><div class="tag">${p.type}</div></div><div class="dots">${p.colors.slice(0, 6).map(dot).join('')}${p.colors.length > 6 ? `<span class="tag">+${p.colors.length - 6}</span>` : ''}</div>
<div class="pr"><b>${p.price} ₴</b>${allOut ? '<span class="na-badge">Немає в наявності</span>' : '<span class="tag">за 1 м</span>'}</div></a>`; };

// Головна
const faq = [
  ['Який мінімальний метраж?', 'Від 1 метра. Відрізаємо рівно стільки, скільки потрібно, і відправляємо одним шматком.'],
  ['Скільки ущільнювача потрібно на одні двері?', 'На один стандартний дверний блок потрібно близько 5 м. Скористайтеся калькулятором.'],
  ['Чи підійде ущільнювач для дверей без притвору?', 'Так, ущільнювачі застосовують і для полотен з притвором (фаскою), і без нього. Головне — правильно підібрати профіль і розташування паза.'],
  ['Який ущільнювач обрати для алюмінієвого короба?', 'Профіль УД-010 із шириною полиці 8,5 мм, сірого кольору.'],
  ['Як оплатити замовлення?', 'Переказом на рахунок ФОП після підтвердження замовлення. Реквізити з’являються на сторінці підтвердження та на сторінці «Доставка й оплата».']];
w('index.html', page({
  title: `Ущільнювач для міжкімнатних дверей — купити від ${minP} грн/м | ${S.name}`,
  desc: `Врізні ущільнювачі для міжкімнатних дверей з ПВХ: ${P.length} профілів, 9 кольорів, від ${minP} грн/м. Замовлення від 1 метра, Нова пошта або самовивіз у Києві.`, url: '/',
  ld: [{ '@context': 'https://schema.org', '@type': 'Store', name: S.name, url: SITE, telephone: S.tel, email: S.email, address: { '@type': 'PostalAddress', streetAddress: 'вул. Марка Вовчка, 14', addressLocality: 'Київ', addressCountry: 'UA' }, areaServed: 'UA' },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }],
  body: `<section><div class="w"><h1>Ущільнювач для міжкімнатних дверей — від ${minP} грн/м</h1>
<p class="tag" style="font-size:1.05rem">Врізні ПВХ-ущільнювачі для дерев’яних дверей: тихо зачиняються, не пропускають протяги, захищають коробку й полотно від ударів.</p>
<ul class="pts"><li>Замовлення від 1 метра, одним шматком</li><li>${P.length} профілів і 9 кольорів під паз 3–4 мм</li><li>Допоможемо підібрати за фото дверної коробки</li><li>Нова пошта по Україні або самовивіз у Києві</li></ul>
<div class="row"><a class="btn" href="#catalog">Обрати ущільнювач</a><a class="btn o" href="#calc">Скільки метрів?</a></div></div></section>
<section id="calc" style="padding-top:0"><div class="w"><div class="card"><h2>Калькулятор метражу</h2><div class="grid">
<label>Кількість дверей<input id="nd" type="number" min="1" value="1" inputmode="numeric"></label>
<label>Профіль<select id="np">${P.map(p => `<option value="${p.id}" data-p="${p.price}">${p.code} — ${p.type}</option>`).join('')}</select></label>
<div id="cr" style="align-self:end"></div></div><p class="tag" style="margin:10px 0 0">На один стандартний дверний блок потрібно близько 5 м.</p></div></div></section>
<section id="catalog"><div class="w"><h2>Каталог ущільнювачів</h2><div class="grid" data-list="catalog" data-name="Каталог">${P.map(card).join('')}</div></div></section>
<section id="pick"><div class="w"><h2>Як підібрати ущільнювач</h2><p>Ущільнювач кріпиться ніжкою в паз коробки, який вибирають фрезою 3 або 4 мм. Перед замовленням виміряйте:</p>
<ol class="steps"><li><b>Ширина площадки притвору</b><br>зазвичай 10–12 мм;</li><li><b>Глибина притвору</b><br>від неї залежить висота профілю;</li><li><b>Ширина паза</b><br>3 або 4 мм;</li><li><b>Розташування паза</b><br>по центру, зі зміщенням або в торці притвору.</li></ol>
<p style="margin-top:14px">Не впевнені? Надішліть фото коробки на <a href="mailto:${S.email}">${S.email}</a> — підберемо тип і колір разом.</p></div></section>
<section id="faq"><div class="w"><h2>Часті запитання</h2>${faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></section>`
}));

// Сторінки товарів: окрема сторінка (і URL) на кожен колір
const ret = { '@type': 'MerchantReturnPolicy', applicableCountry: 'UA', returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow', merchantReturnDays: L.returnDays, returnMethod: 'https://schema.org/ReturnByMail', merchantReturnLink: SITE + '/povernennya' };
let nPages = 0;
for (const p of P) for (const v of variants(p)) {
  const url = vurl(p, v), pr = price(p, v.c), vs = variants(p), im = imgsFor(p, v.cs), imgs = im.col.concat(im.gen), lc = v.c ? low(v.c) : '';
  const rel = P.filter(x => x.id !== p.id).slice(0, 3), alt = `Ущільнювач ${p.code}${lc ? ', ' + lc : ''}, ${p.type}`;
  const na = soldOut(p, v);
  const spec = [['Модель', p.code], ['Тип профілю', p.type], v.c && ['Колір', v.c], p.shelf && ['Ширина полиці', p.shelf], ['Матеріал', 'ПВХ'], ['Кріплення', 'ніжкою в паз 3–4 мм'], ['Мінімальне замовлення', '1 м']].filter(Boolean);
  const gal = imgs.length ? `<div class="ph big has" id="ph"><img id="gm" src="${imgs[0]}" alt="${alt}"></div>` + (imgs.length > 1 ? `<div class="ths">${imgs.map((u, i) => `<button type="button" class="th" aria-pressed="${i === 0}" data-s="${u}" aria-label="Фото ${i + 1}"><img src="${u}" alt="" loading="lazy"></button>`).join('')}</div>` : '') : `<div class="ph big" id="ph" style="--c:${v.c ? C[v.c] : '#b9c3c0'}">${svg(p.shape)}</div>`;
  w(`${url.slice(1)}.html`, page({
    title: `Ущільнювач ${p.code}${lc ? ' ' + lc : ''} для міжкімнатних дверей — ${pr} грн/м`, url, img: imgs[0],
    desc: `${p.d}${v.c ? ' Колір: ' + lc + '.' : ''} Ціна ${pr} грн за 1 м, від 1 м, Нова пошта або самовивіз.`.slice(0, 300),
    ld: [{ '@context': 'https://schema.org', '@type': 'Product', name: `Ущільнювач ${p.code} для дверей (${p.type}${lc ? ', ' + lc : ''})`, description: p.d, sku: vid(p, v), mpn: vid(p, v).toUpperCase(), brand: { '@type': 'Brand', name: BRAND }, color: v.c || undefined, material: 'ПВХ', image: imgs.length ? imgs.map(u => SITE + u) : undefined,
      offers: { '@type': 'Offer', url: SITE + url, priceCurrency: 'UAH', price: String(pr), availability: na ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock', itemCondition: 'https://schema.org/NewCondition', priceValidUntil: `${new Date().getFullYear() + 1}-12-31`, hasMerchantReturnPolicy: ret } },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Головна', '/'], ['Ущільнювачі', '/#catalog'], [p.code, url]].map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: SITE + u })) }],
    body: `<div class="w"><div class="bc"><a href="/">Головна</a> › <a href="/#catalog">Ущільнювачі</a> › ${p.code}${lc ? ', ' + lc : ''}</div>
<div class="pg"><div>${gal}</div>
<div id="pd" data-id="${p.id}" data-vid="${vid(p, v)}"${na ? ' data-na="1"' : ''} data-n="Ущільнювач ${p.code}" data-price="${pr}" data-c="${v.c}">
<h1>Ущільнювач ${p.code} для дверей — ${p.type}${lc ? ', ' + lc : ''}</h1>
<div class="pr"><b id="pp">${pr} ₴</b><span class="tag">за 1 м</span></div>
${p.colors.length ? `<p style="margin:12px 0 0" class="tag">Колір: <b style="color:var(--fg)">${v.c}</b></p><div class="sws" role="group" aria-label="Колір">${vs.map(x => `<a href="${vurl(p, x)}"${x.i === v.i ? ' aria-current="page"' : ''} ${soldOut(p, x) ? ' class="na"' : ''} aria-label="${x.c}${soldOut(p, x) ? ' (немає в наявності)' : ''}" title="${x.c}${soldOut(p, x) ? ' — немає в наявності' : ''}" style="background:${C[x.c]}"></a>`).join('')}</div>` : '<p class="tag">Колір уточнюйте при замовленні.</p>'}
<div class="row"${na ? ' hidden' : ''}><div class="st"><button type="button" id="mn" aria-label="Менше">−</button><input id="mi" type="number" min="1" max="500" value="5" inputmode="numeric" aria-label="Метрів"><button type="button" id="pl" aria-label="Більше">+</button></div><span class="tag">метрів · <span id="sum"></span></span></div>
${na ? `<p class="na-badge" style="margin:8px 0">Немає в наявності</p><p class="tag" style="margin:0 0 14px">Цього ${v.c ? 'кольору' : 'ущільнювача'} зараз немає. ${v.c ? 'Оберіть інший колір або зателефонуйте' : 'Зателефонуйте'}: <a href="tel:${S.tel}">${S.phone}</a>.</p>` : `<p class="tag" style="margin:8px 0 14px">На один дверний блок потрібно близько 5 м. В наявності. Нова пошта або самовивіз.</p>`}
<button class="btn" id="add" type="button" style="width:100%"${na ? ' disabled' : ''}>${na ? 'Немає в наявності' : 'До кошика'}</button><p id="ok" class="ok" style="margin-top:10px"></p></div></div>
<section style="padding-top:8px"><h2>Опис</h2><p>${p.d}</p><div class="card"><table>${spec.map(([a, b]) => `<tr><th scope="row">${a}</th><td>${b}</td></tr>`).join('')}</table></div></section>
<section style="padding-top:8px"><h2>Доставка, оплата, повернення</h2><p>Доставка Новою поштою або самовивіз у Києві. Оплата переказом на рахунок ФОП. Повернення й обмін — за законом, див. <a href="/dostavka-i-oplata">«Доставка й оплата»</a> та <a href="/povernennya">«Повернення та обмін»</a>. Не впевнені в профілі? Надішліть фото коробки на <a href="mailto:${S.email}">${S.email}</a> або зателефонуйте: <a href="tel:${S.tel}">${S.phone}</a>.</p></section>
<section style="padding-top:8px"><h2>Також дивіться</h2><div class="grid" data-list="related" data-name="Також дивіться">${rel.map(card).join('')}</div></section></div>`
  })); nPages++;
}

// Кошик
w('cart.html', page({ title: `Кошик | ${S.name}`, desc: 'Оформлення замовлення на дверні ущільнювачі.', url: '/cart', noindex: true,
  body: `<div class="w"><section><h1>Кошик</h1><div class="cols"><div id="cart" class="card"></div>
<form id="ord" class="card frm" novalidate><h2>Оформлення</h2>
<label>Імʼя<input name="name" required autocomplete="name"></label>
<label>Телефон<input name="phone" type="tel" required autocomplete="tel" placeholder="+380…"></label>
<label>E-mail (необовʼязково)<input name="email" type="email" autocomplete="email"></label>
<label>Отримання<select name="method"><option value="np">Нова пошта (відділення)</option><option value="pickup">Самовивіз: ${S.address}</option></select></label>
<label id="dw">Місто та відділення Нової пошти<input name="delivery" autocomplete="address-level2" placeholder="Київ, відділення №1"></label>
<label>Коментар<textarea name="comment" rows="3" placeholder="Розмір паза, питання"></textarea></label>
<input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
<p class="tag" style="margin:0">Оплата — переказом на рахунок ФОП після підтвердження замовлення; реквізити та номер замовлення з’являться на наступній сторінці. Доставка Новою поштою — за тарифами перевізника, сплачується при отриманні.</p>
<label class="chk"><input type="checkbox" name="consent"><span>Погоджуюсь з <a href="/oferta" target="_blank">публічною офертою</a> та <a href="/konfidentsiinist" target="_blank">політикою конфіденційності</a></span></label>
<p id="er" class="err" role="alert"></p><button class="btn" type="submit">Відправити замовлення</button></form></div></section></div>` }));

// Службові сторінки
const SP = require('./pages.js')({ S, L, SITE, GA: !!GA });
for (const s of SP) w(`${s.slug}.html`, page({ title: s.title, desc: s.desc, url: '/' + s.slug, body: s.body, noindex: s.noindex }));

// SEO, фавікон, фід
const urls = ['/', ...P.flatMap(p => variants(p).map(v => vurl(p, v))), ...SP.filter(s => !s.noindex).map(s => '/' + s.slug)];
w('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${SITE}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
w('robots.txt', `User-agent: *\nAllow: /\nDisallow: /cart\nDisallow: /thanks\nDisallow: /api/\nSitemap: ${SITE}/sitemap.xml\n`);
w('favicon.svg', mark); w('logo.svg', mark);
const feed = require('./feed.js')({ P, S, SITE, variants, vid, vurl, price, imgsFor, brand: BRAND, out, soldOut });
// Вбудовуємо мінімальні дані товарів у api/order.js (функція не залежить від зовнішніх файлів)
const apiFile = path.join(__dirname, '..', 'api', 'order.js');
const slim = P.map(({ id, code, price, colors, x }) => ({ id, code, price, colors, ...(x ? { x } : {}) }));
const outList = P.flatMap(p => OUT.has(p.slug) ? [[p.id, '*']] : variants(p).filter(v => OUT.has(vid(p, v))).map(v => [p.id, v.c]));
fs.writeFileSync(apiFile, fs.readFileSync(apiFile, 'utf8').replace(/\/\*DATA\*\/[\s\S]*?\/\*END\*\//, () => '/*DATA*/' + JSON.stringify(slim) + '/*END*/').replace(/\/\*OUTDATA\*\/[\s\S]*?\/\*OUTEND\*\//, () => '/*OUTDATA*/' + JSON.stringify(outList) + '/*OUTEND*/'));
console.log(`Сторінок: ${urls.length + 2} (товарів із кольорами: ${nPages}) → ${out}`);
console.log(`Фід: ${feed.count} позицій; бракує фото для ${feed.missing.length}`);
console.log(`Немає в наявності: ${P.reduce((n, p) => n + variants(p).filter(v => soldOut(p, v)).length, 0)} позицій (data/stock.json)`);
