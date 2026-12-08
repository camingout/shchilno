#!/usr/bin/env python3
"""Автопостинг товарів в Instagram (карусель: обкладинка + усі кольори).

  python scripts/instagram.py dry [--slug ud-004]      лише показати: слайди в instagram-preview/ і підпис
  python scripts/instagram.py prepare [--slug ud-004]  слайди в public/assets/ig/ + data/instagram-next.json (їх треба задеплоїти)
  python scripts/instagram.py status                   показати стан: пауза, наступний товар, остання історія
  python scripts/instagram.py publish                  дочекатись URL слайдів і опублікувати (потрібні IG_USER_ID, IG_ACCESS_TOKEN)
  python scripts/instagram.py facebook                 лише Facebook: опублікувати вже підготовлений допис на сторінку (FB_POST не потрібен)
"""
import json, os, re, sys, time, math, shutil, datetime, urllib.request, urllib.parse, urllib.error
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
D = json.load(open(ROOT / 'data' / 'products.json', encoding='utf-8'))
S, P, C, CS = D['site'], D['products'], D['colors'], D['colorSlugs']
SITE = (os.environ.get('SITE_URL') or f"https://{S['domain']}").rstrip('/')
NAVY, CYAN, INK, MUT, BG = '#1b2f66', '#47c7f6', '#0f1b3d', '#556080', '#f3f5fa'
SH = {  # перерізи профілів (ті самі контури, що й на сайті)
 'h': 'M14 38L30 14H80V62H30ZM27 38L35 22H72V54H35ZM54 62H62V76L69 80L62 84V90L69 94L62 98H54L47 94L54 90V84L47 80L54 76Z',
 'p': 'M18 14H80V62H18ZM26 22H72V54H26ZM54 62H62V76L69 80L62 84V90L69 94L62 98H54L47 94L54 90V84L47 80L54 76Z',
 'd': 'M18 14H58a24 24 0 0 1 0 48H18ZM26 22H58a16 16 0 0 1 0 32H26ZM54 62H62V76L69 80L62 84V90L69 94L62 98H54L47 94L54 90V84L47 80L54 76Z',
 'w': 'M26 14H72V62H26ZM34 22H64V54H34ZM26 14L8 22V27L26 23ZM72 14L90 22V27L72 23ZM54 62H62V76L69 80L62 84V90L69 94L62 98H54L47 94L54 90V84L47 80L54 76Z'}
FB = ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf', '/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf']
FR = ['/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf', '/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf']
THEMES = [dict(bg=NAVY, brand='#ffffff', sub='#c6d2f0', shape=CYAN, edge='#ffffff', code='#ffffff', type='#c6d2f0', line=CYAN),   # темна
          dict(bg=BG, brand='#233d7a', sub=MUT, shape='#233d7a', edge='#7b86a6', code=INK, type=MUT, line='#233d7a')]              # світла
# --- різноманітність підписів: добираються за номером допису, сусідні дописи не збігаються ---
INTROS = ["Ущільнювач {code} для міжкімнатних дверей: {type}.", "{code}: {type}. Врізний ущільнювач для міжкімнатних дверей.", "Підбираєте ущільнювач для дверей? Зверніть увагу на {code} ({type}).",
          "Профіль {code} ({type}) для дерев’яних міжкімнатних дверей.", "Тихі й щільні двері починаються з правильного профілю. Сьогодні: {code}, {type}.", "Ущільнювач {code} - {type}. Врізається в паз дверної коробки."]
COLS = ["Кольори: {v}.", "Доступні кольори: {v}.", "Колірна гама: {v}.", "Обирайте з кольорів: {v}."]
MATS = ["Матеріал: {v}.", "Виготовлений з: {v}.", "З чого зроблений: {v}."]
PRICES = ["Ціна: від {p} ₴ за 1 м{e}. Продаємо від 1 метра одним шматком.", "Від {p} ₴ за метр{e}. Відрізаємо потрібну довжину, мінімум 1 м.", "{p} ₴ за 1 м{e}: беріть рівно стільки, скільки потрібно, від 1 метра."]
SHIP = ["Доставка Новою поштою по Україні, самовивіз у Києві.", "Відправляємо Новою поштою або можна забрати у Києві.", "Нова пошта по Україні або самовивіз у Києві."]
TIPS = ["Порада: перед замовленням виміряйте ширину паза в коробці (зазвичай 3 або 4 мм).", "Порада: на один стандартний дверний блок потрібно близько 5 м ущільнювача.",
        "Порада: не впевнені, який профіль підійде? Надішліть фото дверної коробки, і ми підберемо.", "Порада: колір ущільнювача зазвичай підбирають під колір коробки або полотна.",
        "Порада: перед встановленням очистіть паз від пилу й залишків фарби."]
