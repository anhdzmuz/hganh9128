/* =========================================================
   Logic trang báo giá — KHÔNG cần sửa file này.
   Đổi giá / text / UI: mở /admin.html
   ========================================================= */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const vnd = (n) => new Intl.NumberFormat('vi-VN').format(Math.max(0, Math.round(n))) + '₫';
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

/* ---------- Lấy cấu hình (bản nháp admin nếu có) ---------- */
function resolveSite() {
  const base = window.SITE;
  try {
    if (localStorage.getItem('site.preview') === '1') {
      const draft = JSON.parse(localStorage.getItem('site.draft') || 'null');
      if (draft && draft.services) return draft;
    }
  } catch (_) {}
  return base;
}

const SITE = resolveSite();
const SHOP = SITE.shop;
const SERVICES = SITE.services;
const PRESETS = SITE.presets || [];
const DISCOUNTS = SITE.discounts;
const SERVERS = SITE.servers;
const AR_TIERS = SITE.arTiers;
const SPEEDS = SITE.speeds;
const ACCOUNT_TIERS = SITE.accounts;
const MAPS = (SITE.maps && SITE.maps.length)
  ? SITE.maps
  : [
      { id: 'mondstadt', label: 'Mondstadt' },
      { id: 'liyue', label: 'Liyue' },
      { id: 'inazuma', label: 'Inazuma' },
      { id: 'sumeru', label: 'Sumeru' },
      { id: 'fontaine', label: 'Fontaine' },
      { id: 'natlan', label: 'Natlan' },
      { id: 'snezhnaya', label: 'Snezhnaya' },
    ];
const REF = SITE.referral || { enabled: false, codes: [], endpoint: '' };
const API = SITE.api || {};
// ưu tiên api.endpoint, sau đó referral.endpoint (cấu hình cũ)
const API_ENDPOINT = String(API.endpoint || REF.endpoint || '').trim();

/* ---------- Trạng thái ---------- */
const state = {
  server: SERVERS[0].id,
  ar: AR_TIERS[1].id,
  speed: SPEEDS[0].id,
  accounts: ACCOUNT_TIERS[0].id,
  map: MAPS[0] ? MAPS[0].id : '',
  loyal: false,
  ref: '',
  qty: Object.fromEntries(SERVICES.map((s) => [s.id, 0])),
};

let refInfo = null;   // mã hợp lệ đang áp dụng
let refError = false; // mã nhập vào nhưng không hợp lệ

