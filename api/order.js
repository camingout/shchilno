// Vercel Serverless Function: POST /api/order -> Telegram
const D = require('../data/products.json');
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const hits = new Map();
const fail = (res, code, error) => res.status(code).json({ ok: false, error });

module.exports = async (req, res) => {
  if (req.method !== 'POST') return fail(res, 405, 'method');
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0] || 'x';
  const now = Date.now(), arr = (hits.get(ip) || []).filter(t => now - t < 600000);
  if (arr.length >= 5) return fail(res, 429, 'Забагато спроб, спробуйте пізніше');
  arr.push(now); hits.set(ip, arr);

  let b = req.body;
  try { if (typeof b === 'string') b = JSON.parse(b); } catch (e) { b = null; }
  if (!b || typeof b !== 'object') return fail(res, 400, 'Некоректний запит');
  if (b.website) return res.status(200).json({ ok: true }); // honeypot

  const name = String(b.name || '').trim().slice(0, 80);
  const phone = String(b.phone || '').trim();
  const delivery = String(b.delivery || '').trim().slice(0, 200);
  const comment = String(b.comment || '').trim().slice(0, 500);
  if (name.length < 2) return fail(res, 400, 'Вкажіть імʼя');
  if (!/^\+?[0-9\s()\-]{9,18}$/.test(phone)) return fail(res, 400, 'Вкажіть коректний телефон');
  if (!Array.isArray(b.items) || !b.items.length || b.items.length > 30) return fail(res, 400, 'Кошик порожній');

  let total = 0; const lines = [];
  for (const it of b.items) {
    const p = D.products.find(x => x.id === it.id);
    const m = Math.floor(Number(it.m)), c = String(it.c || '');
    if (!p || !(m >= 1 && m <= 500) || (p.colors.length ? !p.colors.includes(c) : c)) return fail(res, 400, 'Некоректна позиція');
    const u = p.price + ((p.x && p.x[c]) || 0); // ціна рахується на сервері
    total += u * m;
    lines.push(`• ${esc(p.code)}${c ? ', ' + esc(c) : ''} — ${m} м × ${u} ₴ = ${u * m} ₴`);
  }

  const token = process.env.6939076613:AAH5umneKiTP4cYrqpGMZR6xaSVW0WK7wGw, chat = process.env.449236929;
  if (!token || !chat) return fail(res, 500, 'Сервер не налаштований');
  const head = [`🛒 <b>Нове замовлення №${now.toString(36).toUpperCase()}</b>`, `👤 ${esc(name)}`, `📞 ${esc(phone)}`];
  if (delivery) head.push(`📍 ${esc(delivery)}`);
  if (comment) head.push(`💬 ${esc(comment)}`);
  const text = [...head, '', ...lines, '', `<b>Разом: ${total} ₴</b> (без доставки)`].join('\n');

  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chat, text, parse_mode: 'HTML', disable_web_page_preview: true })
    });
    if (!r.ok) return fail(res, 502, 'Не вдалося відправити, зателефонуйте нам');
    return res.status(200).json({ ok: true, total });
  } catch (e) {
    return fail(res, 502, 'Не вдалося відправити, зателефонуйте нам');
  }
};
