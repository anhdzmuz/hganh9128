/**
 * API mã giới thiệu / voucher — Google Apps Script + Google Sheets
 * ---------------------------------------------------------------
 * CÁCH DÙNG (5 phút):
 *  1. Tạo 1 Google Sheet mới.
 *  2. Extensions → Apps Script → dán toàn bộ file này → Save.
 *  3. Chạy hàm setup() một lần (cấp quyền) → tab "codes" và "claims" được tạo sẵn.
 *  4. Deploy → New deployment → Web app:
 *       - Execute as: Me
 *       - Who has access: Anyone
 *     → Copy URL kết thúc bằng /exec.
 *  5. Dán URL đó vào /admin.html → tab "Giới thiệu" → ô API.
 *  6. Tải prices.js → ghi đè assets/prices.js trong repo → commit.
 */

const TAB_CODES = 'codes';
const TAB_CLAIMS = 'claims';

/* ================= Tạo sheet mẫu ================= */
function setup() {
  const ss = SpreadsheetApp.getActive();

  let sh = ss.getSheetByName(TAB_CODES);
  if (!sh) sh = ss.insertSheet(TAB_CODES);
  if (sh.getLastRow() === 0) {
    sh.appendRow(['code', 'type', 'owner', 'percent', 'reward', 'active', 'expires', 'maxUses', 'uses', 'note']);
    sh.appendRow(['HGANG-9128', 'referral', 'Anh Dzmuz', 5, 10, true, '', 0, 0, 'mã mẫu']);
  }

  let cl = ss.getSheetByName(TAB_CLAIMS);
  if (!cl) cl = ss.insertSheet(TAB_CLAIMS);
  if (cl.getLastRow() === 0) {
    cl.appendRow(['time', 'code', 'customer', 'phone', 'total', 'items', 'status', 'note']);
  }

  SpreadsheetApp.getUi().alert('Xong. Giờ vào Deploy → New deployment → Web app.');
}

/* ================= API đọc: kiểm tra mã ================= */
function doGet(e) {
  const p = (e && e.parameter) || {};
  const cb = p.callback;
  let out;
  try {
    out = p.action === 'check' ? checkCode_(p.code) : { ok: false, error: 'unknown_action' };
  } catch (err) {
    out = { ok: false, error: String(err) };
  }
  const body = cb ? cb + '(' + JSON.stringify(out) + ')' : JSON.stringify(out);
  return ContentService.createTextOutput(body).setMimeType(
    cb ? ContentService.MimeType.JAVASCRIPT : ContentService.MimeType.JSON
  );
}

function checkCode_(raw) {
  const code = String(raw || '').trim().toUpperCase();
  if (!code) return { ok: false, error: 'missing_code' };

  const sh = SpreadsheetApp.getActive().getSheetByName(TAB_CODES);
  if (!sh) return { ok: false, error: 'no_sheet' };

  const values = sh.getDataRange().getValues();
  if (values.length < 2) return { ok: false, error: 'empty' };

  const head = values.shift().map(function (h) { return String(h).trim(); });
  const col = function (name) { return head.indexOf(name); };
  const iCode = col('code'), iType = col('type'), iOwner = col('owner'), iPct = col('percent'),
        iRew = col('reward'), iActive = col('active'), iExp = col('expires'),
        iMax = col('maxUses'), iUses = col('uses');

  for (var r = 0; r < values.length; r++) {
    const row = values[r];
    if (String(row[iCode] || '').trim().toUpperCase() !== code) continue;

    const active = row[iActive];
    if (!(active === true || String(active).toLowerCase() === 'true')) {
      return { ok: false, error: 'inactive' };
    }

    const exp = row[iExp];
    if (exp && Object.prototype.toString.call(exp) === '[object Date]' && exp.getTime() < Date.now()) {
      return { ok: false, error: 'expired' };
    }

    const maxUses = Number(row[iMax] || 0);
    const uses = Number(row[iUses] || 0);
    if (maxUses > 0 && uses >= maxUses) return { ok: false, error: 'used_up' };

    return {
      ok: true,
      code: String(row[iCode]).toUpperCase(),
      type: String(row[iType] || 'referral'),
      owner: String(row[iOwner] || ''),
      percent: Number(row[iPct] || 0),
      reward: Number(row[iRew] || 0),
    };
  }
  return { ok: false, error: 'not_found' };
}

/* ================= API ghi: khách gửi đơn =================
 * Gọi bằng fetch(URL, {method:'POST', mode:'no-cors',
 *   body: new URLSearchParams({action:'claim', code, customer, phone, total, items})})
 * ========================================================== */
function doPost(e) {
  try {
    const p = (e && e.parameter) || {};
    if (p.action !== 'claim') return json_({ ok: false, error: 'unknown_action' });

    const code = String(p.code || '').trim().toUpperCase();
    const check = code ? checkCode_(code) : { ok: false };
    if (!check.ok) return json_({ ok: false, error: 'invalid_code' });

    const ss = SpreadsheetApp.getActive();
    const cl = ss.getSheetByName(TAB_CLAIMS);
    if (!cl) return json_({ ok: false, error: 'no_claims_sheet' });

    // chống spam: cùng số điện thoại + cùng mã trong 24h chỉ ghi 1 lần
    const last = cl.getDataRange().getValues().slice(-50);
    const now = Date.now();
    for (var i = 0; i < last.length; i++) {
      const row = last[i];
      if (
        String(row[1] || '').toUpperCase() === code &&
        String(row[3] || '') === String(p.phone || '') &&
        row[0] instanceof Date &&
        now - row[0].getTime() < 86400000
      ) {
        return json_({ ok: true, duplicate: true });
      }
    }

    cl.appendRow([new Date(), code, p.customer || '', p.phone || '', Number(p.total || 0), p.items || '', 'new', '']);

    // tăng lượt dùng
    const sh = ss.getSheetByName(TAB_CODES);
    const values = sh.getDataRange().getValues();
    const head = values[0].map(function (h) { return String(h).trim(); });
    const iCode = head.indexOf('code'), iUses = head.indexOf('uses');
    for (var r = 1; r < values.length; r++) {
      if (String(values[r][iCode] || '').trim().toUpperCase() === code) {
        sh.getRange(r + 1, iUses + 1).setValue(Number(values[r][iUses] || 0) + 1);
        break;
      }
    }
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
