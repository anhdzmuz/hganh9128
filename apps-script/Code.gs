/**
 * API ĐƠN HÀNG + MÃ GIỚI THIỆU — Google Apps Script + Google Sheets
 * -----------------------------------------------------------------
 * CÁCH DÙNG (5 phút):
 *  1. Tạo 1 Google Sheet mới.
 *  2. Extensions → Apps Script → dán toàn bộ file này → Save.
 *  3. Chạy hàm setup() một lần (cấp quyền) → tạo 3 tab: codes / orders / claims.
 *  4. Deploy → New deployment → Web app:
 *       - Execute as: Me
 *       - Who has access: Anyone
 *     → Copy URL kết thúc bằng /exec.
 *  5. Dán URL đó vào /admin.html → tab "Đơn hàng" → ô API endpoint.
 *     (hoặc sửa api.endpoint trong assets/prices.js)
 *  6. Tải prices.js từ admin → ghi đè assets/prices.js trong repo → commit.
 *
 * WEB GỌI BẰNG JSONP (GET + callback=) vì Apps Script chặn CORS và POST bị redirect mất body.
 * Các action: check | order | history | myref
 * -----------------------------------------------------------------
 */

const TAB_CODES = 'codes';
const TAB_ORDERS = 'orders';
const TAB_CLAIMS = 'claims';

const CODES_HEAD = ['code', 'type', 'owner', 'phone', 'percent', 'reward', 'active', 'expires', 'maxUses', 'uses', 'note'];
const ORDERS_HEAD = ['time', 'code', 'customer', 'phone', 'items', 'subtotal', 'total', 'deposit', 'status', 'ref', 'ownCode', 'server', 'ar', 'speed', 'accounts', 'note', 'updated', 'voucher'];
const CLAIMS_HEAD = ['time', 'code', 'customer', 'phone', 'total', 'items', 'status', 'note'];

/* ---------- Cấu hình ---------- */
const ORDER_PREFIX = 'GH';            // mã đơn: GH-YYMM-XXXX
const DEFAULT_REF_PERCENT = 5;        // % giảm cho người nhập mã
const DEFAULT_REF_REWARD = 5;         // % voucher cho chủ mã
const DUPLICATE_WINDOW_MS = 10 * 60 * 1000; // chống tạo trùng đơn trong 10 phút
const MAX_HISTORY = 30;               // số đơn trả về khi tra cứu
const TIMEZONE = 'Asia/Ho_Chi_Minh';
const DISCORD_WEBHOOK = '';           // dán webhook Discord vào đây (để trống = không thông báo)

/* Khoá cho các lệnh quản trị (xem đơn, đổi trạng thái, tạo voucher).
   ĐỔI thành chuỗi ngẫu nhiên riêng của bạn, rồi nhập đúng chuỗi đó trong admin → tab Đơn hàng.
   Khoá này không nằm trong prices.js nên khách không đọc được. */
const ADMIN_KEY = 'doi-khoa-nay-2026';

/* ================= Tạo / sửa sheet ================= */
function setup() {
  const ss = SpreadsheetApp.getActive();

  const cs = sheet_(TAB_CODES, CODES_HEAD);
  if (cs.getLastRow() <= 1) {
    cs.appendRow(['HGANG-9128', 'referral', 'Anh Dzmuz', '', 5, 10, true, '', 0, 0, 'mã mẫu']);
  }
  sheet_(TAB_ORDERS, ORDERS_HEAD);
  sheet_(TAB_CLAIMS, CLAIMS_HEAD);

  try {
    SpreadsheetApp.getUi().alert(
      'Xong. Đã tạo tab codes / orders / claims.\n\n' +
        'Giờ vào Deploy → New deployment → Web app (Execute as: Me, Access: Anyone).'
    );
  } catch (e) {}
}

