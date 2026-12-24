// Vercel Serverless Function: POST /api/order -> Google-таблиця (номер замовлення) + Telegram
// Дані нижче генерує scripts/build.js з data/products.json — не редагуйте вручну
// Немає в наявності (генерує build.js з data/stock.json): [id, колір | '*' для всього типу]
const OUT = /*OUTDATA*/[["ud003","*"]]/*OUTEND*/;
const PRODUCTS = /*DATA*/[{"id":"ud001","code":"УД-001","price":23,"colors":["Білий","Сірий","Коричневий","Темно-коричневий","Прозорий","Бежевий 511","Чорний","Світло-сірий 305"]},{"id":"ud002","code":"УД-002","price":24,"colors":["Білий","Бежевий 508","Бежевий 511","Сірий","Прозорий","Темно-коричневий","Коричневий","Чорний"]},{"id":"ud0021","code":"УД-002.1","price":24,"colors":["Білий","Темно-коричневий","Сірий","Коричневий","Чорний"]},{"id":"ud003","code":"УД-003","price":24,"colors":["Білий","Бежевий 511","Темно-коричневий","Сірий","Коричневий","Прозорий","Чорний"]},{"id":"ud004","code":"УД-004","price":24,"colors":["Білий","Бежевий 511","Темно-коричневий","Сірий","Коричневий","Прозорий","Чорний"],"x":{"Прозорий":1}},{"id":"ud0041","code":"УД-004.1","price":24,"colors":["Білий","Коричневий","Прозорий","Сірий","Бежевий 511","Темно-коричневий"],"x":{"Прозорий":2}},{"id":"ud005","code":"УД-005","price":29,"colors":["Білий","Бежевий 511","Коричневий","Темно-коричневий","Сірий","Чорний"]},{"id":"ud006","code":"УД-006","price":23,"colors":["Білий","Бежевий 511","Темно-коричневий","Коричневий","Чорний"]},{"id":"ud009","code":"УД-009","price":23,"colors":["Білий","Бежевий 511","Коричневий","Темно-коричневий","Сірий","Чорний"]},{"id":"ud010","code":"УД-010","price":23,"colors":["Сірий"]},{"id":"up009","code":"УП-009","price":13,"colors":["Прозорий"]},{"id":"ud007","code":"УД-007","price":29,"colors":["Прозорий"]}]/*END*/;
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const hits = new Map();
const envv = k => (process.env[k] || '').trim().replace(/^["']+|["']+$/g, ''); // прибирає пробіли, переноси й лапки, які легко потрапляють у змінні
const SHEETS_RE = /^https:\/\/script\.google\.com\/(a\/macros\/[^/]+\/)?macros\/s\/[^/]+\/exec$/;
function diagSheets(r, raw, url) {
  const t = String(raw).replace(/\s+/g, ' ').slice(0, 140);
  let host = '?'; try { host = new URL(r.url).host; } catch (e) {}
  let hint;
  if (!SHEETS_RE.test(url)) hint = /\/dev$/.test(url) ? 'SHEETS_URL закінчується на /dev (тестова адреса): потрібна адреса розгортання, що закінчується на /exec' : 'SHEETS_URL має бути адресою веб-застосунку виду https://script.google.com/macros/s/…/exec (не посилання на таблицю чи редактор)';
  else if (/accounts\.google\.com|ServiceLogin|Sign in|Увійти|Вхід/i.test(raw) || /accounts\.google\.com/.test(host)) hint = 'розгортання вимагає входу в Google: у Apps Script → Розгорнути → Керувати розгортаннями → Редагувати виберіть «Виконувати від імені: я» та «Доступ: усі», збережіть як нову версію';
  else if (r.status === 404) hint = 'адресу не знайдено: перевірте SHEETS_URL (розгортання могли видалити) і зробіть нове розгортання';
  else hint = 'відповідь не схожа на JSON: відкрийте SHEETS_URL у браузері, має показати {"ok":true,"service":"shchilno-orders"}; якщо там помилка скрипта, перевірте код Apps Script і зробіть нову версію розгортання';
  return `HTTP ${r.status}, хост ${host}, початок відповіді: "${t}". ${hint}`;
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
// Telegram: до 3 спроб із коротким таймаутом; 4xx (крім 429) не повторюємо, бо не допоможе; 429 поважає retry_after
async function sendTelegram(token, chat, text) {
  const base = Number(process.env.TG_RETRY_MS) || 500;
  for (let attempt = 1; attempt <= 3; attempt++) {
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), Number(process.env.TG_TIMEOUT_MS) || 6000);
    let wait = base * attempt;
    try {
      const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctl.signal,
        body: JSON.stringify({ chat_id: chat, text, parse_mode: 'HTML', disable_web_page_preview: true })
      });
      if (r.ok) return { ok: true, attempts: attempt };
      let body = ''; try { body = await r.text(); } catch (e) {}
      console.error('Telegram error', r.status, body.slice(0, 160), 'спроба', attempt);
      if (r.status >= 400 && r.status < 500 && r.status !== 429) return { ok: false, attempts: attempt, status: r.status };
      const m = /"retry_after":\s*(\d+)/.exec(body); if (r.status === 429 && m && !process.env.TG_RETRY_MS) wait = Math.min(Number(m[1]) * 1000, 4000);
    } catch (e) { console.error('Telegram fetch failed', e && e.name, e && e.message, 'спроба', attempt); }
    finally { clearTimeout(timer); }
    if (attempt < 3) await sleep(wait);
  }
  return { ok: false, attempts: 3 };
}
async function checkSheets() {
  const url = envv('SHEETS_URL'); if (!url) return { ok: false, error: 'SHEETS_URL не задано' };
  if (!SHEETS_RE.test(url)) return { ok: false, error: diagSheets({ status: 0, url }, '', url) };
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), Number(process.env.SHEETS_TIMEOUT_MS) || 9000);
  try {
    const r = await fetch(url, { signal: ctl.signal, redirect: 'follow' }); const raw = await r.text(); let j = null; try { j = JSON.parse(raw); } catch (e) {}
    return j && j.ok ? { ok: true, service: j.service || null, secretSet: !!envv('SHEETS_SECRET') } : { ok: false, error: diagSheets(r, raw, url) };
  } catch (e) { return { ok: false, error: 'немає зв’язку з адресою таблиці: ' + (e && e.name) }; }
  finally { clearTimeout(timer); }
}
const fail = (res, code, error, why) => res.status(code).json({ ok: false, error, why });

