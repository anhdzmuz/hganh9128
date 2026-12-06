/* =========================================================
   HỆ THỐNG ĐƠN HÀNG — mã đơn, lịch sử, mã giới thiệu tự sinh
   ---------------------------------------------------------
   Chạy ở 2 chế độ:
   - Có api.endpoint (Google Apps Script) → lưu đơn thật trên Sheet
   - Chưa có endpoint → lưu tạm trên trình duyệt (demo)
   Không cần sửa file này. Cấu hình ở prices.js → mục api / order.
   ========================================================= */

const ORDER_API = String((SITE.api && SITE.api.endpoint) || '').trim();
const ORDER_CFG = Object.assign({ enabled: true, prefix: 'GH', autoRef: true }, SITE.order || {});
const OT = SITE.texts || {};

const LS_ORDERS = 'site.localOrders';
const LS_CODES = 'site.localCodes';
const LS_INFO = 'site.orderInfo';

/* Mã tự sinh ở chế độ demo — app.js đọc biến này để xác thực */
window.LOCAL_REF_CODES = readLS(LS_CODES, []);

const STATUS_LABEL = {
  new: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  paid: 'Đã thanh toán',
  done: 'Hoàn thành',
  cancelled: 'Đã huỷ',
  demo: 'Chưa gửi shop',
};