/** Lấy sheet, tự tạo và tự bổ sung cột còn thiếu (giữ dữ liệu cũ). */
function sheet_(name, head) {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);

  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, head.length).setValues([head]);
    sh.setFrozenRows(1);
    return sh;
  }

  const width = Math.max(sh.getLastColumn(), 1);
  const cur = sh.getRange(1, 1, 1, width).getValues()[0].map(function (v) {
    return String(v).trim();
  });
  const missing = head.filter(function (h) {
    return cur.indexOf(h) < 0;
  });
  if (missing.length) {
    sh.getRange(1, cur.length + 1, 1, missing.length).setValues([missing]);
    sh.setFrozenRows(1);
  }
  return sh;
}

function table_(sh) {
  const values = sh.getDataRange().getValues();
  if (!values.length) return { head: [], rows: [], ix: function () { return -1; } };
  const head = values.shift().map(function (v) {
    return String(v).trim();
  });
  return {
    head: head,
    rows: values,
    ix: function (name) {
      return head.indexOf(name);
    },
  };
}

/* ================= doGet: JSONP ================= */
function doGet(e) {
  const p = (e && e.parameter) || {};
  let out;
  try {
    switch (p.action) {
      case 'check':
        out = checkCode_(p.code);
        break;
      case 'order':
        out = createOrder_(p);
        break;
      case 'history':
        out = history_(p.phone);
        break;
      case 'myref':
        out = myRef_(p.phone, p.name);
        break;
      case 'adminorders':
        out = requireKey_(p.key) ? adminOrders_(p) : { ok: false, error: 'unauthorized' };
        break;
      case 'setstatus':
        out = requireKey_(p.key) ? updateStatus_(p) : { ok: false, error: 'unauthorized' };
        break;
      case 'adminvoucher':
        out = requireKey_(p.key) ? adminVoucher_(p) : { ok: false, error: 'unauthorized' };
        break;
      default:
        out = { ok: false, error: 'unknown_action' };
    }
  } catch (err) {
    out = { ok: false, error: String(err) };
  }
  return jsonp_(out, p.callback);
}

function jsonp_(obj, cb) {
  const body = cb
    ? 'try{' + cb + '(' + JSON.stringify(obj) + ')}catch(e){}'
    : JSON.stringify(obj);
  return ContentService.createTextOutput(body).setMimeType(
    cb ? ContentService.MimeType.JAVASCRIPT : ContentService.MimeType.JSON
  );
}

/* ================= Mã giới thiệu ================= */
function digits_(v) {
  return String(v == null ? '' : v).replace(/[^\d]/g, '').slice(0, 15);
}

function isExpired_(v) {
  if (!v) return false;
  const d = v instanceof Date ? v : new Date(v);
  return !isNaN(d.getTime()) && d.getTime() < Date.now();
}

function findCode_(code) {
  const codeUp = String(code || '').trim().toUpperCase();
  if (!codeUp) return null;

  const sh = sheet_(TAB_CODES, CODES_HEAD);
  const t = table_(sh);
  const iCode = t.ix('code');
  if (iCode < 0) return null;

  for (let r = 0; r < t.rows.length; r++) {
    const row = t.rows[r];
    if (String(row[iCode] || '').trim().toUpperCase() !== codeUp) continue;
    return { sheet: sh, table: t, row: row, rowIndex: r + 2 }; // +2: header + 0-based
  }
  return null;
}

function codeInfo_(found) {
  const t = found.table;
  const row = found.row;
  const g = function (n) {
    return row[t.ix(n)];
  };

  const active = g('active');
  if (!(active === true || String(active).toLowerCase() === 'true')) {
    return { ok: false, error: 'inactive' };
  }
  if (isExpired_(g('expires'))) return { ok: false, error: 'expired' };

  const maxUses = Number(g('maxUses') || 0);
  const uses = Number(g('uses') || 0);
  if (maxUses > 0 && uses >= maxUses) return { ok: false, error: 'used_up' };

  const percent = Number(g('percent'));
  const reward = Number(g('reward'));
  return {
    ok: true,
    code: String(g('code')).trim().toUpperCase(),
    type: String(g('type') || 'referral'),
    owner: String(g('owner') || ''),
    percent: isNaN(percent) ? DEFAULT_REF_PERCENT : percent,
    reward: isNaN(reward) ? DEFAULT_REF_REWARD : reward,
  };
}

