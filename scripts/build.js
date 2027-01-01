// Генерує статичний сайт у public/ з data/products.json:  node scripts/build.js
const fs = require('fs'), path = require('path');
const D = require('../data/products.json'), S = D.site, L = D.legal, P = D.products, C = D.colors, CS = D.colorSlugs;
const SITE = (process.env.SITE_URL || `https://${S.domain}`).replace(/\/$/, '');
const BRAND = process.env.FEED_BRAND || S.name;
const root = path.join(__dirname, '..'), out = path.join(root, 'public');
// Прибираємо старі згенеровані сторінки (напр. колір, якого вже немає в товарі), щоб вони не лишались на сайті
for (const f of fs.existsSync(out) ? fs.readdirSync(out) : []) if (f.endsWith('.html')) fs.unlinkSync(path.join(out, f));
fs.rmSync(path.join(out, 'product'), { recursive: true, force: true });
const w = (f, t) => { const p = path.join(out, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, t); };
const crypto = require('crypto');
const hv = f => crypto.createHash('md5').update(fs.readFileSync(path.join(out, 'assets', f))).digest('hex').slice(0, 8);
const V = { css: hv('style.css'), js: hv('app.js') }; // ?v=… скидає кеш браузера після кожної зміни файлу
const GA = /^G-[A-Z0-9]{4,}$/.test(process.env.GA_ID || '') ? process.env.GA_ID : '';
if (process.env.GA_ID && !GA) console.warn('УВАГА: GA_ID має вигляд G-XXXXXXXXXX - значення проігноровано');
const META = /^\d{8,20}$/.test(process.env.META_PIXEL_ID || '') ? process.env.META_PIXEL_ID : '';
if (process.env.META_PIXEL_ID && !META) console.warn('УВАГА: META_PIXEL_ID має бути числом (ID піксела) - значення проігноровано');
const FBTAG = META ? `<script>!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');try{if(localStorage.getItem('shchilno_consent')==='no')fbq('consent','revoke')}catch(e){}fbq('init','${META}');fbq('track','PageView');</script>` : '';
const FBVER = process.env.META_DOMAIN_VERIFY ? `<meta name="facebook-domain-verification" content="${process.env.META_DOMAIN_VERIFY.trim().replace(/["<>]/g, '')}">` : '';
const EEA = ['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'IS', 'LI', 'NO', 'GB', 'CH'];
const GATAG = GA ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${GA}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',region:${JSON.stringify(EEA)}});gtag('consent','default',{ad_storage:'granted',ad_user_data:'granted',ad_personalization:'granted',analytics_storage:'granted'});try{var c=localStorage.getItem('shchilno_consent');if(c){var s=c==='yes'?'granted':'denied';gtag('consent','update',{ad_storage:s,ad_user_data:s,ad_personalization:s,analytics_storage:s})}}catch(e){}gtag('js',new Date());gtag('config','${GA}');</script>` : '';
const VER = [...new Set([process.env.GSC_VERIFY, process.env.GMC_VERIFY].flatMap(x => (x || '').split(',')).map(x => x.trim().replace(/["<>]/g, '')).filter(Boolean))].map(c => `<meta name="google-site-verification" content="${c}">`).join('');
const BANNER = (GA || META) ? `<div id="cbn" class="cookie" role="dialog" aria-label="Cookie" hidden><p>Ми використовуємо cookie для ${META ? 'статистики та реклами' : 'статистики відвідувань'}. <a href="/konfidentsiinist">Докладніше</a></p><div class="row"><button class="btn" id="cby" type="button">Добре</button><button class="btn o" id="cbo" type="button">Відхилити</button></div></div>` : '';
if (/\[.*\]/.test(L.fop)) { const m = 'у data/products.json → legal.fop лишився шаблон [ПІБ ФОП]: вкажіть ПІБ підприємця'; if (process.env.VERCEL) { console.error('ПОМИЛКА: ' + m); process.exit(1); } console.warn('УВАГА: ' + m); }
const SH = { h: 'M14 38L30 14H80V62H30ZM27 38L35 22H72V54H35ZM54 62H62V76L69 80L62 84V90L69 94L62 98H54L47 94L54 90V84L47 80L54 76Z', p: 'M18 14H80V62H18ZM26 22H72V54H26ZM54 62H62V76L69 80L62 84V90L69 94L62 98H54L47 94L54 90V84L47 80L54 76Z', d: 'M18 14H58a24 24 0 0 1 0 48H18ZM26 22H58a16 16 0 0 1 0 32H26ZM54 62H62V76L69 80L62 84V90L69 94L62 98H54L47 94L54 90V84L47 80L54 76Z', w: 'M26 14H72V62H26ZM34 22H64V54H34ZM26 14L8 22V27L26 23ZM72 14L90 22V27L72 23ZM54 62H62V76L69 80L62 84V90L69 94L62 98H54L47 94L54 90V84L47 80L54 76Z' }; // перерізи профілів
const svg = s => `<svg viewBox="0 0 100 100" aria-hidden="true"><path fill-rule="evenodd" d="${SH[s]}"/></svg>`;
const dot = c => `<span class="sw" style="background:${C[c]}" title="${c}"></span>`;
const j = o => JSON.stringify(o).replace(/</g, '\\u003c');
const low = s => s.charAt(0).toLowerCase() + s.slice(1);
// Перше речення опису, скорочене до n символів по слову (для метаопису: Google показує ~160 символів)
const brief = (t, n) => { const s = t.split(/(?<=[.!?])\s+/)[0]; if (s.length <= n) return s; const c = s.slice(0, n); return c.slice(0, c.lastIndexOf(' ')).replace(/[,;:\s]+$/, '') + '…'; };
const logo = '<svg width="40" height="40" viewBox="0 0 100 100" aria-hidden="true"><defs><clipPath id="lc"><rect width="80" height="100"/></clipPath></defs><path d="M8 96V6H92V96H80V18H20V96Z" fill="var(--la)"/><rect x="24" y="22" width="52" height="74" fill="var(--lb)"/><circle cx="80" cy="58" r="13" fill="var(--bg)" clip-path="url(#lc)"/><circle cx="80" cy="58" r="8.5" fill="var(--la)"/><circle cx="35" cy="60" r="3.4" fill="var(--la)"/></svg>';
const mark = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="20" fill="#fff"/><g transform="translate(10 10) scale(.8)"><clipPath id="c"><rect width="80" height="100"/></clipPath><path d="M8 96V6H92V96H80V18H20V96Z" fill="#233d7a"/><rect x="24" y="22" width="52" height="74" fill="#47c7f6"/><circle cx="80" cy="58" r="13" fill="#ffffff" clip-path="url(#c)"/><circle cx="80" cy="58" r="8.5" fill="#233d7a"/><circle cx="35" cy="60" r="3.4" fill="#233d7a"/></g></svg>';
const price = (p, c) => p.price + ((p.x && p.x[c]) || 0);
const variants = p => (p.colors.length ? p.colors : ['']).map((c, i) => ({ c, cs: c ? CS[c] : '', i }));
// Матеріал: p.material (за замовчуванням ПВХ) та p.materialByColor (напр. {"Прозорий": "Силікон"}) — по кольору
const matOf = (p, c) => (p.materialByColor && p.materialByColor[c]) || p.material || 'ПВХ';
const vid = (p, v) => v.cs ? `${p.slug}-${v.cs}` : p.slug;
const vurl = (p, v) => v.i === 0 ? `/product/${p.slug}` : `/product/${vid(p, v)}`; // перший колір = сторінка товару
// Наявність: data/stock.json → "out": ["ud-004" (весь тип), "ud-004-prozoryi" (один колір)]
let STOCK; try { STOCK = JSON.parse(fs.readFileSync(path.join(root, 'data', 'stock.json'), 'utf8')); } catch (e) { console.error('ПОМИЛКА: data/stock.json - ' + (e.code === 'ENOENT' ? 'файл не знайдено' : 'синтаксична помилка (перевірте коми та лапки): ' + e.message)); process.exit(1); }
const OUT = new Set((Array.isArray(STOCK.out) ? STOCK.out : []).map(x => String(x).trim()).filter(Boolean));
const soldOut = (p, v) => OUT.has(p.slug) || OUT.has(vid(p, v));
const ALLIDS = new Map(); for (const p of P) { ALLIDS.set(p.slug, `${p.code} (весь тип)`); for (const v of variants(p)) if (v.cs) ALLIDS.set(vid(p, v), `${p.code}, ${v.c}`); }
const unknown = [...OUT].filter(x => !ALLIDS.has(x));
if (unknown.length) { console.error('ПОМИЛКА: data/stock.json містить невідомі ідентифікатори: ' + unknown.join(', ') + '\nСписок дійсних - у data/stock-ids.txt'); process.exit(1); }
fs.writeFileSync(path.join(root, 'data', 'stock-ids.txt'), '# Дозволені значення для data/stock.json → "out"\n# (скопіюйте ідентифікатор ліворуч; "ud-004" вимикає весь тип, "ud-004-prozoryi" лише колір)\n' + [...ALLIDS].map(([k, v]) => `${k.padEnd(28)} ${v}`).join('\n') + '\n');
const nat = (a, b) => a.localeCompare(b, undefined, { numeric: true });
// Фото: public/assets/img/<slug>/<колір>.jpg (для кольору) та 1.jpg, 2.jpg … (загальні)
const imgsFor = (p, cs) => { let f = []; try { f = fs.readdirSync(path.join(out, 'assets', 'img', p.slug)); } catch (e) {}
  const u = n => `/assets/img/${p.slug}/${n}`;
  return { col: cs ? f.filter(n => new RegExp(`^${cs}(-\\d+)?\\.(jpe?g|png|webp)$`, 'i').test(n)).sort(nat).map(u) : [], gen: f.filter(n => /^\d+\.(jpe?g|png|webp)$/i.test(n)).sort(nat).map(u) }; };
const minP = Math.min(...P.filter(p => !p.noMinPrice).map(p => p.price)); // «від N грн/м» на головній: без товарів із noMinPrice (напр. УП-009 для скла)
// Соцмережі: data/products.json → site.social (порожнє значення = значок не показується)
const SOCIAL = [['instagram', 'Instagram', '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".6"/></svg>'], ['facebook', 'Facebook', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>']];
const soc = (cls = '') => { const l = SOCIAL.filter(([k]) => (S.social || {})[k]); return l.length ? `<div class="soc${cls ? ' ' + cls : ''}">${l.map(([k, n, ic]) => `<a href="${S.social[k]}" target="_blank" rel="noopener" aria-label="${n}">${ic}${cls ? `<span>${n}</span>` : ''}</a>`).join('')}</div>` : ''; };
const SAME = SOCIAL.map(([k]) => (S.social || {})[k]).filter(Boolean);
if (!(S.social || {}).facebook) console.warn('Підказка: додайте адресу сторінки Facebook у data/products.json → site.social.facebook, і значок зʼявиться на сайті');
const FL = [['Про нас', '/pro-nas'], ['Контакти', '/kontakty'], ['Доставка й оплата', '/dostavka-i-oplata'], ['Повернення й обмін', '/povernennya'], ['Публічна оферта', '/oferta'], ['Конфіденційність', '/konfidentsiinist']];

function page({ title, desc, url, body, ld = [], img, noindex }) {
  return `<!DOCTYPE html>
<html lang="uk" data-brand="${BRAND}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title><meta name="description" content="${desc}"><meta name="theme-color" content="#233d7a">
${noindex ? '<meta name="robots" content="noindex">' : ''}${VER}${FBVER}${GATAG}${FBTAG}
<link rel="canonical" href="${SITE}${url}"><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta property="og:type" content="website"><meta property="og:title" content="${title}"><meta property="og:description" content="${desc}"><meta property="og:url" content="${SITE}${url}"><meta property="og:locale" content="uk_UA">${img ? `<meta property="og:image" content="${SITE}${img}">` : ''}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Nunito+Sans:wght@400;500;600&family=Rubik:wght@400;500&display=swap">
<link rel="stylesheet" href="/assets/style.css?v=${V.css}">
${ld.map(o => `<script type="application/ld+json">${j(o)}</script>`).join('\n')}
</head><body>
<header><div class="w bar"><a class="logo" href="/" aria-label="${S.name} - на головну">${logo}<span><b>${S.name}</b><small>дверні ущільнювачі</small></span></a>
<nav class="m"><a href="/#catalog">Каталог</a><a href="/#calc">Калькулятор</a><a href="/dostavka-i-oplata">Доставка й оплата</a><a href="/kontakty">Контакти</a></nav>
<a class="btn o cartbtn" href="/cart" aria-label="Кошик"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.6 12.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6"/></svg><span>Кошик</span><span id="cc"></span></a></div></header>
<main>${body}</main>
<footer><div class="w"><nav class="fl" aria-label="Інформація">${FL.map(([n, u]) => `<a href="${u}">${n}</a>`).join('')}</nav>
${soc()}
<p>ФОП ${L.fop} · ${S.address}</p><p>Тел.: <a href="tel:${S.tel}">${S.phone}</a> · <a href="mailto:${S.email}">${S.email}</a></p><p>© ${new Date().getFullYear()} ${S.name} - інтернет-магазин дверних ущільнювачів.${GA || META ? ' · <a href="#" id="cbs">Налаштування cookie</a>' : ''}</p></div></footer>
${BANNER}<script src="/assets/app.js?v=${V.js}" defer></script></body></html>`;
}

const card = p => { const vs = variants(p), fv = vs.find(v => !soldOut(p, v)) || vs[0], im = imgsFor(p, fv.cs), src = im.col[0] || im.gen[0], allOut = vs.every(v => soldOut(p, v)), h0 = fv.c ? C[fv.c] : '#b9c3c0';
  const map = {}; vs.forEach(v => { if (v.c) map[v.c] = vurl(p, v); });
  return `<a class="card p${allOut ? ' sold' : ''}" href="${vurl(p, fv)}" data-vid="${vid(p, fv)}" data-n="Ущільнювач ${p.code}" data-p="${p.price}" data-h0="${h0}" data-colors='${j(map)}'>${src ? `<div class="ph has"><img src="${src}" alt="Ущільнювач ${p.code}, ${p.type}" loading="lazy"></div>` : `<div class="ph" style="--c:${h0}">${svg(p.shape)}</div>`}
<div><h3>${p.code}</h3><div class="tag">${p.type}</div></div><div class="dots">${p.colors.slice(0, 7).map(dot).join('')}${p.colors.length > 7 ? `<span class="tag">+${p.colors.length - 7}</span>` : ''}</div>
<div class="pr"><b>${p.price} ₴</b>${allOut ? '<span class="na-badge">Немає в наявності</span>' : '<span class="tag">за 1 м</span>'}</div></a>`; };


// Головна
const faq = [
  ['Який мінімальний метраж?', 'Від 1 метра. Відрізаємо рівно стільки, скільки потрібно, і відправляємо одним шматком.'],
  ['Скільки ущільнювача потрібно на одні двері?', 'На один стандартний дверний блок потрібно близько 5 м. Скористайтеся калькулятором.'],
  ['Чи підійде ущільнювач для дверей без притвору?', 'Так, ущільнювачі застосовують і для полотен з притвором (фаскою), і без нього. Головне - правильно підібрати профіль і розташування паза.'],
  ['Який ущільнювач обрати для алюмінієвого короба?', 'Профіль УД-010 із шириною полиці 8,5 мм, сірого кольору.'],
  ['Як оплатити замовлення?', 'Переказом на рахунок ФОП після підтвердження замовлення. Реквізити з’являються на сторінці підтвердження та на сторінці «Доставка й оплата».']];
const MATS = [...new Set(P.flatMap(p => variants(p).map(v => matOf(p, v.c))))];
const MATS_TXT = MATS.map(m => m === 'ПВХ' ? m : low(m)).join(' та ');
for (const p of P) { const m = (p.material || 'ПВХ').toLowerCase(); for (const [n, re] of [['ПВХ', /пвх/i], ['силікон', /силікон/i]]) if (n.toLowerCase() !== m && !(p.materialByColor && Object.values(p.materialByColor).some(x => x.toLowerCase() === n)) && re.test(p.d)) console.warn(`УВАГА: ${p.code}: material = «${p.material || 'ПВХ'}», але в описі (d) згадано «${n}» - виправте текст опису`); }
const HERO = P.find(p => p.id === 'ud001'), HV = variants(HERO), ALLC = Object.keys(C).filter(c => P.some(p => p.colors.includes(c))); // лише кольори, що є в каталозі
const HI = Math.max(0, HV.findIndex(v => !soldOut(HERO, v)));
const hbtn = (v, i) => `<button type="button" aria-pressed="${i === HI}" aria-label="${v.c}" title="${v.c}" data-h="${C[v.c]}" data-t="${HERO.code}, ${low(v.c)}" data-u="${vurl(HERO, v)}" style="background:${C[v.c]}"></button>`;
const CATALOG_ITEM_LIST = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'Каталог ущільнювачів',
  itemListOrder: 'https://schema.org/ItemListUnordered',
  numberOfItems: P.length,
  itemListElement: P.map((p, i) => {
    const vs = variants(p);
    const fv = vs.find(v => !soldOut(p, v)) || vs[0];
    const pr = price(p, fv.c);
    const na = soldOut(p, fv);
    const im = imgsFor(p, fv.cs);
    const images = im.col.length ? im.col : im.gen;
    return {
      '@type': 'ListItem',
      position: i + 1,
      item: {
        '@type': 'Product',
        name: `Ущільнювач ${p.code} для дверей (${p.type}${fv.c ? ', ' + fv.c : ''})`,
        url: SITE + vurl(p, fv),
        description: p.d,
        sku: vid(p, fv),
        mpn: vid(p, fv).toUpperCase(),
        brand: { '@type': 'Brand', name: BRAND },
        category: 'Фурнітура та комплектуючі > Дверна фурнітура > Ущільнювачі для дверей',
        color: fv.c || undefined,
        material: matOf(p, fv.c),
        image: images.length ? images.map(u => SITE + u) : undefined,
        offers: {
          '@type': 'Offer',
          url: SITE + vurl(p, fv),
          priceCurrency: 'UAH',
          price: String(pr),
          availability: na ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
          itemCondition: 'https://schema.org/NewCondition',
          priceValidUntil: `${new Date().getFullYear() + 1}-12-31`
        }
      }
    };
  })
};
w('index.html', page({
  title: `Ущільнювач для міжкімнатних дверей - купити від ${minP} грн/м | ${S.name}`,
  desc: `Врізні ущільнювачі для міжкімнатних дверей (матеріал: ${MATS_TXT}): ${P.length} профілів, ${ALLC.length} кольорів, від ${minP} грн/м. Замовлення від 1 метра, Нова пошта або самовивіз у Києві.`, url: '/',
  ld: [{ '@context': 'https://schema.org', '@type': 'Store', name: S.name, url: SITE, telephone: S.tel, email: S.email, address: { '@type': 'PostalAddress', streetAddress: 'вул. Марка Вовчка, 14', addressLocality: 'Київ', addressCountry: 'UA' }, areaServed: 'UA', sameAs: SAME.length ? SAME : undefined },
    CATALOG_ITEM_LIST,
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }],
  body: `<section class="hero"><div class="w"><div class="hero-card">
<div class="hero-copy"><h1>Ущільнювач для міжкімнатних дверей - від ${minP} грн/м</h1>
<p>Врізні ущільнювачі (${MATS_TXT}) для дерев’яних дверей: тихо зачиняються, не пропускають протяги, захищають коробку й полотно від ударів.</p>
<ul class="pts"><li>Від 1 метра, одним шматком</li><li>${P.length} профілів і ${ALLC.length} кольорів під паз 3–4 мм</li><li>Підберемо за фото дверної коробки</li></ul>
<div class="row"><a class="btn cy" href="#catalog">Обрати профіль</a><a class="btn ghost" href="#calc">Скільки метрів?</a></div></div>
<div class="hero-demo"><div class="demo-art" id="hd" style="--c:${C[HV[HI].c]}">${svg(HERO.shape)}</div>
<div class="demo-meta"><div><b id="hn">${HERO.code}, ${low(HV[HI].c)}</b><span>${HERO.type}, від ${HERO.price} ₴ за 1 м</span></div><a class="btn cy" id="hl" href="${vurl(HERO, HV[HI])}">Відкрити профіль</a></div>
<div class="sws" id="hsw" role="group" aria-label="Колір профілю ${HERO.code}">${HV.map(hbtn).join('')}</div></div></div></div></section>
<section id="catalog"><div class="w"><h2>Каталог ущільнювачів</h2>
<div class="chips" id="fchips" role="group" aria-label="Фільтр за кольором"><button type="button" class="chip" aria-pressed="true" data-c="">Усі кольори</button>${ALLC.map(c => `<button type="button" class="chip" aria-pressed="false" data-c="${c}" data-h="${C[c]}">${dot(c)}${c}</button>`).join('')}</div>
<div class="grid" id="cgrid" data-list="catalog" data-name="Каталог">${P.map(card).join('')}</div><p id="fnone" class="tag" hidden>Для цього кольору профілів немає.</p></div></section>
<section id="calc"><div class="w"><h2>Як замовити</h2><div class="bento">
<div class="card wide"><h3>Скільки метрів потрібно</h3><div class="calc"><label>Кількість дверей<input id="nd" type="number" min="1" value="1" inputmode="numeric"></label>
<label>Профіль<select id="np">${P.map(p => `<option value="${p.id}" data-p="${p.price}">${p.code} - ${p.type}</option>`).join('')}</select></label></div>
<p id="cr" class="res" style="margin:10px 0 0"></p><p class="tag" style="margin:0">На один стандартний дверний блок потрібно близько 5 м.</p></div>
<div class="card t-navy"><h3>Від 1 метра</h3><p>Відрізаємо потрібну довжину й відправляємо одним шматком.</p></div>
<div class="card"><h3>Нова пошта або самовивіз</h3><p>Доставка у відділення по Україні. Самовивіз: ${S.address}.</p></div>
<div class="card"><h3>Оплата на рахунок ФОП</h3><p>Консультація після замовлення. Реквізити покажемо одразу після оформлення.</p></div>
<div class="card t-cy"><h3>Не знаєте, що підійде?</h3><p>Надішліть фото коробки на телеграм або вайбер <a href="tel:${S.tel}">${S.phone}</a>, і ми підберемо профіль та колір.</p></div></div></div></section>
<section id="pick"><div class="w"><h2>Як підібрати ущільнювач</h2><p>Ущільнювач кріпиться ніжкою в паз коробки, який вибирають фрезою 3 або 4 мм. Перед замовленням виміряйте:</p>
<ol class="steps"><li><b>Ширина площадки притвору</b><br>зазвичай 10–12 мм;</li><li><b>Глибина притвору</b><br>від неї залежить висота профілю;</li><li><b>Ширина паза</b><br>3 або 4 мм;</li><li><b>Розташування паза</b><br>по центру, зі зміщенням або в торці притвору.</li></ol></div></section>
<section id="faq"><div class="w"><h2>Часті запитання</h2>${faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></section>`
}));

// Сторінки товарів: окрема сторінка (і URL) на кожен колір
const ret = { '@type': 'MerchantReturnPolicy', applicableCountry: 'UA', returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow', merchantReturnDays: L.returnDays, returnMethod: 'https://schema.org/ReturnByMail', merchantReturnLink: SITE + '/povernennya' };
let nPages = 0;
for (const p of P) for (const v of variants(p)) {
  const url = vurl(p, v), pr = price(p, v.c), vs = variants(p), im = imgsFor(p, v.cs), imgs = im.col.concat(im.gen), lc = v.c ? low(v.c) : '';
  const rel = P.filter(x => x.id !== p.id).slice(0, 3), alt = `Ущільнювач ${p.code}${lc ? ', ' + lc : ''}, ${p.type}`;
  const na = soldOut(p, v);
  const spec = [['Модель', p.code], ['Тип профілю', p.type], v.c && ['Колір', v.c], p.shelf && ['Ширина полиці', p.shelf], ['Матеріал', matOf(p, v.c)], ['Кріплення', p.mount || 'Ніжкою в паз 4 мм'], ['Мінімальне замовлення', '1 м']].filter(Boolean);
  const gal = imgs.length ? `<div class="ph big has" id="ph"><img id="gm" src="${imgs[0]}" alt="${alt}"></div>` + (imgs.length > 1 ? `<div class="ths">${imgs.map((u, i) => `<button type="button" class="th" aria-pressed="${i === 0}" data-s="${u}" aria-label="Фото ${i + 1}"><img src="${u}" alt="" loading="lazy"></button>`).join('')}</div>` : '') : `<div class="ph big" id="ph" style="--c:${v.c ? C[v.c] : '#b9c3c0'}">${svg(p.shape)}</div>`;
  w(`${url.slice(1)}.html`, page({
    title: `Ущільнювач ${p.code}${lc ? ' ' + lc : ''} для міжкімнатних дверей - ${pr} грн/м`, url, img: imgs[0],
    desc: `Ущільнювач ${p.code}${lc ? ', ' + lc : ''}: ${pr} грн за 1 м, від 1 м, доставка Новою поштою. ${brief(p.d, 80)}`,
    ld: [{ '@context': 'https://schema.org', '@type': 'Product', name: `Ущільнювач ${p.code} для дверей (${p.type}${lc ? ', ' + lc : ''})`, description: p.d, sku: vid(p, v), mpn: vid(p, v).toUpperCase(), brand: { '@type': 'Brand', name: BRAND }, category: 'Фурнітура та комплектуючі > Дверна фурнітура > Ущільнювачі для дверей', color: v.c || undefined, material: matOf(p, v.c), image: imgs.length ? imgs.map(u => SITE + u) : undefined,
      offers: { '@type': 'Offer', url: SITE + url, priceCurrency: 'UAH', price: String(pr), availability: na ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock', itemCondition: 'https://schema.org/NewCondition', priceValidUntil: `${new Date().getFullYear() + 1}-12-31`, hasMerchantReturnPolicy: ret } },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Головна', '/'], ['Ущільнювачі', '/#catalog'], [p.code, url]].map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: SITE + u })) }],
    body: `<div class="w"><div class="bc"><a href="/">Головна</a> › <a href="/#catalog">Ущільнювачі</a> › ${p.code}${lc ? ', ' + lc : ''}</div>
<div class="pg"><div class="gal">${gal}</div>
<div id="pd" class="buy" data-id="${p.id}" data-vid="${vid(p, v)}"${na ? ' data-na="1"' : ''} data-n="Ущільнювач ${p.code}" data-price="${pr}" data-c="${v.c}">
<h1>Ущільнювач ${p.code} для дверей - ${p.type}${lc ? ', ' + lc : ''}</h1>
<div class="pr"><b id="pp">${pr} ₴</b><span class="tag">за 1 м</span></div>
${p.colors.length ? `<p class="lab">Колір: <b>${v.c}</b></p><div class="sws" role="group" aria-label="Колір">${vs.map(x => `<a href="${vurl(p, x)}"${x.i === v.i ? ' aria-current="page"' : ''}${soldOut(p, x) ? ' class="na"' : ''} aria-label="${x.c}${soldOut(p, x) ? ' (немає в наявності)' : ''}" title="${x.c}${soldOut(p, x) ? ' - немає в наявності' : ''}" style="background:${C[x.c]}"></a>`).join('')}</div>` : '<p class="tag">Колір уточнюйте при замовленні.</p>'}
<div${na ? ' hidden' : ''}><p class="lab">Скільки метрів</p>
<div class="row"><div class="st"><button type="button" id="mn" aria-label="Менше">−</button><input id="mi" type="number" min="1" max="500" value="5" inputmode="numeric" aria-label="Метрів"><button type="button" id="pl" aria-label="Більше">+</button></div><div class="qk">${[1, 5, 10, 20].map(n => `<button type="button" class="chip" data-m="${n}" aria-pressed="false">${n} м</button>`).join('')}</div></div>
<p class="tag" style="margin:8px 0 0">На один дверний блок потрібно близько 5 м.</p></div>
${na ? `<p class="na-badge" style="margin:14px 0 4px">Немає в наявності</p><p class="tag" style="margin:0">Цього ${v.c ? 'кольору' : 'ущільнювача'} зараз немає. ${v.c ? 'Оберіть інший колір або зателефонуйте' : 'Зателефонуйте'}: <a href="tel:${S.tel}">${S.phone}</a>.</p>` : ''}
<div class="cta"><div${na ? ' hidden' : ''}><span class="tag">Разом</span><b id="sum"></b></div><button class="btn" id="add" type="button"${na ? ' disabled' : ''}>${na ? 'Немає в наявності' : 'До кошика'}</button></div>
<p id="ok" class="ok" style="margin:10px 0 0"></p>
<ul class="pts" style="margin-top:16px"><li>Нова пошта по Україні або самовивіз у Києві</li><li>Оплата переказом на рахунок ФОП</li><li>Повернення й обмін за законом</li></ul></div></div>
<section style="padding-top:8px"><h2>Опис</h2><p>${p.d}</p><div class="card"><table>${spec.map(([a, b]) => `<tr><th scope="row">${a}</th><td>${b}</td></tr>`).join('')}</table></div></section>
<section style="padding-top:8px"><h2>Доставка, оплата, повернення</h2><p>Доставка Новою поштою або самовивіз у Києві. Оплата переказом на рахунок ФОП. Повернення й обмін - за законом, див. <a href="/dostavka-i-oplata">«Доставка й оплата»</a> та <a href="/povernennya">«Повернення та обмін»</a>. Не впевнені в профілі? Надішліть фото коробки на <a href="mailto:${S.email}">${S.email}</a> або зателефонуйте: <a href="tel:${S.tel}">${S.phone}</a>.</p></section>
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
<p class="tag" style="margin:0">Оплата - переказом на рахунок ФОП після підтвердження замовлення; реквізити та номер замовлення з’являться на наступній сторінці. Доставка Новою поштою - за тарифами перевізника, сплачується при отриманні.</p>
<label class="chk"><input type="checkbox" name="consent"><span>Погоджуюсь з <a href="/oferta" target="_blank">публічною офертою</a> та <a href="/konfidentsiinist" target="_blank">політикою конфіденційності</a></span></label>
<p id="er" class="err" role="alert"></p><button class="btn" type="submit">Відправити замовлення</button></form></div></section></div>` }));

// Службові сторінки
const SP = require('./pages.js')({ S, L, SITE, GA: !!GA, META: !!META, SOC: soc('lab') });
for (const s of SP) w(`${s.slug}.html`, page({ title: s.title, desc: s.desc, url: '/' + s.slug, body: s.body, noindex: s.noindex }));

// SEO, фавікон, фід
const urls = ['/', ...P.flatMap(p => variants(p).filter(v => !soldOut(p, v)).map(v => vurl(p, v))), // у sitemap лише сторінки, що є в наявності (сторінки відсутніх лишаються на сайті)
   ...SP.filter(s => !s.noindex).map(s => '/' + s.slug)];
w('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${SITE}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
w('robots.txt', `User-agent: *\nAllow: /\nDisallow: /cart\nDisallow: /thanks\nDisallow: /api/\nSitemap: ${SITE}/sitemap.xml\n`);
w('favicon.svg', mark); w('logo.svg', mark);
const feed = require('./feed.js')({ P, S, SITE, variants, vid, vurl, price, imgsFor, brand: BRAND, out, soldOut, matOf });
// Вбудовуємо мінімальні дані товарів у api/order.js (функція не залежить від зовнішніх файлів)
const apiFile = path.join(__dirname, '..', 'api', 'order.js');
const slim = P.map(({ id, code, price, colors, x }) => ({ id, code, price, colors, ...(x ? { x } : {}) }));
const outList = P.flatMap(p => OUT.has(p.slug) ? [[p.id, '*']] : variants(p).filter(v => OUT.has(vid(p, v))).map(v => [p.id, v.c]));
fs.writeFileSync(apiFile, fs.readFileSync(apiFile, 'utf8').replace(/\/\*DATA\*\/[\s\S]*?\/\*END\*\//, () => '/*DATA*/' + JSON.stringify(slim) + '/*END*/').replace(/\/\*OUTDATA\*\/[\s\S]*?\/\*OUTEND\*\//, () => '/*OUTDATA*/' + JSON.stringify(outList) + '/*OUTEND*/'));
console.log(`Сторінок: ${urls.length + 2} (товарів із кольорами: ${nPages}) → ${out}`);
console.log(`Фід: ${feed.count} позицій; бракує фото для ${feed.missing.length}`);
console.log(`Немає в наявності: ${P.reduce((n, p) => n + variants(p).filter(v => soldOut(p, v)).length, 0)} позицій (data/stock.json)`);
