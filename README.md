# Щільно — магазин дверних ущільнювачів

Статичний сайт (HTML/CSS/JS) + serverless-функція `api/order.js`, що відправляє замовлення в Telegram.

```
data/products.json   товари, кольори, ціни, контакти (єдине джерело даних)
scripts/build.js     генерує public/ (головна, 10 сторінок товарів, кошик, sitemap, robots)
public/              готовий сайт (коміту підлягає і він)
api/order.js         POST /api/order -> Telegram (токен лише на сервері)
```

## 1. Telegram-бот
1. У @BotFather: `/newbot` → отримайте **TELEGRAM_BOT_TOKEN**.
2. Напишіть своєму боту будь-яке повідомлення (або додайте його в групу).
3. Відкрийте `https://api.telegram.org/bot<TOKEN>/getUpdates` → знайдіть `"chat":{"id":...}` — це **TELEGRAM_CHAT_ID** (для груп починається з `-`).

## 2. GitHub
```bash
git init && git add . && git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/<user>/shchilno.git
git push -u origin main
```

## 3. Vercel
1. vercel.com → **Add New → Project** → імпортуйте репозиторій. Framework Preset: **Other** (налаштування беруться з `vercel.json`).
2. **Settings → Environment Variables**: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `SITE_URL` (напр. `https://shchilno.com.ua`). Усі три для Production.
3. **Deploy**. Після зміни змінних зробіть Redeploy.
4. **Settings → Domains** → додайте домен і пропишіть DNS-записи, які покаже Vercel.

## Зміни
- Товари/ціни/контакти: правте `data/products.json`, виконайте `npm run build`, закомітьте. (Vercel також запускає build сам.)
- Локально з API: `npx vercel dev` (потрібен `.env.local` за зразком `.env.example`).
- Фото товарів: див. розділ «Фото товарів» нижче.

## Безпека
Ціни перераховуються на сервері, токен ніколи не потрапляє в браузер, є honeypot-поле та ліміт 5 замовлень / 10 хв з IP.

