// Генерує статичні сторінки в public/ з data/products.json:  node scripts/build.js
const fs = require('fs'), path = require('path');
const D = require('../data/products.json'), S = D.site, P = D.products, C = D.colors;
const SITE = (process.env.SITE_URL || 'https://shchilno.com.ua').replace(/\/$/, '');
const out = path.join(__dirname, '..', 'public');
const w = (f, t) => { const p = path.join(out, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, t); };
const SH = { h: 'M26 50V32H12L30 8l18 24H34v18z', p: 'M24 50V30h-8V10h28v20h-8v20z', d: 'M25 50V34a14 14 0 1 1 10 0v16z', w: 'M20 50V34l-8-6 6-4 12 8 12-8 6 4-8 6v16z' };
const svg = s => `<svg viewBox="0 0 60 56" aria-hidden="true"><path d="${SH[s]}"/></svg>`;
const dot = c => `<span class="sw" style="background:${C[c]}" title="${c}"></span>`;
const j = o => JSON.stringify(o).replace(/</g, '\\u003c');
const logo = '<svg width="40" height="40" viewBox="0 0 100 100" aria-hidden="true"><defs><clipPath id="lc"><rect width="80" height="100"/></clipPath></defs><path d="M8 96V6H92V96H80V18H20V96Z" fill="var(--la)"/><rect x="24" y="22" width="52" height="74" fill="var(--lb)"/><circle cx="80" cy="58" r="13" fill="var(--bg)" clip-path="url(#lc)"/><circle cx="80" cy="58" r="8.5" fill="var(--la)"/><circle cx="35" cy="60" r="3.4" fill="var(--la)"/></svg>';
// Фото товару: файли з public/assets/img/<slug>/ (1.jpg, 2.jpg …), перше — обкладинка
const imgs = p => { try { return fs.readdirSync(path.join(out, 'assets', 'img', p.slug)).filter(f => /\.(jpe?g|png|webp)$/i.test(f)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).map(f => `/assets/img/${p.slug}/${f}`); } catch (e) { return []; } };
const alt = (p, i) => `Ущільнювач ${p.code} для дверей, ${p.type}${i ? ', фото ' + (i + 1) : ''}`;
const cover = p => { const im = imgs(p); return im.length ? `<div class="ph has"><img src="${im[0]}" alt="${alt(p, 0)}" loading="lazy"></div>` : `<div class="ph" style="--c:${p.colors[0] ? C[p.colors[0]] : '#b9c3c0'}">${svg(p.shape)}</div>`; };
const gallery = (p, c0) => { const im = imgs(p); if (!im.length) return `<div class="ph big" id="ph" style="--c:${c0 ? C[c0] : '#b9c3c0'}">${svg(p.shape)}</div>`;
  return `<div class="ph big has" id="ph"><img id="gm" src="${im[0]}" alt="${alt(p, 0)}"></div>` + (im.length > 1 ? `<div class="ths">${im.map((u, i) => `<button type="button" class="th" aria-pressed="${i === 0}" data-s="${u}" aria-label="Фото ${i + 1}"><img src="${u}" alt="" loading="lazy"></button>`).join('')}</div>` : ''); };
const minP = Math.min(...P.map(p => p.price));