async function handle(req, res) {
  if (req.method === 'GET' && new URL(req.url || '/', 'http://x').searchParams.get('check') === 'sheets') { // перевірка зв'язку з таблицею (замовлень не створює)
    const ip0 = String(req.headers['x-forwarded-for'] || '').split(',')[0] || 'x', k0 = 'chk' + ip0, t0 = Date.now(), a0 = (hits.get(k0) || []).filter(t => t0 - t < 600000);
    if (a0.length >= 10) return fail(res, 429, 'Забагато перевірок, спробуйте пізніше');
    a0.push(t0); hits.set(k0, a0);
    return res.status(200).json(await checkSheets());
  }
  if (req.method === 'GET') { // діагностика: /api/order
    return res.status(200).json({ ok: true, configured: !!(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID), sheets: !!(process.env.SHEETS_URL && process.env.SHEETS_SECRET), products: PRODUCTS.length, node: process.version });
  }
  if (req.method !== 'POST') return fail(res, 405, 'method');
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0] || 'x';
  const now = Date.now(), arr = (hits.get(ip) || []).filter(t => now - t < 600000);
  if (arr.length >= 5) return fail(res, 429, 'Забагато спроб, спробуйте пізніше');
  arr.push(now); hits.set(ip, arr);

  let b = null;
  try { b = req.body; if (typeof b === 'string') b = JSON.parse(b); } catch (e) { b = null; }
  if (!b || typeof b !== 'object') return fail(res, 400, 'Некоректний запит');
  if (b.website) return res.status(200).json({ ok: true }); // honeypot

  const name = String(b.name || '').trim().slice(0, 80);
  const phone = String(b.phone || '').trim();
  const delivery = String(b.delivery || '').trim().slice(0, 200);
  const comment = String(b.comment || '').trim().slice(0, 500);
  const email = String(b.email || '').trim().slice(0, 100);
  const pickup = b.method === 'pickup';
  if (name.length < 2) return fail(res, 400, 'Вкажіть імʼя');
  if (!/^\+?[0-9\s()\-]{9,18}$/.test(phone)) return fail(res, 400, 'Вкажіть коректний телефон');
  if (b.consent !== true) return fail(res, 400, 'Потрібна згода з умовами оферти');
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(res, 400, 'Вкажіть коректний e-mail');
  if (!pickup && delivery.length < 5) return fail(res, 400, 'Вкажіть місто та відділення Нової пошти');
  if (!Array.isArray(b.items) || !b.items.length || b.items.length > 30) return fail(res, 400, 'Кошик порожній');

  let total = 0; const lines = [], plain = [];
  for (const it of b.items) {
    const p = PRODUCTS.find(x => x.id === it.id);
    const m = Math.floor(Number(it.m)), c = String(it.c || '');
    if (!p || !(m >= 1 && m <= 500) || (p.colors.length ? !p.colors.includes(c) : c)) return fail(res, 400, 'Некоректна позиція');
    if (OUT.some(([id, oc]) => id === p.id && (oc === '*' || oc === c))) return fail(res, 400, `Немає в наявності: ${p.code}${c ? ', ' + c : ''}. Видаліть позицію з кошика або зателефонуйте нам`);
    const u = p.price + ((p.x && p.x[c]) || 0); // ціна рахується на сервері
    total += u * m;
    lines.push(`• ${esc(p.code)}${c ? ', ' + esc(c) : ''} — ${m} м × ${u} ₴ = ${u * m} ₴`);
    plain.push(`${p.code}${c ? ', ' + c : ''}: ${m} м × ${u} ₴ = ${u * m} ₴`);
  }

  const token = process.env.TELEGRAM_BOT_TOKEN, chat = process.env.TELEGRAM_CHAT_ID;
  const sheetsUrl = envv('SHEETS_URL'), sheetsSecret = envv('SHEETS_SECRET');
  const tgOn = !!(token && chat), sheetsOn = !!(sheetsUrl && sheetsSecret);
  if (!tgOn && !sheetsOn) { console.error('ENV missing: TELEGRAM_BOT_TOKEN/TELEGRAM_CHAT_ID або SHEETS_URL/SHEETS_SECRET'); return fail(res, 500, 'Не вдалося відправити, зателефонуйте нам', 'env'); }
  if (sheetsUrl && !sheetsSecret) console.error('SHEETS_URL задано, а SHEETS_SECRET ні: запис у таблицю вимкнено');
  const key = /^[A-Za-z0-9-]{8,80}$/.test(String(b.key || '')) ? String(b.key) : undefined; // ключ від браузера: повторна відправка не створює дубль

  // 1) таблиця: тут замовлення зберігається й отримує номер
  let number = null, saved = false, duplicate = false;
  if (sheetsOn && !SHEETS_RE.test(sheetsUrl)) console.error('Sheets: ' + diagSheets({ status: 0, url: sheetsUrl }, '', sheetsUrl)); // неправильна адреса: у мережу не йдемо
  else if (sheetsOn) {
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), Number(process.env.SHEETS_TIMEOUT_MS) || 15000);
    try {
      const r = await fetch(sheetsUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: ctl.signal, redirect: 'follow',
        body: JSON.stringify({ secret: sheetsSecret, key, name, phone, email, method: pickup ? 'Самовивіз' : 'Нова пошта', delivery: pickup ? '' : delivery, comment, itemsText: plain.join('\n'), total, consent: true, consentAt: new Date().toISOString() }) });
      const raw = await r.text(); let j = null; try { j = JSON.parse(raw); } catch (e) {}
      if (j && j.ok && j.number) { number = String(j.number); saved = true; duplicate = !!j.duplicate; }
      else if (!j) console.error('Sheets повернула не JSON:', diagSheets(r, raw, sheetsUrl));
      else console.error('Sheets відхилила запис:', String(j.error).slice(0, 120) + (j.error === 'forbidden' ? ' (SECRET у Vercel не збігається зі SECRET у властивостях скрипту Apps Script)' : ''));
    } catch (e) { console.error('Sheets недоступна:', e && e.name, e && e.message); }
    finally { clearTimeout(timer); }
  }
  if (!number) number = 'T-' + now.toString(36).toUpperCase(); // запасний номер: у таблицю не потрапило

  // 2) Telegram-сповіщення
  const head = [`🛒 <b>Нове замовлення №${esc(number)}</b>`, `👤 ${esc(name)}`, `📞 ${esc(phone)}`];
  if (duplicate) head.splice(1, 0, '🔁 Повторна відправка того самого замовлення (воно вже є в таблиці; якщо попереднє сповіщення не прийшло, це воно)');
  if (email) head.push(`✉️ ${esc(email)}`);
  head.push(pickup ? '🏬 Самовивіз' : `🚚 Нова пошта: ${esc(delivery)}`);
  if (comment) head.push(`💬 ${esc(comment)}`);
  const tail = ['💳 Оплата: переказ на рахунок ФОП (чекаємо оплату)'];
  if (sheetsOn) tail.push(saved ? '📄 Записано в таблицю' : `⚠️ НЕ записано в таблицю: додайте замовлення вручну${key ? ' (ключ ' + key.slice(0, 8) + ')' : ''}`);
  const text = [...head, '', ...lines, '', `<b>Разом: ${total} ₴</b> (без доставки)`, ...tail].join('\n');
  let tg = { ok: false, attempts: 0 };
  if (tgOn) tg = await sendTelegram(token, chat, text);
  const tgOk = tg.ok;
  // один рядок без персональних даних: у Vercel Logs видно, що сталося з кожним замовленням
  console.log(JSON.stringify({ ev: 'order', n: number, sheets: sheetsOn ? (saved ? 'ok' : 'fail') : 'off', dup: duplicate, tg: tgOn ? (tgOk ? 'ok' : 'fail') : 'off', tgTries: tg.attempts, ms: Date.now() - now }));
  // замовлення прийнято, якщо збереглось у таблиці АБО дійшло в Telegram; обидва збої - помилка покупцю
  if (!saved && !tgOk) return fail(res, 502, 'Не вдалося відправити, зателефонуйте нам', tgOn ? 'telegram' : 'sheets');
  if (saved && tgOn && !tgOk) console.error(`Замовлення ${number} збережено в таблиці, але Telegram не відповів (${tg.attempts} спроб)`);
  return res.status(200).json({ ok: true, total, order: number, ...(duplicate ? { duplicate: true } : {}) });
}

module.exports = async (req, res) => {
  try { await handle(req, res); }
  catch (e) {
    console.error('order handler crashed:', e && e.stack || e);
    if (!res.headersSent) res.status(500).json({ ok: false, error: 'Не вдалося відправити, зателефонуйте нам', why: 'crash' });
  }
};