/* ---------- Render text / UI ---------- */
function applyTexts() {
  const t = SITE.texts || {};
  const txt = (key, val) => {
    $$(`[data-txt="${key}"]`).forEach((el) => {
      if (val != null) el.textContent = val;
    });
  };
  const html = (key, val) => {
    $$(`[data-html="${key}"]`).forEach((el) => {
      if (val != null) el.innerHTML = val;
    });
  };

  txt('eyebrow', t.eyebrow);
  html('heroTitle', t.heroTitle);
  txt('heroLead', t.heroLead);
  txt('priceTitle', t.priceTitle);
  txt('priceNote', t.priceNote);
  txt('calcTitle', t.calcTitle);
  txt('calcNote', t.calcNote);
  txt('formTitle', t.formTitle);
  txt('formHint', t.formHint);
  txt('servicesTitle', t.servicesTitle);
  txt('servicesHint', t.servicesHint);
  txt('loyalLabel', t.loyalLabel);
  txt('loyalDesc', t.loyalDesc);
  txt('refTitle', t.refTitle);
  txt('refHint', t.refHint);
  txt('voucherText', t.voucherText);
  txt('orderBtn', t.orderBtn);
  txt('historyTitle', t.historyTitle);
  txt('historyNote', t.historyNote);
  txt('quoteTitle', t.quoteTitle);
  txt('quoteNote', t.quoteNote);
  txt('policyTitle', t.policyTitle);
  txt('policyNote', t.policyNote);
  txt('footerNote', t.footerNote);

  const stats = $('#hero-stats');
  if (stats && Array.isArray(t.stats)) {
    stats.innerHTML = t.stats
      .map((s) => `<div><strong>${s.value ?? ''}</strong>${s.label ?? ''}</div>`)
      .join('');
  }

  const policy = $('#policy-cards');
  if (policy && Array.isArray(t.policyCards)) {
    policy.innerHTML = t.policyCards
      .map(
        (c) => `<div class="panel"><h3>${c.title ?? ''}</h3><ul>${(c.items || [])
          .map((i) => `<li>${i}</li>`)
          .join('')}</ul></div>`
      )
      .join('');
  }

  const warn = $('#warn-box');
  if (warn && (t.warnTitle || t.warnText)) {
    warn.innerHTML = `<b>${t.warnTitle || ''}</b> ${t.warnText || ''}`;
  }

  // metadata + link shop
  $$('[data-shop="name"]').forEach((el) => (el.textContent = SHOP.name));
  $$('[data-shop="tagline"]').forEach((el) => (el.textContent = SHOP.tagline));
  $$('[data-shop="hotline"]').forEach((el) => (el.textContent = SHOP.hotline));
  $$('[data-shop="zalo"]').forEach((el) => (el.href = SHOP.zalo || '#'));
  $$('[data-shop="discord"]').forEach((el) => (el.href = SHOP.discord || '#'));
  $$('[data-shop="valid"]').forEach((el) => (el.textContent = SHOP.quoteValidDays));
  document.title = `Bảng giá cày thuê Genshin Impact — ${SHOP.name}`;
}

/* ---------- Dựng UI ---------- */
function buildSelect(id, items) {
  const el = $('#' + id);
  el.innerHTML = items.map((it) => `<option value="${it.id}">${it.label}</option>`).join('');
  el.addEventListener('change', () => {
    state[id] = el.value;
    update();
    save();
  });
}

function mapOptionsHtml(selected) {
  return MAPS.map(
    (m) => `<option value="${m.id}"${m.id === selected ? ' selected' : ''}>${m.label}</option>`
  ).join('');
}

function buildServiceRows() {
  const wrap = $('#svc-list');
  wrap.innerHTML = SERVICES.map(
    (s) => `
    <div class="svc" data-id="${s.id}">
      <div class="svc-main">
        <div class="svc-name"><span>${s.name}</span></div>
        <div class="svc-desc">${s.desc || ''}</div>
        <div class="svc-price">Đơn giá: <b>${vnd(s.price)}</b> / ${s.per && s.per > 1 ? `${s.per}&nbsp;${s.unit}` : s.unit}</div>
        ${
          s.map && MAPS.length
            ? `<div class="svc-map">
                 <label class="svc-map-label" for="svc-map-${s.id}">Map / Khu vực</label>
                 <select id="svc-map-${s.id}" data-map-select>${mapOptionsHtml(state.map)}</select>
               </div>`
            : ''
        }
      </div>
      <div style="display:flex;align-items:center;gap:6px">
        <div class="stepper">
          <button type="button" data-act="dec" aria-label="Giảm">−</button>
          <input type="number" min="0" step="${s.step}" value="0" data-act="qty" aria-label="${s.name}" />
          <button type="button" data-act="inc" aria-label="Tăng">+</button>
        </div>
        <span class="unit">${s.unit}</span>
      </div>
    </div>`
  ).join('');

  $$('.svc', wrap).forEach((row) => {
    const id = row.dataset.id;
    const svc = SERVICES.find((s) => s.id === id);
    const input = $('input', row);

    const setQty = (v) => {
      const n = Number(v) || 0;
      state.qty[id] = n === 0 ? 0 : clamp(n, svc.min, 99999);
      input.value = state.qty[id];
      update();
      save();
    };

    row.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (btn) {
        const act = btn.dataset.act;
        const cur = state.qty[id];
        if (act === 'inc') setQty(cur === 0 ? svc.def : cur + svc.step);
        if (act === 'dec') setQty(cur === 0 ? 0 : Math.max(0, cur - svc.step));
        return;
      }
      if (e.target.closest('.svc-map')) return;
      if (e.target.closest('.svc-main')) setQty(state.qty[id] > 0 ? 0 : svc.def);
    });

    const mapSel = $('[data-map-select]', row);
    if (mapSel) {
      mapSel.addEventListener('click', (e) => e.stopPropagation());
      mapSel.addEventListener('change', () => {
        state.map = mapSel.value;
        update();
        save();
      });
    }

    input.addEventListener('change', () => setQty(input.value));
    input.addEventListener('click', (e) => e.stopPropagation());
  });
}