/* ---------- Tiện ích ---------- */
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function readLS(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key) || 'null');
    return v == null ? fallback : v;
  } catch (_) {
    return fallback;
  }
}
function writeLS(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch (_) {}
}
function pageUrl() {
  return location.href.split(/[?#]/)[0];
}
function inviteLink(code) {
  return code ? `${pageUrl()}?ref=${encodeURIComponent(code)}` : '';
}
function digits(s) {
  return String(s || '').replace(/[^\d+]/g, '');
}
const RAND_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function randCode(n) {
  let out = '';
  const buf = new Uint32Array(n);
  if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(buf);
  for (let i = 0; i < n; i++) {
    const r = buf[i] || Math.floor(Math.random() * 1e9);
    out += RAND_ALPHABET[r % RAND_ALPHABET.length];
  }
  return out;
}
function orderCode(prefix) {
  const d = new Date();
  const yy = String(d.getFullYear()).slice(2);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${prefix || 'GH'}-${yy}${mm}-${randCode(4)}`;
}
function fmtDate(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return String(iso || '');
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
function statusBadge(status) {
  const cls = STATUS_LABEL[status] ? status : 'new';
  return `<span class="hist-badge ${cls}">${STATUS_LABEL[status] || esc(status || '')}</span>`;
}

/* ---------- Gọi API (JSONP — Apps Script chặn CORS/POST) ---------- */
function apiCall(action, params) {
  return new Promise((resolve, reject) => {
    if (!ORDER_API) return reject(new Error('no_api'));
    const cb = 'ordcb_' + Math.random().toString(36).slice(2);
    const script = document.createElement('script');
    let done = false;
    let timer = null;

    const cleanup = () => {
      if (timer) clearTimeout(timer);
      try {
        delete window[cb];
      } catch (_) {}
      if (script.parentNode) script.remove();
    };
    const finish = (fn, arg) => {
      if (done) return;
      done = true;
      cleanup();
      fn(arg);
    };

    window[cb] = (res) => finish(resolve, res);
    script.onerror = () => finish(reject, new Error('network'));
    timer = setTimeout(() => finish(reject, new Error('timeout')), 20000);

    const qs = Object.entries(Object.assign({ action, callback: cb, t: Date.now() }, params))
      .filter(([, v]) => v !== undefined && v !== null && v !== '')
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
      .join('&');

    script.src = ORDER_API + (ORDER_API.includes('?') ? '&' : '?') + qs;
    document.head.appendChild(script);
  });
}

/* ---------- Chế độ demo: lưu trên máy ---------- */
function localCreateOrder(p) {
  const orders = readLS(LS_ORDERS, []);
  const code = orderCode(ORDER_CFG.prefix);
  const own = localOwnCode(p.phone, p.name);
  const order = {
    code,
    time: new Date().toISOString(),
    name: p.name,
    phone: p.phone,
    phoneKey: p.phoneKey,
    total: p.total,
    deposit: p.deposit,
    items: p.items,
    ref: p.ref || '',
    status: 'demo',
    note: p.note || '',
  };
  orders.push(order);
  writeLS(LS_ORDERS, orders);
  return {
    ok: true,
    demo: true,
    order,
    ownCode: own.code,
    percent: Number(own.percent),
    reward: Number(own.reward),
  };
}
function localOwnCode(phone, name) {
  const key = digits(phone);
  const found = window.LOCAL_REF_CODES.find((c) => digits(c.phone) === key);
  if (found) return found;
  const c = {
    code: 'GT-' + randCode(4),
    type: 'referral',
    owner: name,
    phone: key,
    percent: Number(SITE.referral.percent) || 0,
    reward: Number(SITE.referral.rewardPercent) || 0,
    active: true,
    maxUses: 0,
  };
  window.LOCAL_REF_CODES.push(c);
  writeLS(LS_CODES, window.LOCAL_REF_CODES);
  return c;
}
function localHistory(phone) {
  const key = digits(phone);
  const orders = readLS(LS_ORDERS, [])
    .filter((o) => digits(o.phone || o.phoneKey) === key)
    .sort((a, b) => new Date(b.time) - new Date(a.time));
  const own = window.LOCAL_REF_CODES.find((c) => digits(c.phone) === key);
  return {
    ok: true,
    demo: true,
    phone: key,
    ownCode: own ? own.code : '',
    percent: own ? Number(own.percent) : Number(SITE.referral.percent) || 0,
    reward: own ? Number(own.reward) : Number(SITE.referral.rewardPercent) || 0,
    orders,
  };
}

/* ---------- Tạo đơn ---------- */
function createOrder(p) {
  if (!ORDER_API) return Promise.resolve(localCreateOrder(p));
  return apiCall('order', p).then((res) => {
    if (!res || res.ok !== true) throw new Error((res && res.error) || 'failed');
    return res;
  });
}

/* ---------- Modal ---------- */
function orderPayload(c, info) {
  return {
    name: info.name,
    phone: info.phone,
    phoneKey: digits(info.phone),
    note: info.note,
    items: c.items.map((it) => `${it.svc.name} ×${it.qty} ${it.svc.unit}`).join('; '),
    subtotal: Math.round(c.subtotal),
    total: Math.round(c.total),
    deposit: Math.round(c.deposit),
    server: c.selServer.label,
    ar: c.selAr.label,
    speed: c.selSpeed.label,
    accounts: c.selAcc.label,
    ref: (refInfo && refInfo.code) || '',
  };
}

function formHtml(c) {
  const info = readLS(LS_INFO, {});
  return `
    <h3 id="om-title">${esc(OT.orderTitle || 'Tạo đơn — nhận mã đơn')}</h3>
    <p class="hint">${esc(OT.orderHint || '')}</p>
    <div class="om-summary">
      <div><span>Tổng cộng</span><b>${vnd(c.total)}</b></div>
      <div><span>Đặt cọc ${Number(SHOP.depositPercent) || 50}%</span><b>${vnd(c.deposit)}</b></div>
    </div>
    <label class="om-field">
      <span>Tên / tên nhân vật</span>
      <input id="om-name" maxlength="60" autocomplete="name" placeholder="Ví dụ: Nguyễn An — AR 58" value="${esc(info.name || '')}" />
    </label>
    <label class="om-field">
      <span>Số điện thoại / Zalo</span>
      <input id="om-phone" type="tel" inputmode="tel" maxlength="15" autocomplete="tel" placeholder="09xx xxx xxx" value="${esc(info.phone || '')}" />
    </label>
    <label class="om-field">
      <span>Ghi chú cho shop (không bắt buộc)</span>
      <textarea id="om-note" maxlength="300" placeholder="Server, giờ chạy, yêu cầu riêng...">${esc(info.note || '')}</textarea>
    </label>
    <div class="om-err" id="om-err"></div>
    <div class="om-actions">
      <button class="btn primary" id="om-submit" type="button">Tạo đơn &amp; nhận mã</button>
      <button class="btn ghost" type="button" data-close>Để sau</button>
    </div>`;
}

function openOrderModal() {
  const c = calculate();
  if (!c.items.length) return toast('Chọn ít nhất 1 dịch vụ trước đã nhé');
  if (ORDER_CFG.enabled === false) return toast('Shop đang tạm ngưng nhận đơn online');

  const modal = $('#order-modal');
  $('#om-body').innerHTML = formHtml(c);
  modal.hidden = false;
  document.body.style.overflow = 'hidden';

  const nameEl = $('#om-name');
  const phoneEl = $('#om-phone');
  (nameEl.value ? phoneEl : nameEl).focus();

  $('#om-submit').addEventListener('click', () => {
    const name = nameEl.value.trim();
    const phone = phoneEl.value.trim();
    const key = digits(phone);
    const err = $('#om-err');

    if (name.length < 2) return (err.textContent = 'Nhập tên (ít nhất 2 ký tự).');
    if (key.replace(/\D/g, '').length < 9) return (err.textContent = 'Số điện thoại chưa đúng (ít nhất 9 số).');

    const info = { name, phone, note: $('#om-note').value.trim() };
    writeLS(LS_INFO, info);

    const btn = $('#om-submit');
    btn.disabled = true;
    btn.textContent = 'Đang tạo đơn…';
    err.textContent = '';

    const payload = orderPayload(c, info);
    createOrder(payload)
      .then((res) => renderSuccess(res, payload))
      .catch((e) => {
        btn.disabled = false;
        btn.textContent = 'Tạo đơn & nhận mã';
        err.textContent =
          e.message === 'timeout'
            ? 'Máy chủ không phản hồi. Thử lại, hoặc gửi báo giá qua Zalo.'
            : 'Không tạo được đơn. Kiểm tra mạng rồi thử lại, hoặc nhắn shop qua Zalo.';
      });
  });
}

function confirmText(o, res) {
  const bank = SHOP.bank || {};
  const L = [];
  L.push(`XÁC NHẬN ĐƠN — ${String(SHOP.name || '').toUpperCase()}`);
  L.push(`Mã đơn: ${o.code}`);
  L.push(`Khách: ${o.name || ''}`);
  L.push(`SĐT: ${o.phone || ''}`);
  L.push('--------------------------------');
  L.push(o.items || '');
  L.push('--------------------------------');
  L.push(`Tổng: ${vnd(Number(o.total) || 0)}`);
  L.push(`Đặt cọc ${Number(SHOP.depositPercent) || 50}%: ${vnd(Number(o.deposit) || 0)}`);
  if (o.ref) L.push(`Mã giới thiệu đã dùng: ${o.ref}`);
  if (bank.number) {
    L.push('');
    L.push(`Chuyển khoản: ${bank.number}${bank.name ? ' — ' + bank.name : ''}`);
    if (bank.holder) L.push(`Chủ TK: ${bank.holder}`);
    L.push(`Nội dung CK: ${o.code} ${o.phone || ''}`.trim());
  }
  L.push('');
  L.push('Shop xác nhận mã đơn rồi mình chuyển cọc nhé.');
  return L.join('\n');
}

function renderSuccess(res, payload) {
  const o = res.order || {};
  const own = res.ownCode || '';
  const percent = res.percent ?? (SITE.referral.percent || 0);
  const reward = res.reward ?? (SITE.referral.rewardPercent || 0);
  const text = confirmText(o, res);
  const link = inviteLink(own);

  $('#om-body').innerHTML = `
    <h3 id="om-title">Đã tạo đơn ${o.code ? '· ' + esc(o.code) : ''}</h3>
    <p class="hint">${esc(OT.orderSuccess || '')}</p>
    <div class="om-code"><span>Mã đơn</span><strong id="om-code">${esc(o.code || '')}</strong></div>
    <div class="om-summary">
      <div><span>Tổng cộng</span><b>${vnd(Number(o.total) || 0)}</b></div>
      <div><span>Đặt cọc</span><b>${vnd(Number(o.deposit) || 0)}</b></div>
    </div>
    <div class="om-actions">
      <button class="btn primary" type="button" data-act="copy-confirm" data-text="${esc(text)}">Sao chép nội dung xác nhận</button>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <button class="btn" type="button" data-act="zalo" data-text="${esc(text)}">Gửi Zalo</button>
        <button class="btn" type="button" data-act="discord" data-text="${esc(text)}">Gửi Discord</button>
      </div>
      <button class="btn ghost" type="button" data-act="copy-code" data-text="${esc(o.code || '')}">Chỉ copy mã đơn</button>
    </div>
    ${
      own
        ? `<div class="om-ref">
            <b>${esc(OT.refShareTitle || 'Mã giới thiệu của bạn')}: ${esc(own)}</b>
            <div>${esc(OT.refShareNote || '')}
              <br />Bạn được voucher <b>−${reward}%</b>, bạn bè nhập mã được giảm <b>−${percent}%</b>.</div>
            <div class="om-link">
              <input id="om-link" readonly value="${esc(link)}" />
              <button class="btn sm" type="button" data-act="copy-link" data-text="${esc(link)}">Copy</button>
            </div>
          </div>`
        : ''
    }
    <p class="om-note">${esc(OT.orderNote || '')}${
      res.demo
        ? `<br /><b style="color:var(--danger)">${esc(OT.orderNoApi || '')}</b>`
        : ''
    }</p>
    <div class="om-actions" style="margin-top:12px">
      <button class="btn ghost" type="button" data-close>Đóng</button>
    </div>`;
}

function closeModal() {
  const modal = $('#order-modal');
  if (!modal) return;
  modal.hidden = true;
  document.body.style.overflow = '';
  $('#om-body').innerHTML = '';
}

/* ---------- Tra cứu lịch sử ---------- */
function lookup(phone) {
  const key = digits(phone);
  const msg = $('#hist-msg');
  const list = $('#hist-orders');
  const refBox = $('#hist-ref');

  if (key.replace(/\D/g, '').length < 9) {
    msg.textContent = 'Nhập số điện thoại đã dùng khi tạo đơn.';
    msg.classList.add('bad');
    list.innerHTML = '';
    refBox.hidden = true;
    return;
  }

  msg.classList.remove('bad');
  msg.textContent = 'Đang tra cứu…';
  list.innerHTML = '';

  const run = ORDER_API ? apiCall('history', { phone: key }) : Promise.resolve(localHistory(key));
  run
    .then((res) => {
      if (!res || !res.ok) throw new Error(res && res.error);
      const orders = res.orders || [];
      msg.textContent = orders.length
        ? `Tìm thấy ${orders.length} đơn.`
        : 'Chưa có đơn nào với số điện thoại này.';

      if (res.ownCode) {
        const link = inviteLink(res.ownCode);
        refBox.hidden = false;
        refBox.innerHTML = `
          <b>Mã giới thiệu của bạn: ${esc(res.ownCode)}</b> · bạn bè giảm ${res.percent}% · bạn nhận voucher ${res.reward}%
          <div class="om-link">
            <input readonly value="${esc(link)}" />
            <button class="btn sm" type="button" data-copy-link="${esc(link)}">Copy</button>
          </div>`;
      } else {
        refBox.hidden = true;
      }

      list.innerHTML = orders
        .map((o) => {
          const t = confirmText(o, res);
          return `
          <div class="hist-order">
            <div class="hist-order-top">
              <span class="hist-order-code">${esc(o.code)}</span>
              ${statusBadge(o.status)}
            </div>
            <div class="hist-order-meta">${fmtDate(o.time)} · Tổng ${vnd(Number(o.total) || 0)} · Cọc ${vnd(
              Number(o.deposit) || 0
            )}</div>
            <div class="hist-order-items">${esc(o.items || '')}</div>
            <div class="hist-order-actions">
              <button class="btn sm" type="button" data-copy-confirm="${esc(t)}">Copy xác nhận</button>
            </div>
          </div>`;
        })
        .join('');
    })
    .catch(() => {
      msg.textContent = 'Không tra cứu được. Kiểm tra mạng rồi thử lại.';
      msg.classList.add('bad');
    });
}

function bindHistory() {
  const input = $('#hist-phone');
  const saved = readLS(LS_INFO, {});
  if (input && saved.phone) input.value = saved.phone;

  $('#hist-search').addEventListener('click', () => {
    if (input) {
      writeLS(LS_INFO, Object.assign(saved, { phone: input.value.trim() }));
      lookup(input.value);
    }
  });
  if (input) {
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        $('#hist-search').click();
      }
    });
  }
  $('#hist-orders').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-copy-confirm]');
    if (btn) copyText(btn.dataset.copyConfirm, 'Đã copy nội dung xác nhận');
  });
  $('#hist-ref').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-copy-link]');
    if (btn) copyText(btn.dataset.copyLink, 'Đã copy link giới thiệu');
  });
}

/* ---------- Khởi động ---------- */
function initOrders() {
  const btn = $('#btn-order');
  if (btn) {
    btn.addEventListener('click', openOrderModal);
    const c = calculate();
    btn.disabled = !c.items.length;
  }

  $('#order-modal').addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('#order-modal').hidden) closeModal();
  });

  // nút trong modal (uỷ quyền 1 lần — không bị nhân đôi khi tạo nhiều đơn)
  $('#om-body').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const act = btn.dataset.act;
    const text = btn.dataset.text || '';
    if (act === 'copy-confirm') return copyText(text, 'Đã copy nội dung xác nhận — dán vào Zalo/Discord');
    if (act === 'copy-code') return copyText(text, 'Đã copy mã đơn');
    if (act === 'copy-link') return copyText(text, 'Đã copy link giới thiệu');
    if (act === 'zalo') {
      copyText(text, 'Đã copy nội dung — đang mở Zalo');
      if (SHOP.zalo) window.open(SHOP.zalo, '_blank', 'noopener');
      return;
    }
    if (act === 'discord') {
      copyText(text, 'Đã copy nội dung — đang mở Discord');
      if (SHOP.discord) window.open(SHOP.discord, '_blank', 'noopener');
    }
  });

  bindHistory();
}

document.addEventListener('quote:update', (e) => {
  const btn = $('#btn-order');
  if (btn) btn.disabled = !(e.detail && e.detail.items.length);
});

document.addEventListener('DOMContentLoaded', initOrders);