## Якщо замовлення не відправляється
1. Відкрийте `https://<ваш-сайт>/api/order` у браузері: має бути `{"ok":true,"configured":true}`.
   - 404 → сайт відкрито без serverless-функції (file://, `python -m http.server`, GitHub Pages). Потрібен Vercel або `npx vercel dev`.
   - `configured:false` → не задані `TELEGRAM_BOT_TOKEN` / `TELEGRAM_CHAT_ID` для Production; додайте й зробіть **Redeploy**.
2. `configured:true`, але замовлення не йде → Vercel → Project → **Logs** (рядок `Telegram error`): `chat not found` = напишіть боту `/start` або додайте його в групу; `Unauthorized` = хибний токен.
3. У консолі браузера (F12) при помилці виводиться `order failed` з кодом відповіді.

## Фото товарів
Покладіть файли в `public/assets/img/<slug>/` — наприклад `public/assets/img/ud-002/1.jpg`, `2.jpg`, `3.jpg`.
- `<slug>` береться з `data/products.json` (`ud-001`, `ud-002`, `ud-002-1`, `ud-004-1` …).
- Формати: jpg, png, webp. Порядок за номером у назві; **перше фото — обкладинка** в каталозі й у соцмережах (og:image).
- Є 2+ фото — на сторінці товару зʼявляються мініатюри. Немає фото — показується SVG-профіль.
- Розмір: до ~1200 px по ширині, до 200–300 КБ на файл (стискайте через squoosh.app). Співвідношення 3:2 найкраще вписується в картки.
- Після додавання: `npm run build`, потім `git add . && git commit && git push`.

## Google Merchant Center
- **Перед деплоєм** вкажіть ПІБ підприємця в `data/products.json` → `legal.fop` (зараз `[ПІБ ФОП]`). Поки там шаблон, збірка на Vercel навмисно завершується помилкою (попередній деплой лишається в роботі).
- **Службові сторінки** (генеруються з `scripts/pages.js`): `/pro-nas`, `/kontakty`, `/dostavka-i-oplata`, `/povernennya`, `/oferta`, `/konfidentsiinist`, `/thanks`. Посилання на них — у підвалі всіх сторінок, включно з кошиком.
- **Кожен колір — окрема сторінка**: перший колір на `/product/ud-002`, решта на `/product/ud-002-<колір>`. Ціна й колір задані в HTML, тож збігаються з фідом.
- **Фід**: `public/merchant-feed.xml` будується разом із сайтом (`scripts/feed.js`), адреса `https://<домен>/merchant-feed.xml`. У Merchant Center: Products → Data sources → додати джерело → «Scheduled fetch».
- **Фото для фіду** — по одному на колір: `public/assets/img/<slug>/<колір>.jpg` (напр. `ud-002/bezhevyi-508.jpg`). Слаги кольорів — у `data/products.json` → `colorSlugs`. Якщо фото створені ШІ, **не обробляйте** їх редакторами/стисканням, що вирізає метадані (мітка `trainedAlgorithmicMedia` має зберегтися).
- **Підтвердження домену**: у Vercel додайте змінну `GMC_VERIFY` зі значенням з Merchant Center (тег `google-site-verification`) і зробіть Redeploy.
- **Налаштування в Merchant Center** (не в коді): країна Україна, контакти й адреса як на сайті, доставка (фіксована ставка або безкоштовна; вартість має збігатися з сайтом), політика повернення = сторінка `/povernennya`.
- Реквізити (IBAN, код) лежать у `data/products.json` і потрапляють на сайт; репозиторій краще тримати **приватним**.

## Аналітика та теги (GA4, Search Console)
Усе вмикається змінними у Vercel (Settings → Environment Variables), потім **Redeploy**:
- `GA_ID` — ідентифікатор GA4 (`G-XXXXXXXXXX`; Admin → Data streams → Web). Додає gtag.js, Consent Mode v2 і банер cookie. Для ЄЕЗ/Великої Британії/Швейцарії зберігання за замовчуванням заборонене до згоди; для інших країн дозволене, відвідувач може відхилити у банері або через «Налаштування cookie» в підвалі.
- `GSC_VERIFY` — токен з Search Console (метод «HTML-тег»): лише значення `content`, без решти тега. Додає `<meta name="google-site-verification">` на всі сторінки. `GMC_VERIFY` працює так само; можна задати кілька токенів через кому.
- Без `GA_ID` аналітика, банер і згадки про Google Analytics у політиці конфіденційності не виводяться.

### Події електронної комерції GA4
| Подія | Коли |
|---|---|
| `view_item_list`, `select_item` | список товарів (каталог, «Також дивіться»), клік по картці |
| `view_item` | сторінка товару (колір) |
| `add_to_cart`, `remove_from_cart` | додавання/видалення в кошику |
| `view_cart` | відкрито кошик |
| `begin_checkout` | початок заповнення форми замовлення |
| `add_shipping_info`, `add_payment_info` | замовлення відправлене (доставка: Нова пошта/самовивіз, оплата: `bank_transfer`) |
| `purchase` | сторінка `/thanks` (один раз на замовлення; `transaction_id` = номер замовлення) |

`item_id` збігається з `id` у фіді Merchant Center (напр. `ud-004-prozoryi`), `currency` = UAH, `quantity` = метри, `price` = ціна за 1 м. Перевірка: GA4 → Admin → DebugView або розширення Tag Assistant; звіти Monetization зʼявляються з затримкою до 24–48 год.
- Після підключення GA4 повʼяжіть його з Google Ads/Merchant Center (Admin → Product links) — для звітів по товарах і ремаркетингу.
- Стилі й скрипти підключаються з версією (`?v=…`), тож після деплою браузер завжди бере свіжі файли.

## Наявність (data/stock.json)
Файл `data/stock.json` — єдине місце, де вмикається/вимикається наявність:
```json
{ "out": ["ud-004-prozoryi", "ud-009"] }
```
- `"ud-004-prozoryi"` — немає одного кольору; `"ud-009"` — немає всього типу (усі кольори).
- Усі дозволені значення — у `data/stock-ids.txt` (копіюйте звідти, щоб не помилитись).
- Повернути в наявність: видаліть значення зі списку. Усе в наявності: `{ "out": [] }`.

**Як змінити швидко (без комп’ютера):** GitHub → репозиторій → `data/stock.json` → значок олівця → правка → **Commit changes**. Vercel сам перезбере сайт приблизно за хвилину.

**Що змінюється:** сторінка товару показує «Немає в наявності», кнопка «До кошика» заблокована, колір у вибірі закреслений; у структурованих даних `OutOfStock`; у фіді `out_of_stock`; каталог позначає тип, якого немає ні в одному кольорі; API замовлень відхиляє таку позицію навіть із старого кошика. Сторінки не зникають (URL лишається, Google не бачить 404).

**Захист від помилок:** якщо в файлі синтаксична помилка або невідомий ідентифікатор, збірка свідомо падає з поясненням, а на сайті лишається попередня робоча версія. Повідомлення про помилку видно у Vercel → Deployments.

Merchant Center підтягує фід за розкладом: частоту оновлення та кнопку «Fetch now» дивіться в налаштуваннях джерела даних.

## Meta Pixel (Facebook / Instagram)
Вмикається змінними у Vercel (Settings → Environment Variables), потім **Redeploy**:
- `META_PIXEL_ID` — числовий ID піксела (Events Manager → Data sources → ваш піксел → Settings). Додає базовий код піксела, події й банер cookie.
- `META_DOMAIN_VERIFY` — лише значення `content` мета-тега `facebook-domain-verification` (Business Settings → Brand Safety → Domains). Потрібне для підтвердження домену.
- Без `META_PIXEL_ID` на сайті немає жодного коду Meta. Банер cookie й політика конфіденційності адаптуються, коли ввімкнено GA4 і/або Meta Pixel.

| Подія Meta | Коли |
|---|---|
| `PageView` | кожна сторінка |
| `ViewContent` | сторінка товару (колір) |
| `AddToCart` | додавання в кошик |
| `InitiateCheckout` | початок заповнення форми замовлення |
| `AddPaymentInfo` | замовлення відправлене |
| `Purchase` | сторінка `/thanks` (один раз на замовлення, `eventID` = `order_<номер>`) |

`content_ids` збігаються з `id` у фіді (`merchant-feed.xml`), `currency` = UAH, `value` = сума в гривнях, `contents[].quantity` = метри. Якщо згодом підключите каталог Meta з цього ж фіду, ідентифікатори збігатимуться.
Перевірка: Events Manager → Test Events (введіть адресу сайту) або розширення Meta Pixel Helper. Згода: «Відхилити» у банері виконує `fbq('consent','revoke')`, «Добре» — `grant`.

## Автопостинг в Instagram (каруселі)
Скрипт `scripts/instagram.py` + розклад GitHub Actions (`.github/workflows/instagram.yml`): раз на 2 дні публікує карусель одного товару: обкладинка + слайд на кожен колір (за наявністю з `data/stock.json`).

**Слайди:** обкладинка і слайди кольорів малюються автоматично (переріз профілю в кольорі, назва кольору, ціна, матеріал). Якщо є фото, вони мають пріоритет: `public/assets/img/<slug>/<колір>.jpg` замінює слайд цього кольору, а `1.jpg`, `2.jpg` (перші два) додаються після обкладинки. Максимум 10 слайдів. Фото з міткою ШІ (C2PA) автоматично позначаються `is_ai_generated`.
**Ротація:** береться товар, який не публікували найдовше (спершу ті, що ще не публікувались). Історія в `data/instagram-state.json`.

### Налаштування (один раз)
1. Акаунт Instagram має бути професійним (Business або Creator) - у вас так.
2. На developers.facebook.com створіть застосунок (тип Business), додайте продукт Instagram (API з входом через Instagram), додайте свій акаунт і згенеруйте токен із правами `instagram_business_basic` та `instagram_business_content_publish`. Скопіюйте токен і числовий ID акаунта. Назви розділів у Meta можуть відрізнятись.
3. GitHub → репозиторій → Settings → Secrets and variables → Actions: додайте секрети `IG_USER_ID` і `IG_ACCESS_TOKEN`; за потреби змінну `SITE_URL`.
4. Actions → «Instagram carousel» → Run workflow (за замовчуванням `dry = true`): у результаті запуску завантажте артефакт `instagram-preview` і перегляньте слайди та підпис.
5. Перший реальний пост: Run workflow, зніміть `dry`, вкажіть `slug` (наприклад, `ud-001`). Далі пости виходитимуть за розкладом.

### Як це працює
- `prepare` кладе слайди в `public/assets/ig/` і комітить їх: Vercel деплоїть, після чого `publish` дочікується доступності URL і викликає Instagram API (контейнери для кожного слайда → контейнер каруселі → публікація).
- Токен лежить лише в секретах GitHub. Довгий токен має обмежений строк дії (приблизно 60 днів): його треба оновлювати, інакше публікація зупиниться.
- Обмеження API: лише JPEG, до 10 слайдів, ліміт публікацій за добу (десятки, для вас неважливий), теги Instagram Shopping через API не ставляться.
- Локальна перевірка без акаунта: `pip install pillow` і `python scripts/instagram.py dry --slug ud-001` (слайди з'являться в `instagram-preview/`).

**Альтернативний текст слайдів:** кожен слайд передається в Instagram з `alt_text` (код товару, колір, ціна; до 100 символів), щоб замість автоматичного «може бути вимірювальна лінійка…» був нормальний опис. У режимі `dry` тексти видно в журналі.

### Публікація на сторінку Facebook (за бажанням)
Той самий допис (усі слайди як фото в одному пості) можна автоматично публікувати й на сторінку Facebook, до якої підключений Instagram. Потрібен токен Facebook (`EAA…`) із додатковим дозволом `pages_manage_posts` (разом з наявними `instagram_basic`, `instagram_content_publish`, `pages_show_list`, `pages_read_engagement`).
1. Згенеруйте токен заново з додатковим дозволом (наприклад, у Graph API Explorer: оберіть застосунок, додайте `pages_manage_posts`, Generate Access Token, у діалозі оберіть сторінку й Instagram-акаунт) і обміняйте його на довгий. Наявний токен розширити не можна: дозволи фіксуються при його створенні.
2. Замініть секрет `IG_ACCESS_TOKEN` новим значенням.
3. Додайте змінну репозиторію (Variables) `FB_POST` = `true`. Сторінка визначається автоматично (та, до якої підключений ваш Instagram); за потреби вкажіть `FB_PAGE_ID`.
4. Перевірка без нового посту в Instagram: Actions → Instagram carousel → Run workflow → позначка `facebook_only`: на сторінку піде вже підготовлений допис.
Збій Facebook не ламає публікацію в Instagram: у журналі зʼявиться жовте попередження з причиною. Текст для Facebook без хештегів і з прямим посиланням на товар.