function buildPresets() {
  const wrap = $('#presets');
  if (!wrap || !PRESETS.length) return;
  wrap.innerHTML = PRESETS.map(
    (p, i) => `<button type="button" class="chip" data-preset="${i}">${p.label}</button>`
  ).join('');

  wrap.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-preset]');
    if (!btn) return;
    const preset = PRESETS[Number(btn.dataset.preset)];
    state.qty = Object.fromEntries(SERVICES.map((s) => [s.id, 0]));
    Object.entries(preset.qty || {}).forEach(([id, v]) => {
      if (id in state.qty) state.qty[id] = v;
    });
    syncInputs();
    update();
    save();
    toast(`Đã chọn: ${preset.label}`);
  });
}

/* ---------- Mã giới thiệu / voucher ---------- */
function findLocalCode(code) {
  const all = (REF.codes || []).concat(window.LOCAL_REF_CODES || []);
  const c = all.find((x) => String(x.code || '').trim().toUpperCase() === code);
  if (!c) return null;
  if (c.active === false || String(c.active).toLowerCase() === 'false') return null;
  if (c.expires && new Date(c.expires) < new Date()) return null;
  if (Number(c.maxUses) > 0 && Number(c.uses || 0) >= Number(c.maxUses)) return null;
  return {
    ok: true,
    code: String(c.code).toUpperCase(),
    type: c.type || 'referral',
    percent: Number(c.percent ?? REF.percent) || 0,
    reward: Number(c.reward ?? REF.rewardPercent) || 0,
    owner: c.owner || '',
  };
}

function checkRemote(code) {
  const cb = 'refCb' + Date.now().toString(36);
  let done = false;
  const s = document.createElement('script');
  const cleanup = () => {
    delete window[cb];
    if (s.parentNode) s.remove();
  };
  window[cb] = (res) => {
    if (done) return;
    done = true;
    cleanup();
    setRefInfo(res && res.ok ? res : null, !res || !res.ok);
  };
  s.onerror = () => {
    if (done) return;
    done = true;
    cleanup();
    setRefInfo(null, true);
  };
  s.src = `${API_ENDPOINT}?action=check&code=${encodeURIComponent(code)}&callback=${cb}`;
  document.head.appendChild(s);
  setTimeout(() => {
    if (done) return;
    done = true;
    cleanup();
    setRefInfo(null, true);
  }, 8000);
}

function applyRef(raw) {
  const code = String(raw || '').trim().toUpperCase();
  state.ref = code;
  const input = $('#ref-input');
  if (input) input.value = code;

  if (!code) return setRefInfo(null, false);
  if (!REF.enabled) return setRefInfo(null, true);

  const local = findLocalCode(code);
  if (local) return setRefInfo(local, false);
  if (API_ENDPOINT) return checkRemote(code);
  return setRefInfo(null, true);
}

function setRefInfo(info, isError) {
  refInfo = info && info.ok ? info : null;
  refError = !!isError;
  renderRef();
  update();
}