function checkCode_(raw) {
  if (!String(raw || '').trim()) return { ok: false, error: 'missing_code' };
  const found = findCode_(raw);
  if (!found) return { ok: false, error: 'not_found' };
  return codeInfo_(found);
}

/** Mã riêng của 1 số điện thoại — có thì trả về, chưa có thì tạo. */
function ownCodeFor_(phoneKey, name) {
  const cs = sheet_(TAB_CODES, CODES_HEAD);
  const t = table_(cs);
  const iPhone = t.ix('phone');

  if (iPhone >= 0) {
    for (let r = 0; r < t.rows.length; r++) {
      if (digits_(t.rows[r][iPhone]) !== phoneKey || !phoneKey) continue;
      const info = codeInfo_({ table: t, row: t.rows[r] });
      if (info.ok) return info;
    }
  }

  const used = {};
  const iCode = t.ix('code');
  t.rows.forEach(function (row) {
    used[String(row[iCode] || '').trim().toUpperCase()] = true;
  });

  let code = '';
  for (let i = 0; i < 40; i++) {
    code = 'GT-' + randomText_(4);
    if (!used[code]) break;
  }

  cs.appendRow([
    code,
    'referral',
    name || '',
    phoneKey || '',
    DEFAULT_REF_PERCENT,
    DEFAULT_REF_REWARD,
    true,
    '',
    0,
    0,
    'tự sinh khi tạo đơn',
  ]);

  return {
    ok: true,
    code: code,
    type: 'referral',
    owner: name || '',
    percent: DEFAULT_REF_PERCENT,
    reward: DEFAULT_REF_REWARD,
  };
}

function findOwn_(phoneKey) {
  if (!phoneKey) return null;
  const t = table_(sheet_(TAB_CODES, CODES_HEAD));
  const iPhone = t.ix('phone');
  if (iPhone < 0) return null;
  for (let r = 0; r < t.rows.length; r++) {
    if (digits_(t.rows[r][iPhone]) !== phoneKey) continue;
    const info = codeInfo_({ table: t, row: t.rows[r] });
    if (info.ok) return info;
  }
  return null;
}

function bumpUses_(code) {
  const found = findCode_(code);
  if (!found) return;
  const iUses = found.table.ix('uses');
  if (iUses < 0) return;
  const cur = Number(found.row[iUses] || 0);
  found.sheet.getRange(found.rowIndex, iUses + 1).setValue(cur + 1);
}

