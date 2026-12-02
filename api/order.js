// Vercel Serverless Function: POST /api/order -> Google-таблиця (номер замовлення) + Telegram
// Дані нижче генерує scripts/build.js з data/products.json — не редагуйте вручну
// Немає в наявності (генерує build.js з data/stock.json): [id, колір | '*' для всього типу]
const OUT = /*OUTDATA*/[["ud003","*"]]/*OUTEND*/;
const PRODUCTS = /*DATA*/[{"id":"ud001","code":"УД-001","price":23,"colors":["Білий","Сірий","Коричневий","Темно-коричневий","Прозорий","Бежевий 511","Чорний","Світло-сірий 305"]},{"id":"ud002","code":"УД-002","price":24,"colors":["Білий","Бежевий 508","Бежевий 511","Сірий","Прозорий","Темно-коричневий","Коричневий","Чорний"]},{"id":"ud0021","code":"УД-002.1","price":24,"colors":["Білий","Темно-коричневий","Сірий","Коричневий","Чорний"]},{"id":"ud003","code":"УД-003","price":24,"colors":["Білий","Бежевий 511","Темно-коричневий","Сірий","Коричневий","Прозорий","Чорний"]},{"id":"ud004","code":"УД-004","price":24,"colors":["Білий","Бежевий 511","Темно-коричневий","Сірий","Коричневий","Прозорий","Чорний"],"x":{"Прозорий":1}},{"id":"ud0041","code":"УД-004.1","price":24,"colors":["Білий","Коричневий","Прозорий","Сірий","Бежевий 511","Темно-коричневий"],"x":{"Прозорий":2}},{"id":"ud005","code":"УД-005","price":29,"colors":["Білий","Бежевий 511","Коричневий","Темно-коричневий","Сірий","Чорний"]},{"id":"ud006","code":"УД-006","price":23,"colors":["Білий","Бежевий 511","Темно-коричневий","Коричневий","Чорний"]},{"id":"ud009","code":"УД-009","price":23,"colors":["Білий","Бежевий 511","Коричневий","Темно-коричневий","Сірий","Чорний"]},{"id":"ud010","code":"УД-010","price":23,"colors":["Сірий"]},{"id":"up009","code":"УП-009","price":13,"colors":["Прозорий"]},{"id":"ud007","code":"УД-007","price":29,"colors":["Прозорий"]}]/*END*/;
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const hits = new Map();
const fail = (res, code, error, why) => res.status(code).json({ ok: false, error, why });

async function handle(req, res) {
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
  const sheetsUrl = process.env.SHEETS_URL, sheetsSecret = process.env.SHEETS_SECRET;
  const tgOn = !!(token && chat), sheetsOn = !!(sheetsUrl && sheetsSecret);
  if (!tgOn && !sheetsOn) { console.error('ENV missing: TELEGRAM_BOT_TOKEN/TELEGRAM_CHAT_ID або SHEETS_URL/SHEETS_SECRET'); return fail(res, 500, 'Не вдалося відправити, зателефонуйте нам', 'env'); }
  if (sheetsUrl && !sheetsSecret) console.error('SHEETS_URL задано, а SHEETS_SECRET ні: запис у таблицю вимкнено');
  const key = /^[A-Za-z0-9-]{8,80}$/.test(String(b.key || '')) ? String(b.key) : undefined; // ключ від браузера: повторна відправка не створює дубль

  // 1) таблиця: тут замовлення зберігається й отримує номер
  let number = null, saved = false, duplicate = false;
  if (sheetsOn) {
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), Number(process.env.SHEETS_TIMEOUT_MS) || 9000);
    try {
      const r = await fetch(sheetsUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: ctl.signal, redirect: 'follow',
        body: JSON.stringify({ secret: sheetsSecret, key, name, phone, email, method: pickup ? 'Самовивіз' : 'Нова пошта', delivery: pickup ? '' : delivery, comment, itemsText: plain.join('\n'), total, consent: true, consentAt: new Date().toISOString() }) });
      const j = await r.json();
      if (j && j.ok && j.number) { number = String(j.number); saved = true; duplicate = !!j.duplicate; }
      else console.error('Sheets відхилила запис:', String(j && j.error).slice(0, 120));
    } catch (e) { console.error('Sheets недоступна:', e && e.name, e && e.message); }
    finally { clearTimeout(timer); }
  }
  if (duplicate) return res.status(200).json({ ok: true, total, order: number, duplicate: true }); // це замовлення вже прийнято й сповіщено
  if (!number) number = 'T-' + now.toString(36).toUpperCase(); // запасний номер: у таблицю не потрапило

  // 2) Telegram-сповіщення
  const head = [`🛒 <b>Нове замовлення №${esc(number)}</b>`, `👤 ${esc(name)}`, `📞 ${esc(phone)}`];
  if (email) head.push(`✉️ ${esc(email)}`);
  head.push(pickup ? '🏬 Самовивіз' : `🚚 Нова пошта: ${esc(delivery)}`);
  if (comment) head.push(`💬 ${esc(comment)}`);
  const tail = ['💳 Оплата: переказ на рахунок ФОП (чекаємо оплату)'];
  if (sheetsOn) tail.push(saved ? '📄 Записано в таблицю' : '⚠️ НЕ записано в таблицю: додайте замовлення вручну');
  const text = [...head, '', ...lines, '', `<b>Разом: ${total} ₴</b> (без доставки)`, ...tail].join('\n');
  let tgOk = false;
  if (tgOn) {
    try {
      const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chat, text, parse_mode: 'HTML', disable_web_page_preview: true })
      });
      tgOk = r.ok;
      if (!r.ok) console.error('Telegram error', r.status, await r.text().catch(() => ''));
    } catch (e) { console.error('Telegram fetch failed', e && e.message); }
  }
  // замовлення прийнято, якщо збереглось у таблиці АБО дійшло в Telegram; обидва збої - помилка покупцю
  if (!saved && !tgOk) return fail(res, 502, 'Не вдалося відправити, зателефонуйте нам', tgOn ? 'telegram' : 'sheets');
  if (saved && tgOn && !tgOk) console.error(`Замовлення ${number} збережено в таблиці, але Telegram не відповів`);
  return res.status(200).json({ ok: true, total, order: number });
}

module.exports = async (req, res) => {
  try { await handle(req, res); }
  catch (e) {
    console.error('order handler crashed:', e && e.stack || e);
    if (!res.headersSent) res.status(500).json({ ok: false, error: 'Не вдалося відправити, зателефонуйте нам', why: 'crash' });
  }
};