function renderRef() {
  const box = $('#ref-msg');
  if (!box) return;
  const t = SITE.texts || {};
  if (refInfo) {
    const reward = refInfo.type === 'referral' && refInfo.reward > 0
      ? `<div class="ref-extra">Người giới thiệu bạn nhận voucher −${refInfo.reward}% cho đơn sau</div>`
      : '';
    box.innerHTML = `<div class="ref-ok"><span>${t.refApplied || 'Đã áp dụng'}: <b>${
      refInfo.code
    }</b> (−${refInfo.percent}%)</span><button type="button" id="ref-clear">${
      t.refRemove || 'Bỏ mã'
    }</button></div>${reward}`;
  } else if (refError) {
    box.innerHTML = `<div class="ref-bad">${t.refInvalid || 'Mã không hợp lệ.'}</div>`;
  } else {
    box.innerHTML = '';
  }
}

/* ---------- Tính toán ---------- */
function calculate() {
  const selServer = SERVERS.find((x) => x.id === state.server) || SERVERS[0];
  const selAr = AR_TIERS.find((x) => x.id === state.ar) || AR_TIERS[0];
  const selSpeed = SPEEDS.find((x) => x.id === state.speed) || SPEEDS[0];
  const selAcc = ACCOUNT_TIERS.find((x) => x.id === state.accounts) || ACCOUNT_TIERS[0];
  // map chỉ có ý nghĩa khi khách chọn dịch vụ có bật chọn map
  const mapInUse = SERVICES.some((s) => s.map && state.qty[s.id] > 0);
  const selMap = mapInUse ? MAPS.find((x) => x.id === state.map) || MAPS[0] || null : null;

  const items = SERVICES.filter((s) => state.qty[s.id] > 0).map((s) => ({
    svc: s,
    qty: state.qty[s.id],
    total: (state.qty[s.id] * s.price) / (s.per || 1),
  }));

  const subtotal = items.reduce((a, b) => a + b.total, 0);
  const dailyDays = state.qty.daily || 0;
  // Gói dài (≥7 ngày ủy thác) không thể "hỏa tốc" → bỏ hệ số tốc độ
  const speedFactor = dailyDays >= 7 ? 1 : selSpeed.factor;
  const factor = selServer.factor * selAr.factor * speedFactor * selAcc.factor;
  const afterFactors = subtotal * factor;

  const discounts = [];
  const longTerm = (DISCOUNTS.longTerm || []).find((d) => dailyDays >= d.minDays);
  if (longTerm && items.length) discounts.push({ ...longTerm, kind: 'long' });

  const combo = (DISCOUNTS.combo || []).find((d) => items.length >= d.minServices);
  if (combo) discounts.push({ ...combo, kind: 'combo' });

  if (refInfo && refInfo.percent > 0) {
    discounts.push({
      label: `${refInfo.type === 'voucher' ? 'Voucher' : 'Mã giới thiệu'} ${refInfo.code}`,
      percent: refInfo.percent,
      kind: 'ref',
    });
  }

  const pct = Math.min(30, discounts.reduce((a, d) => a + d.percent, 0));
  const discountAmount = afterFactors * (pct / 100);
  const total = Math.round((afterFactors - discountAmount) / 1000) * 1000;

  const minutes = items.reduce((a, it) => a + it.qty * it.svc.minPerUnit, 0);
  let days = Math.max(items.length ? 1 : 0, Math.ceil(minutes / (SHOP.minutesPerDay * selAcc.count)));
  if (dailyDays < 7) {
    if (state.speed === 'fast') days = Math.min(days, 2);
    if (state.speed === 'rush') days = Math.min(days, 1);
  }

  return {
    items, subtotal, factor, afterFactors, discounts, pct, discountAmount, total, days,
    selServer, selAr, selSpeed, selAcc, selMap,
  };
}