/* ================= Tạo đơn ================= */
function createOrder_(p) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, error: 'busy' };

  try {
    const name = String(p.name || '').trim().slice(0, 60);
    const phoneKey = digits_(p.phoneKey || p.phone);
    const items = String(p.items || '').slice(0, 1200);
    const total = Math.max(0, Math.round(Number(p.total) || 0));
    const deposit = Math.max(0, Math.round(Number(p.deposit) || 0));
    const subtotal = Math.max(0, Math.round(Number(p.subtotal) || 0));

    if (name.length < 2) return { ok: false, error: 'missing_name' };
    if (phoneKey.length < 9) return { ok: false, error: 'bad_phone' };
    if (!items) return { ok: false, error: 'empty_order' };

    const os = sheet_(TAB_ORDERS, ORDERS_HEAD);
    const t = table_(os);

    const own = ownCodeFor_(phoneKey, name);

    // chống tạo trùng: cùng SĐT + cùng tổng tiền trong 10 phút
    const iTime = t.ix('time'), iPhone = t.ix('phone'), iTotal = t.ix('total');
    for (let r = t.rows.length - 1; r >= 0 && r >= t.rows.length - 40; r--) {
      const row = t.rows[r];
      const time = row[iTime];
      if (!(time instanceof Date) || Date.now() - time.getTime() > DUPLICATE_WINDOW_MS) continue;
      if (digits_(row[iPhone]) !== phoneKey) continue;
      if (Number(row[iTotal] || 0) !== total) continue;
      return {
        ok: true,
        duplicate: true,
        order: orderFromRow_(t, row),
        ownCode: own.code,
        percent: own.percent,
        reward: own.reward,
      };
    }

    // mã đơn duy nhất
    const used = {};
    const iCode = t.ix('code');
    t.rows.forEach(function (row) {
      used[String(row[iCode] || '').trim().toUpperCase()] = true;
    });
    const code = uniqueOrderCode_(used);

    // mã giới thiệu khách đã dùng (nếu hợp lệ)
    let ref = String(p.ref || '').trim().toUpperCase();
    if (ref) {
      const refInfo = checkCode_(ref);
      if (!refInfo.ok) ref = '';
    }

    const now = new Date();
    os.appendRow([
      now,
      code,
      name,
      phoneKey,
      items,
      subtotal,
      total,
      deposit,
      'new',
      ref,
      own.code,
      String(p.server || '').slice(0, 40),
      String(p.ar || '').slice(0, 40),
      String(p.speed || '').slice(0, 40),
      String(p.accounts || '').slice(0, 40),
      String(p.note || '').slice(0, 300),
      now,
    ]);

    if (ref) bumpUses_(ref);

    const order = {
      code: code,
      time: now.toISOString(),
      name: name,
      phone: phoneKey,
      items: items,
      total: total,
      deposit: deposit,
      status: 'new',
      ref: ref,
    };

    notifyDiscord_(order, own);
    return { ok: true, order: order, ownCode: own.code, percent: own.percent, reward: own.reward };
  } finally {
    lock.releaseLock();
  }
}

function uniqueOrderCode_(used) {
  const stamp = Utilities.formatDate(new Date(), TIMEZONE, 'yyMM');
  let code = '';
  for (let i = 0; i < 40; i++) {
    code = ORDER_PREFIX + '-' + stamp + '-' + randomText_(4);
    if (!used[code]) return code;
  }
  return ORDER_PREFIX + '-' + stamp + '-' + randomText_(6);
}

function randomText_(n) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < n; i++) out += chars.charAt(Math.floor(Math.random() * chars.length));
  return out;
}

function orderFromRow_(t, row) {
  const g = function (n) {
    return row[t.ix(n)];
  };
  const time = g('time');
  return {
    code: String(g('code') || ''),
    time: time instanceof Date ? time.toISOString() : String(time || ''),
    name: String(g('customer') || ''),
    phone: String(g('phone') || ''),
    items: String(g('items') || ''),
    total: Number(g('total') || 0),
    deposit: Number(g('deposit') || 0),
    status: String(g('status') || 'new'),
    ref: String(g('ref') || ''),
  };
}

function notifyDiscord_(order, own) {
  if (!DISCORD_WEBHOOK) return;
  try {
    const content =
      '**ĐƠN MỚI ' + order.code + '**\n' +
      'Khách: ' + order.name + ' · ' + order.phone + '\n' +
      order.items + '\n' +
      'Tổng: ' + formatVnd_(order.total) + ' · Cọc: ' + formatVnd_(order.deposit) +
      (order.ref ? '\nMã giới thiệu: ' + order.ref : '') +
      (own ? '\nMã của khách: ' + own.code : '');

    UrlFetchApp.fetch(DISCORD_WEBHOOK, {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify({ username: 'Web báo giá', content: content }),
      muteHttpExceptions: true,
    });
  } catch (err) {}
}