function page({ title, desc, url, body, ld = [], img }) {
  return `<!DOCTYPE html>
<html lang="uk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title><meta name="description" content="${desc}"><meta name="theme-color" content="#233d7a">
<link rel="canonical" href="${SITE}${url}"><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta property="og:type" content="website"><meta property="og:title" content="${title}"><meta property="og:description" content="${desc}"><meta property="og:url" content="${SITE}${url}">${img ? `<meta property="og:image" content="${SITE}${img}">` : ''}<meta property="og:locale" content="uk_UA">
<link rel="stylesheet" href="/assets/style.css">
${ld.map(o => `<script type="application/ld+json">${j(o)}</script>`).join('\n')}
<script async src="https://www.googletagmanager.com/gtm.js?id=GTM-NQ6MFHJ4"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
</script>
<meta name="google-site-verification" content="QkXJJl1fti_Yt3cbteSL_iLfUC5ue7Y2FAFC6Y1rwcs" />
</head><body>
<header><div class="w bar"><a class="logo" href="/" aria-label="${S.name} — на головну">${logo}<span><b>${S.name}</b><small>дверні ущільнювачі</small></span></a>
<nav class="m"><a href="/#catalog">Каталог</a><a href="/#calc">Калькулятор</a><a href="/#pick">Як підібрати</a><a href="/#faq">Питання</a></nav>
<a class="btn o" href="/cart">Кошик <span id="cc"></span></a></div></header>
<main>${body}</main>
<footer><div class="w">© ${new Date().getFullYear()} ${S.name} — інтернет-магазин дверних ущільнювачів. Доставка по Україні.<br>Тел.: <a href="tel:${S.tel}">${S.phone}</a> · <a href="mailto:${S.email}">${S.email}</a> · ${S.hours}</div></footer>
<script src="/assets/app.js" defer></script></body></html>`;
}

const card = p => `<a class="card p" href="/product/${p.slug}">${cover(p)}
<div><h3>${p.code}</h3><div class="tag">${p.type}</div></div><div class="dots">${p.colors.slice(0, 6).map(dot).join('')}${p.colors.length > 6 ? `<span class="tag">+${p.colors.length - 6}</span>` : ''}</div>
<div class="pr"><b>${p.price} ₴</b><span class="tag">за 1 м</span></div></a>`;

// Головна
const faq = [
  ['Який мінімальний метраж?', 'Від 1 метра. Відрізаємо рівно стільки, скільки потрібно, і відправляємо одним шматком.'],
  ['Скільки ущільнювача потрібно на одні двері?', 'На один стандартний дверний блок потрібно близько 5 м. Скористайтеся калькулятором.'],
  ['Чи підійде ущільнювач для дверей без притвору?', 'Так, ущільнювачі застосовують і для полотен з притвором (фаскою), і без нього. Головне — правильно підібрати профіль і розташування паза.'],
  ['Який ущільнювач обрати для алюмінієвого короба?', 'Профіль УД-010 із шириною полиці 8,5 мм, сірого кольору.']];
w('index.html', page({
  title: `Ущільнювач для міжкімнатних дверей — купити від ${minP} грн/м | ${S.name}`,
  desc: `Врізні ущільнювачі для міжкімнатних дверей з ПВХ: ${P.length} профілів, 9 кольорів, від ${minP} грн/м. Замовлення від 1 метра, доставка по Україні.`, url: '/',
  ld: [{ '@context': 'https://schema.org', '@type': 'Store', name: S.name, url: SITE, telephone: S.tel, email: S.email, areaServed: 'UA' },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }],
  body: `<section><div class="w"><h1>Ущільнювач для міжкімнатних дверей — від ${minP} грн/м</h1>
<p class="tag" style="font-size:1.05rem">Врізні ПВХ-ущільнювачі для дерев’яних дверей: тихо зачиняються, не пропускають протяги, захищають коробку й полотно від ударів.</p>
<ul class="pts"><li>Замовлення від 1 метра, одним шматком</li><li>${P.length} профілів і 9 кольорів під паз 3–4 мм</li><li>Допоможемо підібрати за фото або шматком коробки</li><li>Доставка по Україні</li></ul>
<div class="row"><a class="btn" href="#catalog">Обрати ущільнювач</a><a class="btn o" href="#calc">Скільки метрів?</a></div></div></section>
<section id="calc" style="padding-top:0"><div class="w"><div class="card"><h2>Калькулятор метражу</h2><div class="grid">
<label>Кількість дверей<input id="nd" type="number" min="1" value="1" inputmode="numeric"></label>
<label>Профіль<select id="np">${P.map(p => `<option value="${p.id}" data-p="${p.price}">${p.code} — ${p.type}</option>`).join('')}</select></label>
<div id="cr" style="align-self:end"></div></div><p class="tag" style="margin:10px 0 0">На один стандартний дверний блок потрібно близько 5 м.</p></div></div></section>
<section id="catalog"><div class="w"><h2>Каталог ущільнювачів</h2><div class="grid">${P.map(card).join('')}</div></div></section>
<section id="pick"><div class="w"><h2>Як підібрати ущільнювач</h2><p>Ущільнювач кріпиться ніжкою в паз коробки, який вибирають фрезою 3 або 4 мм. Перед замовленням виміряйте:</p>
<ol class="steps"><li><b>Ширина площадки притвору</b><br>зазвичай 10–12 мм;</li><li><b>Глибина притвору</b><br>від неї залежить висота профілю;</li><li><b>Ширина паза</b><br>3 або 4 мм;</li><li><b>Розташування паза</b><br>по центру, зі зміщенням або в торці притвору.</li></ol>
<p style="margin-top:14px">Не впевнені? Надішліть фото коробки — підберемо тип і колір разом.</p></div></section>
<section id="faq"><div class="w"><h2>Часті запитання</h2>${faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></section>`
}));