/* ---------- Render kết quả ---------- */
function renderQuote(c) {
  const lines = $('#q-lines');
  if (!c.items.length) {
    lines.innerHTML = `<div class="q-empty">Chọn ít nhất 1 dịch vụ ở cột bên trái để xem báo giá</div>`;
  } else {
    lines.innerHTML = c.items
      .map(
        (it) => `
      <div class="q-line">
        <span class="n"><b>${it.svc.name}</b> × ${it.qty} ${it.svc.unit}</span>
        <span class="v">${vnd(it.total)}</span>
      </div>`
      )
      .join('');
  }

  $('#q-subtotal').textContent = vnd(c.subtotal);

  const factorRow = $('#row-factor');
  const factorDelta = c.afterFactors - c.subtotal;
  if (Math.abs(factorDelta) >= 500) {
    factorRow.hidden = false;
    $('#q-factor-label').textContent = `Hệ số (server / AR / tốc độ / số acc) ×${c.factor.toFixed(2)}`;
    $('#q-factor').textContent = (factorDelta > 0 ? '+' : '−') + vnd(Math.abs(factorDelta));
  } else {
    factorRow.hidden = true;
  }

  const discWrap = $('#q-discounts');
  discWrap.innerHTML = c.discounts.length
    ? c.discounts
        .map(
          (d) =>
            `<div class="row disc"><span>${d.label} (−${d.percent}%)</span><b>−${vnd(
              (c.afterFactors * d.percent) / 100
            )}</b></div>`
        )
        .join('')
    : `<div class="row"><span>Chiết khấu</span><b>—</b></div>`;

  $('#q-total').textContent = c.items.length ? vnd(c.total) : '0₫';
  $('#q-context').textContent = `${c.selServer.label} · ${c.selAr.label} · ${c.selAcc.label}${c.selMap ? ' · ' + c.selMap.label : ''}`;
  $('#q-valid').textContent = `Hiệu lực ${SHOP.quoteValidDays} ngày`;

  const speedNote = $('#q-speed-note');
  const longPack = dailyDaysOf() >= 7 && state.speed !== 'normal';
  speedNote.hidden = !longPack;
  speedNote.textContent = longPack
    ? `Gói từ 7 ngày chạy theo lịch, không áp phụ phí ${state.speed === 'rush' ? 'hỏa tốc' : 'nhanh'}.`
    : '';
}

const dailyDaysOf = () => state.qty.daily || 0;

function update() {
  $$('.svc').forEach((row) => {
    const id = row.dataset.id;
    row.classList.toggle('on', state.qty[id] > 0);
    const input = $('input', row);
    if (document.activeElement !== input) input.value = state.qty[id];
  });
  const c = calculate();
  renderQuote(c);
  saveUrl();
  document.dispatchEvent(new CustomEvent('quote:update', { detail: c }));
}

/* ---------- Lưu / chia sẻ ---------- */
const LS_KEY = 'genshin-quote-v1';

function save() {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(state));
  } catch (_) {}
}

function saveUrl() {
  try {
    const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(state)))).replace(/=+$/, '');
    history.replaceState(null, '', `#q=${b64}`);
  } catch (_) {}
}