function formatVnd_(n) {
  return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + 'đ';
}

/* ================= Lịch sử ================= */
function history_(phoneRaw) {
  const phoneKey = digits_(phoneRaw);
  if (phoneKey.length < 9) return { ok: false, error: 'bad_phone' };

  const t = table_(sheet_(TAB_ORDERS, ORDERS_HEAD));
  const iPhone = t.ix('phone');

  const orders = [];
  for (let r = t.rows.length - 1; r >= 0 && orders.length < MAX_HISTORY; r--) {
    if (digits_(t.rows[r][iPhone]) !== phoneKey) continue;
    orders.push(orderFromRow_(t, t.rows[r]));
  }

  const own = findOwn_(phoneKey);
  return {
    ok: true,
    phone: phoneKey,
    ownCode: own ? own.code : '',
    percent: own ? own.percent : DEFAULT_REF_PERCENT,
    reward: own ? own.reward : DEFAULT_REF_REWARD,
    orders: orders,
  };
}

function myRef_(phoneRaw, name) {
  const phoneKey = digits_(phoneRaw);
  if (phoneKey.length < 9) return { ok: false, error: 'bad_phone' };
  const own = ownCodeFor_(phoneKey, String(name || '').trim().slice(0, 60));
  return { ok: true, code: own.code, percent: own.percent, reward: own.reward };
}

/* ================= Quản trị (cần ADMIN_KEY) ================= */
const ALLOWED_STATUS = ['new', 'confirmed', 'paid', 'done', 'cancelled'];

function requireKey_(key) {
  return !!ADMIN_KEY && String(key || '') === ADMIN_KEY;
}

function adminOrders_(p) {
  const t = table_(sheet_(TAB_ORDERS, ORDERS_HEAD));
  const phone = digits_(p.phone);
  const status = String(p.status || '');
  const limit = Math.min(200, Math.max(1, Number(p.limit) || 50));

  const orders = [];
  for (let r = t.rows.length - 1; r >= 0 && orders.length < limit; r--) {
    const row = t.rows[r];
    if (phone && digits_(row[t.ix('phone')]) !== phone) continue;
    if (status && String(row[t.ix('status')] || '') !== status) continue;
    const o = orderFromRow_(t, row);
    o.voucher = String(row[t.ix('voucher')] || '');
    orders.push(o);
  }
  return { ok: true, orders: orders, total: t.rows.length };
}

function updateStatus_(p) {
  const code = String(p.code || '').trim().toUpperCase();
  const status = String(p.status || '').trim();
  if (!code) return { ok: false, error: 'missing_code' };
  if (ALLOWED_STATUS.indexOf(status) < 0) return { ok: false, error: 'bad_status' };

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return { ok: false, error: 'busy' };

  try {
    const sh = sheet_(TAB_ORDERS, ORDERS_HEAD);
    const t = table_(sh);
    const iCode = t.ix('code');

    for (let r = 0; r < t.rows.length; r++) {
      if (String(t.rows[r][iCode] || '').trim().toUpperCase() !== code) continue;

      sh.getRange(r + 2, t.ix('status') + 1).setValue(status);
      if (t.ix('updated') >= 0) sh.getRange(r + 2, t.ix('updated') + 1).setValue(new Date());

      // đánh dấu đã thanh toán → tự phát voucher cho người giới thiệu
      let voucher = null;
      if (status === 'paid') voucher = issueVoucher_(t, t.rows[r], sh, r + 2);

      return { ok: true, code: code, status: status, voucher: voucher };
    }
    return { ok: false, error: 'not_found' };
  } finally {
    lock.releaseLock();
  }
}