CTAS = ["Замовити: посилання в шапці профілю або {u}", "Детальніше й замовлення: {u}", "Усі деталі на сторінці товару: {u}", "Замовлення та характеристики: {u}"]
TAGPOOL = ['#ущільнювач', '#ущільнювачдлядверей', '#міжкімнатнідвері', '#двері', '#фурнітурадлядверей', '#ремонт', '#київ', '#щільно', '#дверніущільнювачі', '#ремонтквартири', '#будматеріали', '#домашнійкомфорт']

# ---------- дані ----------
def stock_out():
    try: return set(json.load(open(ROOT / 'data' / 'stock.json', encoding='utf-8')).get('out', []))
    except FileNotFoundError: return set()
def variants(p): return [(c, CS.get(c, '')) for c in (p['colors'] or [''])]
def vid(p, cs): return f"{p['slug']}-{cs}" if cs else p['slug']
def price(p, c): return p['price'] + (p.get('x') or {}).get(c, 0)
def material(p, c): return (p.get('materialByColor') or {}).get(c) or p.get('material') or 'ПВХ'
def sold(p, cs, out): return p['slug'] in out or vid(p, cs) in out
def alive(p, out): return [(c, cs) for c, cs in variants(p) if not sold(p, cs, out)]
def ncol(n): return f"{n} " + ('колір' if n % 10 == 1 and n != 11 else 'кольори' if n % 10 in (2, 3, 4) and n // 10 != 1 else 'кольорів')

# ---------- графіка ----------
def font(size, bold=True):
    for f in (FB if bold else FR):
        if os.path.exists(f): return ImageFont.truetype(f, size)
    sys.exit('Не знайдено шрифт з кирилицею (встановіть fonts-dejavu-core)')
def subpaths(d):
    toks, i, subs, cur, x, y = re.findall(r'[MLHVZa]|-?\d+(?:\.\d+)?', d), 0, [], None, 0, 0
    def num():
        nonlocal i; v = float(toks[i]); i += 1; return v
    while i < len(toks):
        c = toks[i]; i += 1
        if c == 'M': x, y = num(), num(); cur = [(x, y)]; subs.append(cur)
        elif c == 'L': x, y = num(), num(); cur.append((x, y))
        elif c == 'H': x = num(); cur.append((x, y))
        elif c == 'V': y = num(); cur.append((x, y))
        elif c == 'a':
            rx, ry, rot, la, sw, dx, dy = [num() for _ in range(7)]; ex, ey = x + dx, y + dy
            cx, cy, r = (x + ex) / 2, (y + ey) / 2, math.hypot(dx, dy) / 2
            assert abs(r - rx) < 1e-6, 'підтримано лише півколо'
            a0, sg = math.atan2(y - cy, x - cx), (1 if sw else -1)
            for k in range(1, 25): a = a0 + sg * math.pi * k / 24; cur.append((cx + r * math.cos(a), cy + r * math.sin(a)))
            x, y = ex, ey
    return subs
def inside(pt, poly):
    x, y, c = pt[0], pt[1], False
    for (x1, y1), (x2, y2) in zip(poly, poly[1:] + poly[:1]):
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: c = not c
    return c
def draw_profile(dr, shape, fill, bg, ox, oy, s, outline, lw):
    subs = subpaths(SH[shape]); holes = [q for q in subs if any(o is not q and inside(q[0], o) for o in subs)]
    for q in subs:
        if q not in holes: dr.polygon([(ox + a * s, oy + b * s) for a, b in q], fill=fill, outline=outline, width=lw)
    for q in holes: dr.polygon([(ox + a * s, oy + b * s) for a, b in q], fill=bg, outline=outline, width=lw)
def wrap(dr, text, f, maxw):
    lines, cur = [], ''
    for w in text.split():
        t = (cur + ' ' + w).strip()
        if dr.textlength(t, font=f) <= maxw or not cur: cur = t
        else: lines.append(cur); cur = w
    return lines + ([cur] if cur else [])
def slide(kind, p, c=None, theme=0):
    K, N = 2, 1080; cover = kind == 'cover'; TH = THEMES[theme % 2]
    im = Image.new('RGB', (N * K, N * K), TH['bg'] if cover else BG); dr = ImageDraw.Draw(im)
    def T(x, y, t, size, fill, bold=True, anchor='la'): dr.text((x * K, y * K), t, font=font(size * K, bold), fill=fill, anchor=anchor)
    mid = N // 2
    if cover:
        SAFE = 760  # у сітці профілю Instagram (кадр 3:4) видно лише центральні ~810 px слайда
        T(mid, 52, 'ЩІЛЬНО', 56, TH['brand'], anchor='ma'); T(mid, 120, 'дверні ущільнювачі', 30, TH['sub'], False, 'ma')
        sc = 4.4; draw_profile(dr, p['shape'], TH['shape'], TH['bg'], (mid - 50 * sc) * K, 195 * K, sc * K, TH['edge'], 3 * K)
        T(mid, 670, p['code'], fit(dr, p['code'], 124, SAFE), TH['code'], anchor='ma')
        y = 820
        for ln in wrap(dr, p['type'], font(40 * K, False), SAFE * K)[:2]: T(mid, y, ln, 40, TH['type'], False, 'ma'); y += 52
        n = len(alive(p, stock_out())); line = f"{ncol(n)}, від {p['price']} ₴ за 1 м"
        T(mid, 975, line, fit(dr, line, 46, SAFE), TH['line'], anchor='ma')
    else:
        T(72, 56, p['code'], 56, INK); T(1008, 62, 'ЩІЛЬНО', 40, '#233d7a', anchor='ra')
        y = 128
        for ln in wrap(dr, p['type'], font(34 * K, False), 900 * K)[:2]: T(72, y, ln, 34, MUT, False); y += 44
        T(mid, 222, 'переріз профілю', 28, MUT, False, 'ma')
        sc = 4.8; draw_profile(dr, p['shape'], C[c], BG, (mid - 50 * sc) * K, 250 * K, sc * K, '#7b86a6', 3 * K)
        T(mid, 770, c, 84, INK, anchor='ma'); T(mid, 880, f"{price(p, c)} ₴ за 1 м", 62, '#233d7a', anchor='ma')
        T(mid, 968, f"Матеріал: {material(p, c)}. Від 1 метра, Нова пошта або самовивіз", 32, MUT, False, 'ma')
        T(mid, 1022, S['domain'], 38, '#233d7a', anchor='ma')
    return im.resize((N, N), Image.LANCZOS)
def fit(dr, text, size, maxw, bold=True, K=2):
    """Зменшує кегль, поки текст не вміститься в maxw (у координатах слайда 1080)."""
    while size > 20 and dr.textlength(text, font=font(size * K, bold)) > maxw * K: size -= 2
    return size
def photo(path):
    """Фото вписується в квадрат цілком (без обрізання); порожні смуги - продовження країв самого фото."""
    src = Image.open(path).convert('RGB'); w, h = src.size; k = 1080 / max(w, h)
    im = src.resize((round(w * k), round(h * k)), Image.LANCZOS); x0, y0 = (1080 - im.width) // 2, (1080 - im.height) // 2
    cv = Image.new('RGB', (1080, 1080), (255, 255, 255))
    if y0 > 0:
        cv.paste(im.crop((0, 0, im.width, 3)).resize((im.width, y0)), (x0, 0)); cv.paste(im.crop((0, im.height - 3, im.width, im.height)).resize((im.width, 1080 - y0 - im.height)), (x0, y0 + im.height))
    if x0 > 0:
        cv.paste(im.crop((0, 0, 3, im.height)).resize((x0, im.height)), (0, y0)); cv.paste(im.crop((im.width - 3, 0, im.width, im.height)).resize((1080 - x0 - im.width, im.height)), (x0 + im.width, y0))
    cv.paste(im, (x0, y0)); return cv

# ---------- план ----------
def load_state():
    try: return json.load(open(ROOT / 'data' / 'instagram-state.json', encoding='utf-8'))
    except FileNotFoundError: return {'posted': []}
def pick(state, out, slug=None):
    cand = [p for p in P if alive(p, out)]
    if slug:
        for p in cand:
            if p['slug'] == slug: return p
        sys.exit(f'Товар {slug} не знайдено або його немає в наявності')
    last = {x['slug']: x['at'] for x in state['posted']}
    return min(cand, key=lambda p: (last.get(p['slug'], ''), P.index(p)))
def caption(p, out, n=0):
    """Повертає {'body', 'cta', 'tags'}: текст змінюється від допису до допису (сусідні не збігаються)."""
    vs = alive(p, out); cols = [c for c, _ in vs if c]
    typ = p['type'].lower() if not p['type'].startswith(('Д', 'З', 'Р', 'М', 'Н', 'П')) else p['type']
    mats = ' / '.join(sorted({material(p, c) for c, _ in vs}))
    extra = [f"{c.lower()} +{(p.get('x') or {})[c]} ₴" for c in cols if (p.get('x') or {}).get(c)]
    parts = {'cols': COLS[(n + 1) % len(COLS)].format(v=', '.join(c.lower() for c in cols)) if cols else '',
             'mats': MATS[(n + 2) % len(MATS)].format(v=mats), 'price': PRICES[(n + 1) % len(PRICES)].format(p=p['price'], e=f" ({', '.join(extra)})" if extra else '')}
    order = [('cols', 'mats', 'price'), ('price', 'cols', 'mats'), ('cols', 'price', 'mats')][n % 3]
    L = [INTROS[n % len(INTROS)].format(code=p['code'], type=typ)] + [parts[k] for k in order if parts[k]] + [SHIP[(n + 2) % len(SHIP)], TIPS[(n * 3 + len(p['slug'])) % len(TIPS)]]
    u = f"{SITE.split('://')[1]}/product/{p['slug']}"
    start = (n * 3) % len(TAGPOOL)
    return {'body': '\n'.join(L), 'cta': CTAS[n % len(CTAS)].format(u=u), 'tags': ' '.join(TAGPOOL[(start + i) % len(TAGPOOL)] for i in range(8))}
def alt(t): return t[:100]  # альтернативний текст слайда (до 100 символів)
def build(p, out, outdir, state=None):
    state = state or {'posted': []}; cycle = sum(1 for x in state['posted'] if x['slug'] == p['slug'] and not x.get('skipped')); n_total = len(state['posted'])
    outdir = Path(outdir); outdir.mkdir(parents=True, exist_ok=True)
    imgdir = ROOT / 'public' / 'assets' / 'img' / p['slug']; ai = False
    n_alive = len([1 for c, _ in alive(p, out) if c]) or 1
    slides = [(slide('cover', p, theme=cycle), alt(f"Ущільнювач {p['code']} для міжкімнатних дверей: {ncol(n_alive)}, від {p['price']} грн за 1 м"))]
    gen = sorted(imgdir.glob('[0-9]*.*'), key=lambda f: int(re.match(r'\d+', f.name).group())) if imgdir.exists() else []
    colorslides = []
    for c, cs in alive(p, out):
        if not c: continue
        own = next(iter(sorted(imgdir.glob(f'{cs}.*'))), None) if imgdir.exists() else None
        if own: ai |= b'trainedAlgorithmicMedia' in own.read_bytes(); colorslides.append((photo(own), alt(f"Ущільнювач {p['code']} для дверей, колір {c.lower()}, фото")))
        else: colorslides.append((slide('color', p, c), alt(f"Ущільнювач {p['code']} для дверей, колір {c.lower()}, переріз профілю, {price(p, c)} грн за 1 м")))
    if len(colorslides) > 1: r = cycle % len(colorslides); colorslides = colorslides[r:] + colorslides[:r]  # при повторній публікації порядок кольорів інший
    photos = []
    for k, f in enumerate(gen[:2], 1): ai |= b'trainedAlgorithmicMedia' in f.read_bytes(); photos.append((photo(f), alt(f"Ущільнювач {p['code']} для міжкімнатних дверей, фото виробу {k}")))
    room = 10 - 1 - len(colorslides)
    if room < 0: print(f'УВАГА: {p["code"]}: кольорів забагато для каруселі (макс. 9), зайві відкинуто'); colorslides = colorslides[:9]; room = 0
    slides += photos[:room] + colorslides
    names, alts = [], []
    for i, (im, a) in enumerate(slides, 1):
        n = f"{p['slug']}-{i}.jpg"; im.save(outdir / n, 'JPEG', quality=90, optimize=True); names.append(n); alts.append(a)
    return {'slug': p['slug'], 'code': p['code'], 'caption': (cp := caption(p, out, n_total))['body'] + '\n' + cp['cta'] + '\n\n' + cp['tags'], 'body': cp['body'], 'cycle': cycle, 'ai': ai, 'files': names, 'alts': alts, 'created': datetime.datetime.now(datetime.timezone.utc).isoformat()}

# ---------- публікація ----------
def api(method, path, params, host=None):
    host, ver = host or os.environ.get('IG_API_HOST', 'graph.instagram.com'), os.environ.get('IG_API_VERSION', 'v26.0')
    url, data = f'https://{host}/{ver}/{path}', None
    q = urllib.parse.urlencode(params)
    if method == 'POST': data = q.encode()
    else: url += '?' + q
    try: return json.load(urllib.request.urlopen(urllib.request.Request(url, data=data, method=method), timeout=60))
    except urllib.error.HTTPError as e: raise RuntimeError(f'Instagram API {e.code}: {e.read().decode()[:900]}')
HINT = """Що перевірити:
 1) GitHub → Settings → Secrets and variables → Actions → ВКЛАДКА «Repository secrets» (не Variables): IG_ACCESS_TOKEN та IG_USER_ID, назви точно такі.
 2) У значенні токена лише сам токен: без лапок, пробілів, переносу рядка і слова Bearer. Скопіюйте його повністю.
 3) Токен із кабінету Meta (Instagram → API з входом через Instagram → Generate token) починається з «IGAA». Не підходять App ID, App Secret чи код авторизації.
 4) Токен міг бути скинутий або протермінований: згенеруйте новий і замініть секрет.
 5) Акаунт має бути доданий у застосунок як Instagram Tester і запрошення прийняте (Instagram → Налаштування → Сайти та застосунки → Запрошення тестера)."""
def creds():
    uid = re.sub(r'\s+', '', os.environ.get('IG_USER_ID', '')).strip('\'"')
    tok = os.environ.get('IG_ACCESS_TOKEN', '').strip().strip('\'"').strip()
    tok = re.sub(r'\s+', '', re.sub(r'^(?i:bearer)\s*', '', tok)).strip('\'"')
    if not tok: sys.exit('IG_ACCESS_TOKEN порожній: секрет не заданий або названий інакше.\n' + HINT)
    if not uid.isdigit(): sys.exit('IG_USER_ID має бути числом (ID акаунта), а не імʼям @shchilno або порожнім значенням.\n' + HINT)
    os.environ.setdefault('IG_API_HOST', 'graph.facebook.com' if tok.startswith('EAA') else 'graph.instagram.com')
    if not os.environ['IG_API_HOST']: os.environ['IG_API_HOST'] = 'graph.instagram.com'
    return uid, tok
PERMS = None
PERMHINT = """Схоже, токену бракує дозволу або доступу до акаунта. Перегенеруйте токен (наприклад, у Graph API Explorer): позначте instagram_basic, instagram_content_publish, pages_show_list, pages_read_engagement та pages_manage_posts; у діалозі Facebook оберіть сторінку «Щільно» та акаунт Instagram; обміняйте токен на довгий і замініть секрет IG_ACCESS_TOKEN."""
def perms(tok):
    """Множина наданих дозволів токена Facebook або None, якщо дізнатись не вдалося."""
    try: r = api('GET', 'me/permissions', {'access_token': tok}, host=FBH)
    except RuntimeError: return None
    if 'data' not in r: return None
    return {x.get('permission') for x in r['data'] if x.get('status') == 'granted'}
PAUSEF = ROOT / 'data' / 'instagram-pause.json'
BLOCKHINT = """Meta тимчасово обмежила активність акаунта/застосунку (антиспам-захист): це не проблема дозволів. Що робити: не повторюйте запуски; перевірте статус акаунта в Instagram (Налаштування -> Статус облікового запису) і якість сторінки в Meta Business Suite; якщо вважаєте обмеження помилковим, подайте запит на перегляд; після паузи публікуйте рідше (див. README)."""
def block_hours(e):
    """0 - не блокування; 6 - ліміт запитів; 48 - «дію заблоковано» (антиспам)."""
    msg = str(e); m = re.search(r'"code":\s*(\d+)', msg); code = int(m.group(1)) if m else 0
    sub = re.search(r'"error_subcode":\s*(\d+)', msg)
    if (sub and sub.group(1) == '2207051') or 'Дію заблоковано' in msg or 'limit certain activity' in msg or 'limit some activity' in msg or 'ми обмежуємо' in msg: return 48
    if code in (4, 17, 32, 613): return 6
    return 0
def paused():
    try: until = datetime.datetime.fromisoformat(json.load(open(PAUSEF, encoding='utf-8'))['until'])
    except Exception: return None
    return until if until > datetime.datetime.now(datetime.timezone.utc) else None
def set_pause(hours, why):
    until = datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=hours)
    json.dump({'until': until.isoformat(), 'reason': str(why)[:300]}, open(PAUSEF, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    return until
def explain(e):
    msg = str(e); m = re.search(r'"code":\s*(\d+)', msg); code = int(m.group(1)) if m else 0; http = re.match(r'Instagram API (\d+)', msg)
    if block_hours(e): hint = BLOCKHINT
    elif code in (10, 200, 3) or (http and http.group(1) == '403'): hint = PERMHINT
    elif code == 190: hint = HINT
    elif code in (4, 17, 32, 613): hint = 'Перевищено ліміт запитів Instagram: спробуйте пізніше.'
    elif code in (9004, 9007) or 'image' in msg.lower(): hint = 'Instagram не зміг отримати або обробити зображення: перевірте, що слайди відкриваються на сайті (завершився деплой) і це JPEG.'
    else: hint = 'Перевірте текст помилки вище; якщо незрозуміло, надішліть його розробнику (токен у ньому не виводиться).'
    return f"Помилка: {msg}\n{hint}"
def check(uid, tok):
    host = os.environ['IG_API_HOST']
    kind = 'IGAA… (Instagram)' if tok.startswith('IGA') else 'EAA… (Facebook)' if tok.startswith('EAA') else 'невідомий (очікується IGAA… або EAA…)'
    print(f"Перевірка токена: довжина {len(tok)}, формат {kind}, API {host}")
    try:
        r = api('GET', 'me', {'fields': 'user_id,username', 'access_token': tok}) if host == 'graph.instagram.com' else api('GET', uid, {'fields': 'username', 'access_token': tok})
    except RuntimeError as e:
        sys.exit(f"Токен не прийнято: {e}\n{HINT}")
    global PERMS
    if host == FBH:
        PERMS = perms(tok)
        if PERMS is not None:
            print('Дозволи токена: ' + (', '.join(sorted(PERMS)) or '(жодного)'))
            if 'instagram_content_publish' not in PERMS: sys.exit('У токені немає дозволу instagram_content_publish: публікація в Instagram неможлива.\n' + PERMHINT)
    real = str(r.get('user_id') or uid)  # у відповіді /me поле id - це інший (app-scoped) ідентифікатор
    print(f"Акаунт: @{r.get('username', '?')} (ID {real})" + ('' if real == uid else f"; у IG_USER_ID було {uid} - використовую ID з токена"))
    return real
def ready(cid, token, tries=24):
    for _ in range(tries):
        st = api('GET', cid, {'fields': 'status_code', 'access_token': token}).get('status_code')
        if st == 'FINISHED': return
        if st in ('ERROR', 'EXPIRED'): raise RuntimeError(f'Контейнер {cid}: {st}')
        time.sleep(5)
    raise RuntimeError(f'Контейнер {cid} не став готовим вчасно')
def wait_urls(urls, timeout=600):
    end = time.time() + timeout; todo = list(urls)
    while todo and time.time() < end:
        todo = [u for u in todo if not _ok(u)]
        if todo: time.sleep(15)
    if todo: raise RuntimeError('Слайди недоступні за адресами (чи завершився деплой?): ' + ', '.join(todo[:2]))
def _ok(u):
    try:
        r = urllib.request.urlopen(urllib.request.Request(u, method='GET'), timeout=30)
        return r.status == 200 and 'image' in (r.headers.get('Content-Type') or '')
    except Exception: return False
FBH = 'graph.facebook.com'
def fb_page(tok, ig_id):
    """Сторінка Facebook: за FB_PAGE_ID або та, до якої підключено Instagram-акаунт; повертає і токен сторінки."""
    want = os.environ.get('FB_PAGE_ID', '').strip()
    pages = api('GET', 'me/accounts', {'fields': 'id,name,access_token,instagram_business_account', 'limit': '100', 'access_token': tok}, host=FBH).get('data', [])
    for pg in pages:
        if (want and pg['id'] == want) or (not want and (pg.get('instagram_business_account') or {}).get('id') == ig_id): return pg
    raise RuntimeError('сторінку Facebook не знайдено серед ваших сторінок (потрібен дозвіл pages_show_list; за потреби вкажіть змінну FB_PAGE_ID)')
def fb_link_on(): return os.environ.get('FB_LINK', 'true').strip().lower() not in ('0', 'false', 'no', 'off')
def fb_every():
    try: return max(1, int(os.environ.get('FB_EVERY', '1') or 1))
    except ValueError: return 1
def fb_due(st):
    """Чи настала черга Facebook: публікуємо на сторінку не кожен пост, а кожен FB_EVERY-й (st вже містить поточний)."""
    since = 0
    for x in reversed(st['posted'][:-1]):
        if x.get('skipped'): continue
        if x.get('fb'): break
        since += 1
    return since + 1 >= fb_every()
def fb_message(plan):
    if 'body' in plan:
        return plan['body'] + '\n' + (f"Замовити на сайті: {SITE}/product/{plan['slug']}" if fb_link_on() else 'Деталі та замовлення: пишіть у повідомлення сторінки.')
    t = plan['caption'].rsplit('\n\n', 1)[0]  # старий формат плану: без хештегів
    return re.sub(r'^Замовити:.*$', f"Замовити на сайті: {SITE}/product/{plan['slug']}" if fb_link_on() else 'Деталі та замовлення: пишіть у повідомлення сторінки.', t, flags=re.M)
def fb_publish(plan, tok, ig_id):
    if tok.startswith('IGA'): raise RuntimeError('токен Instagram (IGAA…) не підходить для Facebook: потрібен токен Facebook (EAA…) з дозволом pages_manage_posts')
    pg = fb_page(tok, ig_id); pt = pg.get('access_token') or tok
    urls = [f"{SITE}/assets/ig/{f}" for f in plan['files']]
    ids = [api('POST', f"{pg['id']}/photos", {'url': u, 'published': 'false', 'access_token': pt}, host=FBH)['id'] for u in urls]
    prm = {'message': fb_message(plan), 'access_token': pt}
    for i, pid in enumerate(ids): prm[f'attached_media[{i}]'] = json.dumps({'media_fbid': pid})
    r = api('POST', f"{pg['id']}/feed", prm, host=FBH)
    print(f"Facebook: опубліковано допис на сторінці «{pg.get('name', pg['id'])}» ({len(ids)} фото), id {r.get('id')}")
    return r.get('id')
def fb_on(): return os.environ.get('FB_POST', '').strip().lower() in ('1', 'true', 'yes')
def facebook_only():
    plan = json.load(open(ROOT / 'data' / 'instagram-next.json', encoding='utf-8')); uid, tok = creds(); uid = check(uid, tok)
    wait_urls([f"{SITE}/assets/ig/{f}" for f in plan['files']]); fb_publish(plan, tok, uid)
def save_state(st): json.dump(st, open(ROOT / 'data' / 'instagram-state.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
def already_posted(plan, uid, tok):
    """Після помилки перевіряє, чи допис усе ж з'явився в Instagram (останні 6 годин, той самий початок підпису): id або None."""
    try: r = api('GET', f'{uid}/media', {'fields': 'id,caption,timestamp', 'limit': '5', 'access_token': tok})
    except RuntimeError: return None
    head = plan['caption'].split('\n')[0][:50]; now = datetime.datetime.now(datetime.timezone.utc)
    for m in r.get('data', []):
        try: age = (now - datetime.datetime.strptime(m.get('timestamp', ''), '%Y-%m-%dT%H:%M:%S%z')).total_seconds()
        except ValueError: continue
        if (m.get('caption') or '').startswith(head) and 0 <= age < 6 * 3600: return m.get('id')
    return None
def status_lines():
    st = load_state(); out = stock_out(); L = []
    u = paused(); L.append(f"Пауза: до {u:%Y-%m-%d %H:%M} UTC (data/instagram-pause.json)" if u else 'Пауза: немає')
    try: pk = pick(st, out); L.append(f"Наступний за ротацією: {pk['code']} ({pk['slug']})")
    except (SystemExit, ValueError): L.append('Наступний за ротацією: немає товарів у наявності')
    fl = {k: v for k, v in (st.get('fails') or {}).items() if v}
    if fl: L.append('Невдалі спроби: ' + ', '.join(f"{k}: {v}" for k, v in fl.items()) + ' (після 2 поспіль товар переходить у кінець черги)')
    L.append('Останні публікації: ' + ('; '.join(f"{x['slug']} ({x['at'][:16]}{', пропущено' if x.get('skipped') else ''}{', FB' if x.get('fb') else ''})" for x in st['posted'][-5:]) or 'ще не було'))
    nx = ROOT / 'data' / 'instagram-next.json'
    if nx.exists():
        try: pl = json.load(open(nx, encoding='utf-8')); L.append(f"Підготовлений допис: {pl['slug']}, {len(pl['files'])} слайдів, створено {pl.get('created', '?')[:16]}")
        except Exception: pass
    return L
def print_status():
    L = status_lines(); print('\n'.join(L)); sf = os.environ.get('GITHUB_STEP_SUMMARY')
    if sf: open(sf, 'a', encoding='utf-8').write('### Стан автопублікації\n' + '\n'.join('- ' + l for l in L) + '\n')
def publish():
    plan = json.load(open(ROOT / 'data' / 'instagram-next.json', encoding='utf-8'))
    uid, token = creds(); uid = check(uid, token)
    urls = [f"{SITE}/assets/ig/{f}" for f in plan['files']]; wait_urls(urls)
    alts = plan.get('alts') or [''] * len(urls)
    try:
        kids = [api('POST', f'{uid}/media', {'image_url': u, 'is_carousel_item': 'true', **({'alt_text': a} if a else {}), 'access_token': token})['id'] for u, a in zip(urls, alts)]
        for k in kids: ready(k, token)
        prm = {'media_type': 'CAROUSEL', 'children': ','.join(kids), 'caption': plan['caption'], 'access_token': token}
        if plan['ai']: prm['is_ai_generated'] = 'true'
        parent = api('POST', f'{uid}/media', prm)['id']; ready(parent, token)
        mid = api('POST', f'{uid}/media_publish', {'creation_id': parent, 'access_token': token})['id']
    except RuntimeError as e:
        mid = already_posted(plan, uid, token)  # Instagram міг опублікувати допис, попри помилку відповіді
        if not mid: raise
        kids = plan['files']
        print(f"::warning::Instagram повернув помилку, але допис уже опубліковано (id {mid}); записую його в історію. Помилка: {e}")
    st = load_state(); st['posted'].append({'slug': plan['slug'], 'at': datetime.datetime.now(datetime.timezone.utc).isoformat(), 'id': mid})
    (st.get('fails') or {}).pop(plan['slug'], None); save_state(st)
    print(f"Опубліковано {plan['code']} ({len(kids)} слайдів), media id {mid}")
    if fb_on() and PERMS is not None and 'pages_manage_posts' not in PERMS:
        print('::warning::Facebook пропущено: у токені немає дозволу pages_manage_posts (Instagram опубліковано). ' + PERMHINT)
    elif fb_on() and not fb_due(load_state()):
        print(f'Facebook: пропущено за розкладом (FB_EVERY={fb_every()}): на сторінку йде кожен {fb_every()}-й допис.')
    elif fb_on():
        try:
            fid = fb_publish(plan, token, uid); st = load_state(); st['posted'][-1]['fb'] = fid
            json.dump(st, open(ROOT / 'data' / 'instagram-state.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        except Exception as e:
            print(f"::warning::Facebook не опубліковано: {e} (Instagram уже опубліковано)")
            h = block_hours(e)
            if h: print(f'::warning::Автопублікацію призупинено до {set_pause(h, e):%Y-%m-%d %H:%M} UTC. ' + BLOCKHINT)

def main(argv):
    cmd = argv[0] if argv else 'dry'; slug = argv[argv.index('--slug') + 1] if '--slug' in argv else None
    if cmd == 'status': return print_status()
    if cmd in ('prepare', 'dry'): print_status()
    if cmd in ('prepare', 'publish', 'facebook') and not os.environ.get('IG_FORCE'):
        until = paused()
        if until:
            print(f"::warning::Автопублікацію призупинено до {until:%Y-%m-%d %H:%M} UTC (файл data/instagram-pause.json). Щоб відновити раніше, видаліть цей файл. Нічого не зроблено."); return
    try:
        if cmd == 'publish': return publish()
        if cmd == 'facebook': return facebook_only()
    except RuntimeError as e:
        h = block_hours(e)
        if h:
            until = set_pause(h, e); print(f"::warning::Meta обмежила активність: {e}\nАвтопублікацію призупинено до {until:%Y-%m-%d %H:%M} UTC. {BLOCKHINT}"); return
        if cmd == 'publish':  # лічильник невдач: товар, на якому двічі поспіль не вийшло, тимчасово пропускається
            try:
                pl = json.load(open(ROOT / 'data' / 'instagram-next.json', encoding='utf-8')); st = load_state(); st.setdefault('fails', {}); n = st['fails'].get(pl['slug'], 0) + 1
                if n >= 2:  # двічі поспіль не вийшло: товар іде в кінець черги, щоб ротація не застрягала
                    st['posted'].append({'slug': pl['slug'], 'at': datetime.datetime.now(datetime.timezone.utc).isoformat(), 'id': 'skipped', 'skipped': True}); n = 0
                    print(f"::warning::{pl['code']}: два збої поспіль, товар переміщено в кінець черги (наступний запуск візьме інший).")
                st['fails'][pl['slug']] = n; save_state(st)
            except Exception: pass
        sys.exit(explain(e))
    st = load_state(); out = stock_out(); p = pick(st, out, slug)
    if cmd == 'dry':
        d = ROOT / 'instagram-preview'; shutil.rmtree(d, ignore_errors=True)
        plan = build(p, out, d, st); print(f"Товар: {plan['code']} | слайдів: {len(plan['files'])} | мітка ШІ: {plan['ai']}\nПеревірте файли в {d}\n\n{plan['caption']}\n\nАльтернативні тексти слайдів:\n" + '\n'.join(f"  {i}. {a}" for i, a in enumerate(plan['alts'], 1)))
    elif cmd == 'prepare':
        d = ROOT / 'public' / 'assets' / 'ig'; shutil.rmtree(d, ignore_errors=True)
        plan = build(p, out, d, st); json.dump(plan, open(ROOT / 'data' / 'instagram-next.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        print(f"Підготовлено {plan['code']}: {len(plan['files'])} слайдів у public/assets/ig/")
    else: sys.exit(__doc__)
if __name__ == '__main__': main(sys.argv[1:])