function loadState() {
  let raw = null;
  const m = location.hash.match(/^#q=(.+)$/);
  if (m) {
    try {
      raw = JSON.parse(decodeURIComponent(escape(atob(m[1]))));
    } catch (_) {}
  }
  if (!raw) {
    try {
      raw = JSON.parse(localStorage.getItem(LS_KEY) || 'null');
    } catch (_) {}
  }
  if (!raw) {
    if (PRESETS[0]) {
      Object.entries(PRESETS[0].qty || {}).forEach(([id, v]) => {
        if (id in state.qty) state.qty[id] = v;
      });
    }
    return;
  }
  // chỉ nhận id còn tồn tại (admin có thể đã xoá dịch vụ)
  const pick = (arr, id) => (arr.some((x) => x.id === id) ? id : arr[0].id);
  state.server = pick(SERVERS, raw.server);
  state.ar = pick(AR_TIERS, raw.ar);
  state.speed = pick(SPEEDS, raw.speed);
  state.accounts = pick(ACCOUNT_TIERS, raw.accounts);
  state.map = pick(MAPS, raw.map);
  state.ref = String(raw.ref || '').toUpperCase();
  if (raw.qty) {
    Object.keys(state.qty).forEach((id) => {
      if (typeof raw.qty[id] === 'number') state.qty[id] = raw.qty[id];
    });
  }
}

function syncInputs() {
  ['server', 'ar', 'speed', 'accounts'].forEach((id) => {
    const el = $('#' + id);
    if (el) el.value = state[id];
  });
  $$('[data-map-select]').forEach((el) => {
    el.value = state.map;
  });
  const loyal = $('#loyal');
  if (loyal) loyal.checked = state.loyal;
  $$('.svc').forEach((row) => {
    $('input', row).value = state.qty[row.dataset.id] ?? 0;
  });
}

/* ---------- Xuất báo giá ---------- */
function quoteText() {
  const c = calculate();
  const L = [];
  L.push(`BÁO GIÁ — ${SHOP.name.toUpperCase()}`);
  L.push(`${c.selServer.label} · ${c.selAr.label} · ${c.selSpeed.label} · ${c.selAcc.label}${c.selMap ? ' · ' + c.selMap.label : ''}`);
  if (refInfo) L.push(`Mã ${refInfo.type === 'voucher' ? 'voucher' : 'giới thiệu'}: ${refInfo.code}`);
  L.push('--------------------------------');
  c.items.forEach((it) => L.push(`• ${it.svc.name} × ${it.qty} ${it.svc.unit}: ${vnd(it.total)}`));
  L.push('--------------------------------');
  L.push(`Tạm tính: ${vnd(c.subtotal)}`);
  if (Math.abs(c.afterFactors - c.subtotal) >= 500)
    L.push(`Hệ số (×${c.factor.toFixed(2)}): ${vnd(c.afterFactors)}`);
  c.discounts.forEach((d) =>
    L.push(`Chiết khấu ${d.label} (−${d.percent}%): −${vnd((c.afterFactors * d.percent) / 100)}`)
  );
  L.push(`TỔNG: ${vnd(c.total)}`);
  L.push(`Thời gian dự kiến: ~${c.days} ngày`);
  L.push('');
  L.push(`Báo giá có hiệu lực ${SHOP.quoteValidDays} ngày. Hotline: ${SHOP.hotline}`);
  return L.join('\n');
}

async function copyText(text, msg) {
  try {
    await navigator.clipboard.writeText(text);
  } catch (_) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
  toast(msg);
}

let toastTimer;
function toast(msg) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

/* ---------- Boot ---------- */
function init() {
  applyTexts();

  buildSelect('server', SERVERS);
  buildSelect('ar', AR_TIERS);
  buildSelect('speed', SPEEDS);
  buildSelect('accounts', ACCOUNT_TIERS);
  buildServiceRows();
  buildPresets();

  loadState();
  syncInputs();

  // mã giới thiệu: ưu tiên ?ref= trên URL, sau đó mã đã lưu
  const urlRef = new URLSearchParams(location.search).get('ref');
  const initialRef = urlRef || state.ref;
  if (initialRef) applyRef(initialRef);
  else renderRef();

  $('#ref-apply').addEventListener('click', () => applyRef($('#ref-input').value));
  $('#ref-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      applyRef($('#ref-input').value);
    }
  });
  $('#ref-msg').addEventListener('click', (e) => {
    if (e.target.id === 'ref-clear') {
      $('#ref-input').value = '';
      applyRef('');
    }
  });

  $('#loyal')?.addEventListener('change', (e) => {
    state.loyal = e.target.checked;
    update();
    save();
  });

  $('#btn-reset').addEventListener('click', () => {
    state.qty = Object.fromEntries(SERVICES.map((s) => [s.id, 0]));
    update();
    save();
    toast('Đã xoá lựa chọn');
  });

  update();
}

document.addEventListener('DOMContentLoaded', init);
