/**
 * «Щільно»: приймання замовлень у Google-таблицю.
 *
 * Налаштування (один раз):
 *  1. Створіть таблицю → Розширення → Apps Script → вставте цей код.
 *  2. Налаштування проєкту (шестерня) → Властивості скрипту → додайте SECRET = довгий випадковий рядок
 *     (такий самий значення задайте у Vercel як SHEETS_SECRET). За бажанням PREFIX (за замовчуванням SH-).
 *  3. Виберіть функцію setup → Виконати (надайте доступ) — створить аркуш «Замовлення».
 *  4. Розгорнути → Нове розгортання → Веб-застосунок: Виконувати від імені — я; Доступ — усі. Скопіюйте URL (у Vercel: SHEETS_URL).
 *  5. File → Налаштування таблиці → часовий пояс: Київ.
 *  Резервне сповіщення e-mail (за бажанням): додайте властивість NOTIFY_EMAIL = ваша пошта; на кожне нове замовлення прийде лист
 *  (працює незалежно від Telegram і Vercel). Після додавання коду виконайте testOrder, щоб надати дозвіл на пошту, і зробіть нову версію розгортання.
 *  Перевірка: виконайте testOrder і видаліть тестовий рядок.
 */
var SHEET_NAME = 'Замовлення';
var HEADERS = ['Номер', 'Дата', 'Статус', 'Імʼя', 'Телефон', 'E-mail', 'Отримання', 'Адреса / відділення', 'Коментар', 'Позиції',
               'Сума, ₴', 'Оплачено (дата)', 'ТТН', 'Нотатки', 'Згода з офертою', 'Ключ'];
var COL = { NUMBER: 1, DATE: 2, STATUS: 3, NAME: 4, PHONE: 5, EMAIL: 6, METHOD: 7, DELIVERY: 8, COMMENT: 9, ITEMS: 10,
            TOTAL: 11, PAID: 12, TTN: 13, NOTES: 14, CONSENT: 15, KEY: 16 };
var FORMATS = ['@', 'dd.MM.yyyy HH:mm', '@', '@', '@', '@', '@', '@', '@', '@', '#,##0', '@', '@', '@', '@', '@'];
var STATUSES = ['Нове', 'Підтверджено', 'Очікує оплату', 'Оплачено', 'Відправлено', 'Виконано', 'Скасовано'];

function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
}

function setup() {
  var sh = sheet_();
  sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold').setBackground('#233d7a').setFontColor('#ffffff');
  sh.setFrozenRows(1);
  var rows = Math.max(sh.getMaxRows() - 1, 1);
  for (var c = 1; c <= HEADERS.length; c++) sh.getRange(2, c, rows, 1).setNumberFormat(FORMATS[c - 1]);
  sh.getRange(2, COL.STATUS, rows, 1).setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).setAllowInvalid(false).build());
  var widths = [90, 120, 110, 150, 120, 160, 100, 220, 200, 320, 80, 110, 130, 200, 170, 60];
  for (var i = 0; i < widths.length; i++) sh.setColumnWidth(i + 1, widths[i]);
  sh.getRange(1, COL.KEY).setNote('Службовий ключ для захисту від дублів. Не змінюйте.');
  sh.hideColumns(COL.KEY);
  return 'ok';
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function pad_(n) { var s = String(n); return s.length >= 4 ? s : ('0000' + s).slice(-4); }
// Захист від «формул» у текстових полях (імʼя, коментар...): значення, що починаються з = + - @, отримують апостроф
function safe_(v) {
  v = (v === null || v === undefined) ? '' : String(v);
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}

function mail_(to, number, d) {
  if (!to) return;
  try {
    MailApp.sendEmail(String(to), 'Нове замовлення ' + number + ' (' + (Number(d.total) || 0) + ' ₴)',
      ['Номер: ' + number, 'Імʼя: ' + (d.name || ''), 'Телефон: ' + (d.phone || ''), 'Отримання: ' + (d.method || '') + (d.delivery ? ', ' + d.delivery : ''),
       d.comment ? 'Коментар: ' + d.comment : '', '', String(d.itemsText || ''), '', 'Разом: ' + (Number(d.total) || 0) + ' ₴ (без доставки)'].join('\n'));
  } catch (e) { /* лист не повинен зривати збереження замовлення */ }
}

function doGet() { return out_({ ok: true, service: 'shchilno-orders' }); }

function doPost(e) {
  var lock = LockService.getScriptLock(), locked = false;
  try {
    var d = JSON.parse(e.postData.contents);
    var props = PropertiesService.getScriptProperties();
    var secret = props.getProperty('SECRET');
    if (!secret || d.secret !== secret) return out_({ ok: false, error: 'forbidden' });
    lock.waitLock(20000); locked = true;

    var sh = sheet_(), last = sh.getLastRow(), key = String(d.key || '');
    if (key && last > 1) { // повторна відправка того самого замовлення -> той самий номер, без нового рядка
      var keys = sh.getRange(2, COL.KEY, last - 1, 1).getValues();
      for (var i = 0; i < keys.length; i++) {
        if (String(keys[i][0]) === key) return out_({ ok: true, number: String(sh.getRange(i + 2, COL.NUMBER).getValue()), duplicate: true });
      }
    }
    var n = Number(props.getProperty('COUNTER') || 0) + 1;
    props.setProperty('COUNTER', String(n));
    var number = (props.getProperty('PREFIX') || 'SH-') + pad_(n);

    var row = [];
    for (var c = 0; c < HEADERS.length; c++) row.push('');
    row[COL.NUMBER - 1] = number;
    row[COL.DATE - 1] = new Date();
    row[COL.STATUS - 1] = 'Нове';
    row[COL.NAME - 1] = safe_(d.name);
    row[COL.PHONE - 1] = String(d.phone || '');
    row[COL.EMAIL - 1] = safe_(d.email);
    row[COL.METHOD - 1] = safe_(d.method);
    row[COL.DELIVERY - 1] = safe_(d.delivery);
    row[COL.COMMENT - 1] = safe_(d.comment);
    row[COL.ITEMS - 1] = safe_(d.itemsText);
    row[COL.TOTAL - 1] = Number(d.total) || 0;
    row[COL.CONSENT - 1] = d.consent ? 'Так, ' + String(d.consentAt || '') : 'Ні';
    row[COL.KEY - 1] = key;

    var r = last + 1, rng = sh.getRange(r, 1, 1, HEADERS.length);
    rng.setNumberFormats([FORMATS]); // формат ставимо ДО запису: телефони й номери лишаються текстом
    rng.setValues([row]);
    mail_(props.getProperty('NOTIFY_EMAIL'), number, d);
    return out_({ ok: true, number: number });
  } catch (err) {
    return out_({ ok: false, error: String(err && err.message || err).slice(0, 200) });
  } finally {
    if (locked) { try { lock.releaseLock(); } catch (x) {} }
  }
}

// Ручна перевірка: Виконати → testOrder, потім видалити тестовий рядок
function testOrder() {
  var secret = PropertiesService.getScriptProperties().getProperty('SECRET');
  var r = doPost({ postData: { contents: JSON.stringify({
    secret: secret, key: 'test-' + new Date().getTime(), name: 'Тест Тестович', phone: '+380000000000', email: '',
    method: 'Нова пошта', delivery: 'Київ, відділення 1', comment: 'Тестове замовлення, видаліть рядок',
    itemsText: 'УД-001, білий: 5 м × 21 ₴ = 105 ₴', total: 105, consent: true, consentAt: new Date().toISOString() }) } });
  Logger.log(r.getContent());
}