function issueVoucher_(t, row, orderSheet, rowIndex) {
  const iVoucher = t.ix('voucher');
  if (iVoucher >= 0 && row[iVoucher]) {
    return { code: String(row[iVoucher]), existing: true, percent: DEFAULT_REF_REWARD };
  }

  const ref = String(row[t.ix('ref')] || '').trim().toUpperCase();
  if (!ref) return null;

  const found = findCode_(ref);
  if (!found) return null;

  const info = codeInfo_(found);
  if (!info.ok) return null;

  const iPhone = found.table.ix('phone');
  const ownerPhone = iPhone >= 0 ? found.row[iPhone] : '';
  const voucher = createVoucher_(
    info.owner,
    ownerPhone,
    info.reward > 0 ? info.reward : DEFAULT_REF_REWARD,
    1,
    '',
    'Voucher tự phát từ đơn ' + String(row[t.ix('code')] || '')
  );

  if (iVoucher >= 0) orderSheet.getRange(rowIndex, iVoucher + 1).setValue(voucher.code);
  return voucher;
}

function createVoucher_(owner, phone, percent, maxUses, expires, note) {
  const cs = sheet_(TAB_CODES, CODES_HEAD);
  const t = table_(cs);
  const iCode = t.ix('code');

  const used = {};
  t.rows.forEach(function (row) {
    used[String(row[iCode] || '').trim().toUpperCase()] = true;
  });

  let code = '';
  for (let i = 0; i < 50; i++) {
    code = 'VC-' + randomText_(5);
    if (!used[code]) break;
  }

  const pct = Number(percent);
  const max = Number(maxUses);
  let exp = expires || '';
  if (exp) {
    const d = new Date(exp);
    exp = isNaN(d.getTime()) ? '' : d;
  }

  cs.appendRow([
    code,
    'voucher',
    String(owner || '').slice(0, 60),
    digits_(phone),
    isNaN(pct) || pct <= 0 ? DEFAULT_REF_REWARD : Math.min(100, pct),
    0,
    true,
    exp,
    isNaN(max) || max < 0 ? 1 : max,
    0,
    String(note || '').slice(0, 200),
  ]);

  return {
    code: code,
    type: 'voucher',
    owner: String(owner || ''),
    percent: isNaN(pct) || pct <= 0 ? DEFAULT_REF_REWARD : Math.min(100, pct),
    maxUses: isNaN(max) || max < 0 ? 1 : max,
  };
}

function adminVoucher_(p) {
  const percent = Number(p.percent);
  if (isNaN(percent) || percent <= 0 || percent > 100) return { ok: false, error: 'bad_percent' };
  const v = createVoucher_(
    p.owner,
    p.phone,
    percent,
    p.maxUses === '' || p.maxUses === undefined ? 1 : p.maxUses,
    p.expires,
    p.note || 'tạo từ admin'
  );
  return { ok: true, voucher: v };
}

/* ================= API ghi cũ: khách bấm "gửi mã" =================
 * Giữ lại để không phá vỡ tích hợp cũ. Web hiện dùng action=order bằng JSONP.
 * ================================================================= */
function doPost(e) {
  try {
    const p = (e && e.parameter) || {};
    if (p.action === 'claim') {
      const code = String(p.code || '').trim().toUpperCase();
      const check = code ? checkCode_(code) : { ok: false };
      if (!check.ok) return json_({ ok: false, error: 'invalid_code' });

      const cl = sheet_(TAB_CLAIMS, CLAIMS_HEAD);
      cl.appendRow([
        new Date(),
        code,
        String(p.customer || '').slice(0, 60),
        String(p.phone || '').slice(0, 20),
        Number(p.total || 0),
        String(p.items || '').slice(0, 1200),
        'new',
        String(p.note || '').slice(0, 300),
      ]);
      bumpUses_(code);
      return json_({ ok: true });
    }

    let out;
    if (p.action === 'order') out = createOrder_(p);
    else if (p.action === 'history') out = history_(p.phone);
    else if (p.action === 'myref') out = myRef_(p.phone, p.name);
    else out = { ok: false, error: 'unknown_action' };
    return json_(out);
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
