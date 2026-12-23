/**
 * UTCC Tribute — Message backend (Google Apps Script Web App)
 *
 * วิธีใช้: เปิด Google Sheet เดิม → ส่วนขยาย → Apps Script → วางทับโค้ดเดิมทั้งหมด
 * แล้ว Deploy → Manage deployments → ✏️ Edit → Version: "New version" → Deploy
 * (ห้ามกด "New deployment" ไม่งั้น URL จะเปลี่ยน)
 *
 * POST (body เป็น JSON แต่ส่งด้วย Content-Type: text/plain เพื่อเลี่ยง CORS preflight)
 *   { from, to, message, name?, kind? }  → { ok: true }
 * GET  ?to=<id>
 *   → { ok: true, messages: [{ from, to, message, name, kind, timestamp }, ...], message: <ล่าสุด> }
 */

// ชื่อแท็บในชีต (ปล่อยว่าง = ใช้แท็บแรก)
const SHEET_NAME = '';

// ปลายทางที่รับได้: 'sen' + id สมาชิกทุกคนใน data.js
const VALID_TO = [
  'sen',
  'jai', 'anees', 'tim', 'yos', 'art', 'fluke', 'kob', 'lookpla', 'nat', 'pat', 'tang',
  'palmy', 'chompoo', 'noon'
];

const HEADERS = ['timestamp', 'from', 'to', 'message', 'name', 'kind'];
const MAX_MESSAGE = 300;
const MAX_SHORT = 40;

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return (SHEET_NAME && ss.getSheetByName(SHEET_NAME)) || ss.getSheets()[0];
}

/**
 * อ่านหัวตาราง (แถว 1) แล้วคืน { ชื่อคอลัมน์: index }
 * - ชีตว่าง → เขียนหัวตารางให้
 * - แถว 1 เป็นข้อมูลเก่าที่ไม่มีหัวตาราง → แทรกหัวตารางด้านบน
 *   (สมมติว่าข้อมูลเก่าเรียงเป็น timestamp | from | to | message)
 * - หัวตารางไม่ครบ → เติมคอลัมน์ที่ขาดต่อท้าย
 */
function getColumns_(sheet) {
  const lastCol = sheet.getLastColumn();
  let header = lastCol
    ? sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) {
        return String(h).trim().toLowerCase();
      })
    : [];

  if (!header.some(Boolean)) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    header = HEADERS.slice();
  } else if (header.indexOf('to') === -1 || header.indexOf('message') === -1) {
    sheet.insertRowBefore(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    header = HEADERS.slice();
  }

  HEADERS.forEach(function (h) {
    if (header.indexOf(h) === -1) {
      header.push(h);
      sheet.getRange(1, header.length).setValue(h);
    }
  });

  const map = {};
  header.forEach(function (h, i) { if (h) map[h] = i; });
  return map;
}

// กันสูตร Sheet ถูกรัน (ข้อความที่ขึ้นต้นด้วย = + - @)
function safe_(v, max) {
  let s = String(v == null ? '' : v).trim().slice(0, max);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function doPost(e) {
  let body;
  try {
    body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (err) {
    return json_({ ok: false, error: 'invalid json' });
  }

  const to = String(body.to || '').trim();
  const message = safe_(body.message, MAX_MESSAGE);
  if (VALID_TO.indexOf(to) === -1) return json_({ ok: false, error: 'invalid to' });
  if (!message) return json_({ ok: false, error: 'empty message' });

  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const sheet = getSheet_();
    const cols = getColumns_(sheet);
    const row = new Array(sheet.getLastColumn()).fill('');
    row[cols.timestamp] = new Date();
    row[cols.from] = safe_(body.from || 'anon', MAX_SHORT);
    row[cols.to] = to;
    row[cols.message] = message;
    row[cols.name] = safe_(body.name, MAX_SHORT);
    row[cols.kind] = safe_(body.kind, MAX_SHORT);
    sheet.appendRow(row);
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function doGet(e) {
  const to = String((e && e.parameter && e.parameter.to) || '').trim();
  if (VALID_TO.indexOf(to) === -1) return json_({ ok: false, error: 'invalid to' });

  const sheet = getSheet_();
  const cols = getColumns_(sheet);
  if (sheet.getLastRow() < 2) return json_({ ok: true, messages: [], message: null });

  const values = sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).getValues();
  const pick = function (r, key) { return cols[key] == null ? '' : r[cols[key]]; };

  const messages = values
    .filter(function (r) { return String(pick(r, 'to')).trim() === to && String(pick(r, 'message')).trim(); })
    .map(function (r) {
      const ts = pick(r, 'timestamp');
      return {
        from: String(pick(r, 'from')),
        to: to,
        message: String(pick(r, 'message')),
        name: String(pick(r, 'name')),
        kind: String(pick(r, 'kind')),
        timestamp: ts instanceof Date ? ts.toISOString() : String(ts)
      };
    });

  return json_({
    ok: true,
    messages: messages,
    // ให้หน้าเว็บเวอร์ชันเก่า (ที่อ่านแค่ data.message) ยังทำงานได้
    message: messages.length ? messages[messages.length - 1].message : null
  });
}
