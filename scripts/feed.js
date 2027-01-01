// Фід Google Merchant Center (RSS 2.0, g:) — викликається з build.js
const fs = require('fs'), path = require('path');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const tag = (n, v) => v === undefined || v === '' ? '' : `      <g:${n}>${esc(v)}</g:${n}>\n`;
module.exports = ({ P, S, SITE, variants, vid, vurl, price, imgsFor, brand, out, soldOut, matOf }) => {
  const CATEGORY = '505300'; // Hardware > Building Materials > Door Hardware (уточніть за таксономією Google)
  const items = [], missing = [], ids = new Set();
  for (const p of P) for (const v of variants(p)) {
    const id = vid(p, v); if (ids.has(id) || id.length > 50) throw new Error('Некоректний id ' + id); ids.add(id);
    const im = imgsFor(p, v.cs), first = v.cs ? im.col[0] : im.gen[0];
    const conv = `/assets/img/${p.slug}/${v.cs || '1'}.jpg`;
    if (!first) missing.push(conv);
    const extra = (v.cs ? im.col.slice(1).concat(im.gen) : im.gen.slice(1)).map(u => SITE + u);
    const lc = v.c ? v.c.charAt(0).toLowerCase() + v.c.slice(1) : '';
    items.push(`    <item>\n` + tag('id', id) +
      tag('title', `Ущільнювач ${p.code} для міжкімнатних дверей, ${p.type}${lc ? ', ' + lc : ''} (ціна за 1 м)`) +
      tag('description', `${p.d}${v.c ? ' Колір: ' + v.c + '.' : ''} Ціна вказана за 1 метр; замовлення від 1 м одним шматком.`) +
      tag('link', SITE + vurl(p, v)) + tag('image_link', SITE + (first || conv)) + extra.map(u => tag('additional_image_link', u)).join('') +
      tag('availability', soldOut(p, v) ? 'out_of_stock' : 'in_stock') + tag('price', price(p, v.c).toFixed(2) + ' UAH') + tag('condition', 'new') +
      tag('brand', brand) + tag('mpn', id.toUpperCase()) + tag('google_product_category', CATEGORY) +
      tag('product_type', 'Ущільнювачі для дверей > Врізні ущільнювачі') + tag('item_group_id', p.slug) + tag('color', v.c) + tag('material', matOf(p, v.c)) +
      (p.shelf ? `      <g:product_detail>\n        <g:section_name>Характеристики</g:section_name>\n        <g:attribute_name>Ширина полиці</g:attribute_name>\n        <g:attribute_value>${esc(p.shelf)}</g:attribute_value>\n      </g:product_detail>\n` : '') + `    </item>\n`);
  }
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">\n  <channel>\n    <title>${esc(S.name)}</title>\n    <link>${SITE}</link>\n    <description>Врізні ущільнювачі для міжкімнатних дверей</description>\n${items.join('')}  </channel>\n</rss>\n`;
  fs.writeFileSync(path.join(out, 'merchant-feed.xml'), xml);
  return { count: items.length, missing };
};