// Сторінки товарів
for (const p of P) {
  const url = `/product/${p.slug}`, c0 = p.colors[0] || '', im = imgs(p);
  const rel = P.filter(x => x.id !== p.id).slice(0, 3);
  const title = `Ущільнювач ${p.code} для міжкімнатних дверей — ${p.type} | купити від ${p.price} грн/м`;
  const spec = [['Модель', p.code], ['Тип профілю', p.type], p.shelf && ['Ширина полиці', p.shelf], ['Матеріал', 'ПВХ'], ['Кріплення', 'ніжкою в паз 3–4 мм'], ['Мінімальне замовлення', '1 м'], ['Кольори', p.colors.length ? p.colors.join(', ') : 'уточнюйте']].filter(Boolean);
  w(`product/${p.slug}.html`, page({
    title, url, img: im[0], desc: `${p.d} Ціна від ${p.price} грн/м, замовлення від 1 м, доставка по Україні.`.slice(0, 300),
    ld: [{ '@context': 'https://schema.org', '@type': 'Product', name: `Ущільнювач ${p.code} для дверей (${p.type})`, description: p.d, sku: p.id, image: im.length ? im.map(u => SITE + u) : undefined, brand: { '@type': 'Brand', name: S.name }, color: p.colors.join(', ') || undefined,
      offers: { '@type': 'Offer', url: SITE + url, priceCurrency: 'UAH', price: String(p.price), availability: 'https://schema.org/InStock', priceValidUntil: `${new Date().getFullYear() + 1}-12-31` } },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Головна', '/'], ['Ущільнювачі', '/#catalog'], [p.code, url]].map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: SITE + u })) }],
    body: `<div class="w"><div class="bc"><a href="/">Головна</a> › <a href="/#catalog">Ущільнювачі</a> › ${p.code}</div>
<div class="pg"><div>${gallery(p, c0)}</div>
<div id="pd" data-id="${p.id}" data-n="Ущільнювач ${p.code}" data-price="${p.price}" data-x='${j(p.x || {})}' data-c0="${c0}">
<h1>Ущільнювач ${p.code} для дверей — ${p.type}</h1>
<div class="pr"><b id="pp">${p.price} ₴</b><span class="tag">за 1 м</span></div>
${p.colors.length ? `<p style="margin:12px 0 0" class="tag">Колір: <b id="cl" style="color:var(--fg)">${c0}</b></p><div class="sws" role="group" aria-label="Колір">${p.colors.map((c, i) => `<button type="button" aria-pressed="${i === 0}" aria-label="${c}" title="${c}" data-c="${c}" data-h="${C[c]}" style="background:${C[c]}"></button>`).join('')}</div>` : '<p class="tag">Колір уточнюйте при замовленні.</p>'}
<div class="row"><div class="st"><button type="button" id="mn" aria-label="Менше">−</button><input id="mi" type="number" min="1" max="500" value="5" inputmode="numeric" aria-label="Метрів"><button type="button" id="pl" aria-label="Більше">+</button></div><span class="tag">метрів · <span id="sum"></span></span></div>
<p class="tag" style="margin:8px 0 14px">Порада: на один дверний блок потрібно близько 5 м.</p>
<button class="btn" id="add" type="button" style="width:100%">До кошика</button><p id="ok" class="ok" style="margin-top:10px"></p></div></div>
<section style="padding-top:8px"><h2>Опис</h2><p>${p.d}</p><div class="card"><table>${spec.map(([a, b]) => `<tr><th scope="row">${a}</th><td>${b}</td></tr>`).join('')}</table></div></section>
<section style="padding-top:8px"><h2>Як перевірити, що профіль підійде</h2><p>Виміряйте ширину площадки притвору (10–12 мм), глибину притвору, ширину паза (3 або 4 мм) і його положення. Сумніваєтесь — надішліть фото коробки на <a href="mailto:${S.email}">${S.email}</a> або зателефонуйте: <a href="tel:${S.tel}">${S.phone}</a>.</p></section>
<section style="padding-top:8px"><h2>Також дивіться</h2><div class="grid">${rel.map(card).join('')}</div></section></div>`
  }));
}

// Кошик
w('cart.html', page({ title: `Кошик | ${S.name}`, desc: 'Оформлення замовлення на дверні ущільнювачі.', url: '/cart',
  body: `<div class="w"><section><h1>Кошик</h1><div class="cols"><div id="cart" class="card"></div>
<form id="ord" class="card frm" novalidate><h2>Контакти</h2>
<label>Імʼя<input name="name" required autocomplete="name"></label>
<label>Телефон<input name="phone" type="tel" required autocomplete="tel" placeholder="+380…"></label>
<label>Місто та відділення Нової пошти<input name="delivery" autocomplete="address-level2" placeholder="Київ, відділення №1"></label>
<label>Коментар<textarea name="comment" rows="3" placeholder="Розмір паза, питання"></textarea></label>
<input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
<p id="er" class="err" role="alert"></p><button class="btn" type="submit">Відправити замовлення</button>
<p class="tag" style="margin:0">Ми зателефонуємо для підтвердження. Вартість доставки — за тарифами перевізника.</p></form></div></section></div>` }));

// Вбудовуємо мінімальні дані товарів у api/order.js (функція не залежить від зовнішніх файлів)
const apiFile = path.join(__dirname, '..', 'api', 'order.js');
const slim = P.map(({ id, code, price, colors, x }) => ({ id, code, price, colors, ...(x ? { x } : {}) }));
fs.writeFileSync(apiFile, fs.readFileSync(apiFile, 'utf8').replace(/\/\*DATA\*\/[\s\S]*?\/\*END\*\//, () => '/*DATA*/' + JSON.stringify(slim) + '/*END*/'));

// SEO + фавікон
const urls = ['/', ...P.map(p => `/product/${p.slug}`)];
w('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${SITE}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
w('robots.txt', `User-agent: *\nAllow: /\nDisallow: /cart\nDisallow: /api/\nSitemap: ${SITE}/sitemap.xml\n`);
const mark = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="20" fill="#fff"/><g transform="translate(10 10) scale(.8)"><clipPath id="c"><rect width="80" height="100"/></clipPath><path d="M8 96V6H92V96H80V18H20V96Z" fill="#233d7a"/><rect x="24" y="22" width="52" height="74" fill="#47c7f6"/><circle cx="80" cy="58" r="13" fill="#ffffff" clip-path="url(#c)"/><circle cx="80" cy="58" r="8.5" fill="#233d7a"/><circle cx="35" cy="60" r="3.4" fill="#233d7a"/></g></svg>';
w('favicon.svg', mark); w('logo.svg', mark);
console.log('Згенеровано сторінок:', urls.length + 1, '→', out);
