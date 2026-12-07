/* =========================================================
   Trang quản trị — sửa giá / dịch vụ / text.
   Lưu nháp trên máy (localStorage) → xuất assets/prices.js → commit.
   LƯU Ý: đây là web tĩnh, mật khẩu chỉ chặn người không rành kỹ thuật.
   ========================================================= */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const KEY_DRAFT = 'site.draft';
const KEY_SESSION = 'site.auth';
const KEY_PREVIEW = 'site.preview';

const BASE = window.SITE;
const clone = (o) => JSON.parse(JSON.stringify(o));
const esc = (s) =>
  String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

let cfg = normalize(loadDraft() || clone(BASE));
let currentTab = 'services';
let saveTimer = null;

function normalize(c) {
  c.shop = c.shop || clone(BASE.shop);
  c.shop.bank = Object.assign({ name: '', number: '', holder: '' }, c.shop.bank || {});
  ['servers', 'arTiers', 'speeds', 'accounts', 'services', 'presets', 'maps'].forEach((k) => {
    if (!Array.isArray(c[k]) || (k !== 'presets' && !c[k].length)) c[k] = clone(BASE[k]);
  });
  c.discounts = c.discounts || clone(BASE.discounts);
  c.discounts.longTerm = c.discounts.longTerm || [];
  c.discounts.combo = c.discounts.combo || [];
  c.discounts.loyal = c.discounts.loyal || clone(BASE.discounts.loyal);
  c.texts = Object.assign(clone(BASE.texts), c.texts || {});
  if (!Array.isArray(c.texts.stats)) c.texts.stats = clone(BASE.texts.stats);
  if (!Array.isArray(c.texts.policyCards)) c.texts.policyCards = clone(BASE.texts.policyCards);
  c.referral = Object.assign(clone(BASE.referral), c.referral || {});
  if (!Array.isArray(c.referral.codes)) c.referral.codes = clone(BASE.referral.codes);
  c.api = Object.assign({ endpoint: '' }, clone(BASE.api || {}), c.api || {});
  c.order = Object.assign(
    { enabled: true, prefix: 'GH', autoRef: true, currency: '₫' },
    clone(BASE.order || {}),
    c.order || {}
  );
  return c;
}

function loadDraft() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY_DRAFT) || 'null');
    return d && d.services ? d : null;
  } catch (_) {
    return null;
  }
}

/* ---------- Truy cập theo đường dẫn "a.b.0.c" ---------- */
function getPath(path) {
  return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), cfg);
}
function setPath(path, val) {
  const keys = path.split('.');
  const last = keys.pop();
  let o = cfg;
  for (const k of keys) o = o[k];
  o[last] = val;
}

/* ---------- Mật khẩu ---------- */
async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/* ---------- Lưu nháp ---------- */
function markDirty() {
  const pill = $('#save-state');
  pill.textContent = 'Đang lưu…';
  pill.classList.add('dirty');
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(KEY_DRAFT, JSON.stringify(cfg));
      pill.textContent = 'Đã lưu nháp';
      pill.classList.remove('dirty');
    } catch (err) {
      pill.textContent = 'Lỗi lưu nháp';
    }
  }, 300);
}

/* ---------- Field builder ---------- */
function F(label, path, opts = {}) {
  const { type = 'text', step, wide, hint } = opts;
  return `<label class="fld-wrap${wide ? ' wide' : ''}">
    <span class="fld-lbl">${label}</span>
    <input type="${type}" data-path="${path}"${step ? ` step="${step}"` : ''} />
    ${hint ? `<span class="fld-lbl" style="margin:4px 0 0">${hint}</span>` : ''}
  </label>`;
}
function TA(label, path, wide = true) {
  return `<label class="fld-wrap${wide ? ' wide' : ''}">
    <span class="fld-lbl">${label}</span>
    <textarea data-path="${path}"></textarea>
  </label>`;
}

function fillValues(panel) {
  $$('[data-path]', panel).forEach((el) => {
    const v = getPath(el.dataset.path);
    if (el.type === 'checkbox') el.checked = !!v;
    else el.value = v ?? '';
  });
}

/* ---------- Panels ---------- */
function renderServices() {
  if (!cfg.services.length) {
    return `<div class="a-card"><p class="hintline">Chưa có dịch vụ nào. Thêm ít nhất 1 dịch vụ để trang chạy được.</p></div>
      <button class="add-row" data-add="services">+ Thêm dịch vụ</button>`;
  }
  return `
  <p class="hintline">Thứ tự trong danh sách = thứ tự hiện trên trang. Dùng ↑ ↓ để đổi, 🗑 để xoá.</p>
  ${cfg.services
    .map(
      (s, i) => `
    <div class="a-card">
      <div class="a-card-head">
        <h3>${esc(s.name || '(chưa đặt tên)')}</h3>
        <span class="spacer"></span>
        <div class="row-actions">
          <button class="icon-btn" data-move="services.${i}|-1" title="Lên">↑</button>
          <button class="icon-btn" data-move="services.${i}|1" title="Xuống">↓</button>
          <button class="icon-btn del" data-del="services.${i}" title="Xoá">🗑</button>
        </div>
      </div>
      <div class="a-grid">
        ${F('Tên dịch vụ', `services.${i}.name`)}
        ${F('Đơn giá (đồng)', `services.${i}.price`, { type: 'number', step: 1000 })}
        ${F('Giá tính cho … đơn vị (1 = mỗi đơn vị)', `services.${i}.per`, { type: 'number' })}
        ${F('Đơn vị hiển thị', `services.${i}.unit`)}
        ${F('Số lượng nhỏ nhất', `services.${i}.min`, { type: 'number' })}
        ${F('Bước tăng', `services.${i}.step`, { type: 'number' })}
        ${F('Giá trị khi bấm chọn', `services.${i}.def`, { type: 'number' })}
        ${F('Phút công / đơn vị (tính ETA)', `services.${i}.minPerUnit`, { type: 'number', step: 0.5 })}
        ${TA('Mô tả ngắn', `services.${i}.desc`)}
      </div>
      <label class="toggle-row" style="margin-top:10px">
        <input type="checkbox" data-path="services.${i}.map" /> Hiện ô chọn <b>Map / Khu vực</b> trong thẻ dịch vụ này
      </label>
    </div>`
    )
    .join('')}
  <button class="add-row" data-add="services">+ Thêm dịch vụ</button>`;
}

function renderMaps() {
  if (!cfg.maps.length) {
    return `<div class="a-card"><p class="hintline">Chưa có map nào. Thêm ít nhất 1 map để dropdown trên web hoạt động.</p></div>
      <button class="add-row" data-add="maps">+ Thêm map</button>`;
  }
  return `
  <p class="hintline">Danh sách này hiện thành dropdown <b>Map / Khu vực</b> trên web, giống chọn Server. Thứ tự ở đây = thứ tự trong dropdown.</p>
  ${cfg.maps
    .map(
      (m, i) => `
    <div class="a-card">
      <div class="a-card-head">
        <h3>${esc(m.label || '(chưa đặt tên)')}</h3>
        <span class="spacer"></span>
        <div class="row-actions">
          <button class="icon-btn" data-move="maps.${i}|-1" title="Lên">↑</button>
          <button class="icon-btn" data-move="maps.${i}|1" title="Xuống">↓</button>
          <button class="icon-btn del" data-del="maps.${i}" title="Xoá">🗑</button>
        </div>
      </div>
      <div class="a-grid">
        ${F('Tên map', `maps.${i}.label`)}
        ${F('Mã map (không dấu, không cách)', `maps.${i}.id`)}
      </div>
    </div>`
    )
    .join('')}
  <button class="add-row" data-add="maps">+ Thêm map</button>`;
}

function renderShop() {
  const s = cfg.shop;
  return `
  <div class="a-card">
    <div class="a-card-head"><h3>Thông tin hiển thị</h3></div>
    <div class="a-grid">
      ${F('Tên shop', 'shop.name')}
      ${F('Dòng giới thiệu (dưới logo)', 'shop.tagline')}
      ${F('Hotline / Zalo hiển thị', 'shop.hotline')}
      ${F('Link Zalo', 'shop.zalo')}
      ${F('Link Discord', 'shop.discord')}
      ${F('Số ngày hiệu lực báo giá', 'shop.quoteValidDays', { type: 'number' })}
      ${F('Phút công mỗi ngày (tính ETA)', 'shop.minutesPerDay', { type: 'number' })}
    </div>
  </div>

  <div class="a-card">
    <div class="a-card-head"><h3>Thông tin chuyển khoản</h3></div>
    <p class="hintline">Hiện trong nội dung xác nhận đơn mà khách copy gửi shop. Để trống nếu không muốn hiện.</p>
    <div class="a-grid">
      ${F('Ngân hàng / ví', 'shop.bank.name')}
      ${F('Số tài khoản', 'shop.bank.number')}
      ${F('Chủ tài khoản', 'shop.bank.holder')}
    </div>
  </div>

  <div class="a-card">
    <div class="a-card-head"><h3>Đổi mật khẩu quản trị</h3></div>
    <div class="a-grid">
      <label class="fld-wrap"><span class="fld-lbl">Mật khẩu mới</span><input type="password" id="new-pass" /></label>
      <label class="fld-wrap"><span class="fld-lbl">Nhập lại</span><input type="password" id="new-pass2" /></label>
      <label class="fld-wrap" style="display:flex;align-items:flex-start"><button class="btn primary" id="btn-change-pass" type="button">Đổi mật khẩu</button></label>
    </div>
    <p class="hintline" style="margin-top:10px">Mật khẩu lưu dưới dạng hash SHA-256. Nhớ xuất <code>prices.js</code> rồi commit, không thì lần sau mở lại sẽ về mật khẩu cũ.</p>
  </div>`;
}

function factorGroup(key, title, hasCount = false) {
  return `
  <div class="a-card">
    <div class="a-card-head"><h3>${title}</h3></div>
    <p class="hintline">Nhãn hiện trên dropdown · Hệ số nhân vào giá.</p>
    ${cfg[key]
      .map(
        (it, i) => `
      <div class="a-grid" style="margin-bottom:10px">
        ${F('Nhãn', `${key}.${i}.label`)}
        ${F('Hệ số', `${key}.${i}.factor`, { type: 'number', step: 0.01 })}
        ${hasCount ? F('Số account', `${key}.${i}.count`, { type: 'number' }) : ''}
        <div class="row-actions" style="padding-bottom:4px">
          <button class="icon-btn del" data-del="${key}.${i}" title="Xoá">🗑</button>
        </div>
      </div>`
      )
      .join('')}
    <button class="add-row" data-add="${key}">+ Thêm dòng</button>
  </div>`;
}

function renderFactors() {
  return `
  <p class="hintline">Hệ số nhân dồn: giá cuối = tạm tính × server × AR × tốc độ × số account.</p>
  ${factorGroup('servers', 'Server')}
  ${factorGroup('arTiers', 'Adventure Rank')}
  ${factorGroup('speeds', 'Tốc độ giao')}
  ${factorGroup('accounts', 'Số account', true)}`;
}

const qtyToStr = (q) => Object.entries(q || {}).map(([k, v]) => `${k}:${v}`).join(', ');
function parseQty(str) {
  const o = {};
  String(str).split(',').forEach((p) => {
    const [k, v] = p.split(':').map((x) => (x || '').trim());
    if (k && v && !isNaN(Number(v))) o[k] = Number(v);
  });
  return o;
}

function renderPresets() {
  const ids = cfg.services.map((s) => s.id).join(', ');
  return `
  <p class="hintline">Cú pháp: <code>id:số lượng, id:số lượng</code> · id hiện có: <code>${ids}</code></p>
  ${cfg.presets
    .map(
      (p, i) => `
    <div class="a-card">
      <div class="a-card-head">
        <h3>${esc(p.label || 'Gói mới')}</h3>
        <span class="spacer"></span>
        <button class="icon-btn del" data-del="presets.${i}" title="Xoá">🗑</button>
      </div>
      <div class="a-grid">
        ${F('Tên nút', `presets.${i}.label`)}
        <label class="fld-wrap wide">
          <span class="fld-lbl">Dịch vụ trong gói</span>
          <input type="text" data-preset-qty="${i}" />
        </label>
      </div>
    </div>`
    )
    .join('')}
  <button class="add-row" data-add="presets">+ Thêm gói</button>`;
}

function renderDiscounts() {
  const d = cfg.discounts;
  const block = (key, title, note) => `
    <div class="a-card">
      <div class="a-card-head"><h3>${title}</h3></div>
      <p class="hintline">${note}</p>
      ${d[key]
        .map(
          (it, i) => `
        <div class="a-grid" style="margin-bottom:10px">
          ${F(key === 'longTerm' ? 'Từ … ngày' : 'Từ … dịch vụ', `discounts.${key}.${i}.${key === 'longTerm' ? 'minDays' : 'minServices'}`, { type: 'number' })}
          ${F('% giảm', `discounts.${key}.${i}.percent`, { type: 'number' })}
          ${F('Nhãn hiện trên báo giá', `discounts.${key}.${i}.label`)}
          <div class="row-actions" style="padding-bottom:4px">
            <button class="icon-btn del" data-del="discounts.${key}.${i}" title="Xoá">🗑</button>
          </div>
        </div>`
        )
        .join('')}
      <button class="add-row" data-add="discounts.${key}">+ Thêm mức</button>
    </div>`;

  return `
  <p class="hintline">Chiết khấu cộng dồn nhưng chặn trần 30%.</p>
  ${block('longTerm', 'Chiết khấu gói dài', 'Tính theo số ngày của dịch vụ “Ủy thác hàng ngày”.')}
  ${block('combo', 'Chiết khấu combo', 'Tính theo số dịch vụ khác nhau khách chọn.')}`;
}

function renderTexts() {
  const t = cfg.texts;

  const cards = t.policyCards
    .map(
      (c, i) => `
    <div class="a-card">
      <div class="a-card-head">
        <h3>Khối ${i + 1}</h3>
        <span class="spacer"></span>
        <button class="icon-btn del" data-del="texts.policyCards.${i}" title="Xoá">🗑</button>
      </div>
      <div class="a-grid">
        ${F('Tiêu đề', `texts.policyCards.${i}.title`)}
        <label class="fld-wrap wide">
          <span class="fld-lbl">Nội dung — mỗi dòng là 1 gạch đầu dòng (cho phép thẻ &lt;b&gt;)</span>
          <textarea data-lines="texts.policyCards.${i}.items" style="min-height:96px"></textarea>
        </label>
      </div>
    </div>`
    )
    .join('');

  return `
  <div class="a-card">
    <div class="a-card-head"><h3>Phần đầu trang (hero)</h3></div>
    <div class="a-grid">
      ${F('Nhãn nhỏ phía trên', 'texts.eyebrow')}
      <label class="fld-wrap wide"><span class="fld-lbl">Tiêu đề lớn — cho phép HTML, dùng &lt;em&gt; để tô vàng, &lt;br&gt; để xuống dòng</span>
        <textarea data-path="texts.heroTitle"></textarea></label>
      ${TA('Đoạn mô tả', 'texts.heroLead')}
    </div>
  </div>

  <div class="a-card">
    <div class="a-card-head"><h3>Tiêu đề các mục</h3></div>
    <div class="a-grid">
      ${F('Mục báo giá — tiêu đề', 'texts.calcTitle')}
      ${F('Mục báo giá — ghi chú', 'texts.calcNote')}
      ${F('Khối 1 — tiêu đề', 'texts.formTitle')}
      ${F('Khối 1 — ghi chú', 'texts.formHint')}
      ${F('Khối 2 — tiêu đề', 'texts.servicesTitle')}
      ${F('Khối 2 — ghi chú', 'texts.servicesHint')}
      ${F('Hộp báo giá — tiêu đề', 'texts.quoteTitle')}
      ${F('Hộp báo giá — ghi chú', 'texts.quoteNote')}
    </div>
  </div>

  <div class="a-card">
    <div class="a-card-head"><h3>Mục chính sách</h3></div>
    <div class="a-grid">
      ${F('Tiêu đề mục', 'texts.policyTitle')}
      ${F('Ghi chú mục', 'texts.policyNote')}
    </div>
    <div class="sub-block">
      ${cards}
      <button class="add-row" data-add="texts.policyCards">+ Thêm khối</button>
    </div>
  </div>

  <div class="a-card">
    <div class="a-card-head"><h3>Khối cảnh báo &amp; footer</h3></div>
    <div class="a-grid">
      ${F('Cảnh báo — tiêu đề', 'texts.warnTitle')}
      ${TA('Cảnh báo — nội dung (cho phép HTML)', 'texts.warnText')}
      ${F('Footer — ghi chú', 'texts.footerNote')}
    </div>
  </div>

  <div class="a-card">
    <div class="a-card-head"><h3>Đơn hàng &amp; tra cứu</h3></div>
    <div class="a-grid">
      ${F('Nút tạo đơn', 'texts.orderBtn')}
      ${F('Tiêu đề hộp tạo đơn', 'texts.orderTitle')}
      ${F('Ghi chú trong hộp tạo đơn', 'texts.orderHint')}
      ${F('Thông báo khi tạo đơn xong', 'texts.orderSuccess')}
      ${F('Ghi chú dưới mã đơn', 'texts.orderNote')}
      ${F('Cảnh báo khi chưa nối API', 'texts.orderNoApi')}
      ${F('Tiêu đề mã giới thiệu của khách', 'texts.refShareTitle')}
      ${F('Mô tả mã giới thiệu của khách', 'texts.refShareNote')}
      ${F('Tiêu đề mục tra cứu', 'texts.historyTitle')}
      ${F('Ghi chú mục tra cứu', 'texts.historyNote')}
    </div>
  </div>`;
}

function renderExport() {
  return `
  <div class="a-card">
    <div class="a-card-head"><h3>Đưa thay đổi lên web thật</h3></div>
    <div class="note-box">
      <b>Cách chuẩn:</b>
      <ol>
        <li>Bấm <b>Tải prices.js</b> → file <code>prices.js</code> được tải về máy.</li>
        <li>Mở repo GitHub → thư mục <code>assets</code> → <b>Add file → Upload files</b> → chọn file vừa tải, ghi đè <code>assets/prices.js</code> → Commit.</li>
        <li>Đợi ~1 phút, GitHub Pages tự cập nhật.</li>
      </ol>
    </div>
    <div class="export-grid" style="margin-top:12px">
      <button class="btn primary" id="btn-download">Tải prices.js</button>
      <button class="btn" id="btn-copy-js">Copy nội dung prices.js</button>
      <button class="btn" id="btn-json">Tải bản sao lưu .json</button>
      <label class="btn" style="cursor:pointer">Nhập từ .json<input type="file" id="file-json" accept=".json,application/json" hidden /></label>
      <button class="btn ghost" id="btn-reset">Khôi phục bản trong file</button>
    </div>
  </div>

  <div class="a-card">
    <div class="a-card-head"><h3>Xem trước trên máy này</h3></div>
    <label class="toggle-row">
      <input type="checkbox" id="preview-toggle" />
      Áp dụng bản nháp cho trang chính (chỉ trình duyệt này)
    </label>
    <p class="hintline" style="margin-top:10px">Bật xong mở <a href="index.html" target="_blank" rel="noopener" style="color:var(--gold)">index.html</a> để xem. Khách truy cập máy khác vẫn thấy giá trong file.</p>
  </div>`;
}

function renderReferral() {
  const r = cfg.referral;
  return `
  <p class="hintline">Cả hai bên cùng có lợi: người được giới thiệu giảm ngay, người giới thiệu nhận voucher cho đơn sau.</p>
  <div class="a-card">
    <div class="a-card-head"><h3>Quy tắc chung</h3></div>
    <div class="a-grid">
      ${F('% giảm cho người được giới thiệu', 'referral.percent', { type: 'number' })}
      ${F('% voucher cho người giới thiệu', 'referral.rewardPercent', { type: 'number' })}
      ${F('Lời nhắn dưới ô nhập mã', 'referral.voucherNote')}
    </div>
    <p class="hintline" style="margin-top:10px">Ô <b>API endpoint</b> nằm ở tab <b>Đơn hàng</b> (dùng chung cho kiểm tra mã + tạo đơn + lịch sử).</p>
    <label class="toggle-row" style="margin-top:12px">
      <input type="checkbox" data-path="referral.enabled" /> Bật ô nhập mã ngoài trang
    </label>
    <p class="hintline" style="margin-top:10px">Chưa có API thì mã nằm trong <code>prices.js</code> — ai xem source cũng đọc được, và không chặn được dùng lại. Có API (hướng dẫn trong <code>HUONG-DAN-API.md</code>) thì mã được xác thực thật, đếm được lượt.</p>
  </div>

  <div class="a-card">
    <div class="a-card-head"><h3>Danh sách mã (${r.codes.length})</h3></div>
    <p class="hintline">Mỗi khách quen 1 mã riêng. Mã ngẫu nhiên để khách không đoán được mã của nhau.</p>
    ${r.codes
      .map(
        (c, i) => `
      <div class="a-grid" style="margin-bottom:14px;border-bottom:1px dashed var(--line);padding-bottom:12px">
        ${F('Mã', `referral.codes.${i}.code`)}
        <label class="fld-wrap">
          <span class="fld-lbl">Loại</span>
          <select data-path="referral.codes.${i}.type">
            <option value="referral">Mã giới thiệu</option>
            <option value="voucher">Voucher</option>
          </select>
        </label>
        ${F('Chủ mã (tên khách)', `referral.codes.${i}.owner`)}
        ${F('% giảm cho người nhập', `referral.codes.${i}.percent`, { type: 'number' })}
        ${F('% voucher cho chủ mã', `referral.codes.${i}.reward`, { type: 'number' })}
        ${F('Hết hạn (YYYY-MM-DD)', `referral.codes.${i}.expires`)}
        ${F('Giới hạn lượt (0 = không)', `referral.codes.${i}.maxUses`, { type: 'number' })}
        <div class="row-actions" style="padding-bottom:4px">
          <button class="icon-btn" data-gen="${i}" title="Tạo mã ngẫu nhiên">🎲</button>
          <button class="icon-btn del" data-del="referral.codes.${i}" title="Xoá">🗑</button>
        </div>
      </div>`
      )
      .join('')}
    <button class="add-row" data-add="referral.codes">+ Thêm mã</button>
  </div>

  <div class="a-card">
    <div class="a-card-head"><h3>Quy trình phát voucher</h3></div>
    <div class="note-box">
      <ol>
        <li>B mở link <code>?ref=MÃ-CỦA-A</code> → thấy giảm ${r.percent}% → tạo đơn (có mã đơn) → gửi shop.</li>
        <li>Shop thu tiền của B.</li>
        <li>Hệ thống tự sinh mã giới thiệu riêng cho B (dạng <code>GT-XXXX</code>) — B chia sẻ tiếp cho người khác.</li>
        <li>Nếu muốn tặng voucher cho A: vào tab <b>Đơn hàng</b> → mục <b>Tạo voucher</b>, hoặc để hệ thống tự phát khi đơn của B chuyển <b>Đã thanh toán</b>.</li>
      </ol>
    </div>
  </div>`;
}

function renderOrders() {
  const api = cfg.api || {};
  const connected = String(api.endpoint || '').trim() ? 'Đã nhập endpoint' : 'Chưa kết nối';
  return `
  <p class="hintline">Đơn lưu online trên Google Sheet. Tại đây xem đơn, đổi trạng thái và phát voucher — không cần mở Sheet.</p>

  <div class="a-card">
    <div class="a-card-head"><h3>1. Kết nối</h3><span class="spacer"></span><span class="pill" id="adm-conn-state">${connected}</span></div>
    <div class="a-grid">
      ${F('API endpoint — URL Apps Script kết thúc bằng /exec', 'api.endpoint', { wide: true })}
      <label class="fld-wrap wide">
        <span class="fld-lbl">Khoá admin (ADMIN_KEY trong Code.gs) — chỉ lưu trên máy này, không nằm trong prices.js</span>
        <input type="password" id="adm-key" autocomplete="off" />
      </label>
    </div>
    <div class="row-actions" style="margin-top:10px">
      <button class="btn primary" id="adm-connect" type="button">Lưu &amp; kiểm tra kết nối</button>
    </div>
    <div id="adm-conn-msg" class="hintline" style="margin-top:8px"></div>
    <div class="note-box" style="margin-top:12px">
      <b>Chưa có backend?</b> Làm theo <code>HUONG-DAN-API.md</code> (5 phút): tạo Google Sheet → dán
      <code>apps-script/Code.gs</code> → chạy <code>setup()</code> → Deploy Web app → dán URL vào ô trên.
      Nhớ đổi <code>ADMIN_KEY</code> trong code và nhập đúng chuỗi đó ở đây.
    </div>
  </div>

  <div class="a-card">
    <div class="a-card-head"><h3>2. Đơn gần đây</h3><span class="spacer"></span>
      <button class="btn sm" id="adm-refresh" type="button">Tải đơn</button>
    </div>
    <div class="adm-filter">
      <input type="tel" id="adm-phone" placeholder="Lọc theo SĐT (trống = tất cả)" />
      <select id="adm-status-filter">
        <option value="">Mọi trạng thái</option>
        <option value="new">Chờ xác nhận</option>
        <option value="confirmed">Đã xác nhận</option>
        <option value="paid">Đã thanh toán</option>
        <option value="done">Hoàn thành</option>
        <option value="cancelled">Đã huỷ</option>
      </select>
    </div>
    <div id="adm-orders"><p class="hintline">Bấm “Tải đơn” để xem.</p></div>
  </div>

  <div class="a-card">
    <div class="a-card-head"><h3>3. Tạo voucher</h3></div>
    <p class="hintline">Voucher dùng 1 lần, gửi cho khách quen / người giới thiệu. Khi đơn có mã giới thiệu chuyển sang <b>Đã thanh toán</b>, hệ thống tự phát voucher cho chủ mã.</p>
    <div class="a-grid">
      <label class="fld-wrap"><span class="fld-lbl">Tên khách nhận</span><input id="vc-owner" type="text" maxlength="60" /></label>
      <label class="fld-wrap"><span class="fld-lbl">SĐT (không bắt buộc)</span><input id="vc-phone" type="tel" maxlength="15" /></label>
      <label class="fld-wrap"><span class="fld-lbl">% giảm</span><input id="vc-percent" type="number" min="1" max="100" value="${Number(cfg.referral.rewardPercent) || 5}" /></label>
      <label class="fld-wrap"><span class="fld-lbl">Số lần dùng</span><input id="vc-max" type="number" min="1" value="1" /></label>
      <label class="fld-wrap"><span class="fld-lbl">Hết hạn (YYYY-MM-DD, trống = không)</span><input id="vc-expires" type="text" placeholder="2026-12-31" /></label>
    </div>
    <div class="row-actions" style="margin-top:10px">
      <button class="btn primary" id="vc-create" type="button">Tạo voucher</button>
    </div>
    <div id="vc-result" style="margin-top:10px"></div>
  </div>

  <div class="a-card">
    <div class="a-card-head"><h3>4. Tuỳ chọn</h3></div>
    <div class="a-grid">
      ${F('Tiền tố mã đơn (ví dụ GH → GH-2607-8K3F)', 'order.prefix')}
    </div>
    <label class="toggle-row" style="margin-top:12px">
      <input type="checkbox" data-path="order.enabled" /> Cho phép khách tạo đơn trên web
    </label>
    <label class="toggle-row" style="margin-top:8px">
      <input type="checkbox" data-path="order.autoRef" /> Tự sinh mã giới thiệu cho khách ở đơn đầu
    </label>
  </div>

  <div class="a-card">
    <div class="a-card-head"><h3>5. Thông báo Discord</h3></div>
    <p class="hintline">Để nhận thông báo đơn mới: dán webhook vào <code>DISCORD_WEBHOOK</code> trong <code>apps-script/Code.gs</code> rồi deploy <b>New version</b>. Webhook không lộ ra phía khách.</p>
  </div>`;
}

/* ---------- Quản trị đơn (runtime, gọi API) ---------- */
const ORDER_STATUS = {
  new: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  paid: 'Đã thanh toán',
  done: 'Hoàn thành',
  cancelled: 'Đã huỷ',
};

function adminKey() {
  return localStorage.getItem('site.adminKey') || '';
}
function adminEndpoint() {
  return String((cfg.api && cfg.api.endpoint) || (BASE.api && BASE.api.endpoint) || '').trim();
}
function money(n) {
  return new Intl.NumberFormat('vi-VN').format(Math.max(0, Math.round(Number(n) || 0))) + '₫';
}
function shortDate(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return String(iso || '');
  const p = (x) => String(x).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function apiJson(action, params) {
  return new Promise((resolve, reject) => {
    const base = adminEndpoint();
    if (!base) return reject(new Error('chưa nhập API endpoint'));
    const cb = '__adm' + Math.random().toString(36).slice(2);
    const s = document.createElement('script');
    let done = false;
    let timer = null;
    const cleanup = () => {
      if (timer) clearTimeout(timer);
      try {
        delete window[cb];
      } catch (_) {}
      if (s.parentNode) s.remove();
    };
    const finish = (fn, arg) => {
      if (done) return;
      done = true;
      cleanup();
      fn(arg);
    };
    window[cb] = (res) => finish(resolve, res);
    s.onerror = () => finish(reject, new Error('không gọi được API (kiểm tra URL / quyền truy cập)'));
    timer = setTimeout(() => finish(reject, new Error('hết thời gian chờ')), 20000);

    const qs = Object.entries(Object.assign({ action, callback: cb, t: Date.now() }, params))
      .filter(([, v]) => v !== undefined && v !== null && v !== '')
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
      .join('&');
    s.src = base + (base.includes('?') ? '&' : '?') + qs;
    document.head.appendChild(s);
  });
}

function orderCardHtml(o) {
  const opts = Object.entries(ORDER_STATUS)
    .map(([v, label]) => `<option value="${v}"${o.status === v ? ' selected' : ''}>${label}</option>`)
    .join('');
  const voucher = o.voucher
    ? `<div class="adm-order-voucher">Voucher: <b>${esc(o.voucher)}</b></div>`
    : '';
  return `
  <div class="adm-order">
    <div class="adm-order-top">
      <b class="adm-order-code">${esc(o.code)}</b>
      <span class="pill">${esc(ORDER_STATUS[o.status] || o.status)}</span>
    </div>
    <div class="adm-order-meta">${shortDate(o.time)} · ${esc(o.name)} · ${esc(o.phone)}</div>
    <div class="adm-order-items">${esc(o.items)}</div>
    <div class="adm-order-meta">Tổng <b>${money(o.total)}</b>${
      o.ref ? ` · Mã GT: <b>${esc(o.ref)}</b>` : ''
    }</div>
    ${voucher}
    <div class="adm-order-actions">
      <select data-status-for="${esc(o.code)}">${opts}</select>
      <button class="btn sm primary" data-save-status="${esc(o.code)}" type="button">Lưu trạng thái</button>
    </div>
  </div>`;
}

async function loadAdminOrders(panel) {
  const box = $('#adm-orders', panel);
  box.innerHTML = '<p class="hintline">Đang tải…</p>';
  try {
    const res = await apiJson('adminorders', {
      key: adminKey(),
      phone: $('#adm-phone', panel).value.trim(),
      status: $('#adm-status-filter', panel).value,
      limit: 50,
    });
    if (!res || !res.ok) throw new Error(res && res.error === 'unauthorized' ? 'sai khoá admin' : (res && res.error) || 'lỗi');
    if (!res.orders.length) {
      box.innerHTML = '<p class="hintline">Không có đơn nào khớp.</p>';
      return;
    }
    box.innerHTML = res.orders.map(orderCardHtml).join('');
  } catch (e) {
    box.innerHTML = `<p class="hintline" style="color:var(--danger)">Lỗi: ${esc(e.message)}</p>`;
  }
}

async function saveOrderStatus(panel, code) {
  const sel = panel.querySelector(`[data-status-for="${code}"]`);
  if (!sel) return;
  try {
    const res = await apiJson('setstatus', { key: adminKey(), code, status: sel.value });
    if (!res || !res.ok) throw new Error(res && res.error === 'unauthorized' ? 'sai khoá admin' : (res && res.error) || 'lỗi');
    if (res.voucher) {
      toast(`Đã cập nhật. Voucher cho người giới thiệu: ${res.voucher.code} (−${res.voucher.percent}%)`);
    } else {
      toast('Đã cập nhật trạng thái');
    }
    loadAdminOrders(panel);
  } catch (e) {
    toast('Lỗi: ' + e.message);
  }
}

async function createVoucherUI(panel) {
  const out = $('#vc-result', panel);
  const owner = $('#vc-owner', panel).value.trim();
  const percent = Number($('#vc-percent', panel).value);
  if (!owner) return toast('Nhập tên khách nhận voucher');
  if (!percent || percent <= 0 || percent > 100) return toast('% giảm phải từ 1 đến 100');

  out.innerHTML = '<p class="hintline">Đang tạo…</p>';
  try {
    const res = await apiJson('adminvoucher', {
      key: adminKey(),
      owner,
      phone: $('#vc-phone', panel).value.trim(),
      percent,
      maxUses: $('#vc-max', panel).value || 1,
      expires: $('#vc-expires', panel).value.trim(),
    });
    if (!res || !res.ok) throw new Error(res && res.error === 'unauthorized' ? 'sai khoá admin' : (res && res.error) || 'lỗi');

    const v = res.voucher;
    const baseUrl = location.href.split(/[?#]/)[0].replace(/admin\.html?$/i, '');
    const msg = `Voucher ${v.code} — giảm ${v.percent}% cho đơn tiếp theo. Nhập mã ở ô "Mã giới thiệu / voucher" trên web: ${baseUrl}`;
    out.innerHTML = `
      <div class="note-box">
        <b style="font-size:16px;color:var(--gold)">${esc(v.code)}</b> — giảm ${v.percent}% · ${v.maxUses} lần dùng
        <div class="hintline" style="margin-top:6px">${esc(msg)}</div>
        <div class="row-actions" style="margin-top:8px">
          <button class="btn sm" type="button" data-copy-text="${esc(msg)}">Copy lời nhắn</button>
        </div>
      </div>`;
    toast('Đã tạo voucher ' + v.code);
  } catch (e) {
    out.innerHTML = `<p class="hintline" style="color:var(--danger)">Lỗi: ${esc(e.message)}</p>`;
  }
}

function initOrdersPanel(panel) {
  const keyInput = $('#adm-key', panel);
  if (keyInput) keyInput.value = adminKey();

  $('#adm-connect', panel).addEventListener('click', async () => {
    localStorage.setItem('site.adminKey', keyInput.value.trim());
    const msg = $('#adm-conn-msg', panel);
    msg.textContent = 'Đang kiểm tra…';
    msg.style.color = '';
    try {
      const res = await apiJson('adminorders', { key: adminKey(), limit: 1 });
      if (!res || !res.ok) throw new Error(res && res.error === 'unauthorized' ? 'sai khoá admin' : (res && res.error) || 'lỗi');
      msg.textContent = `Kết nối OK — Sheet đang có ${res.total} đơn.`;
      msg.style.color = 'var(--teal)';
      $('#adm-conn-state', panel).textContent = 'Đã kết nối';
    } catch (e) {
      msg.textContent = 'Không kết nối được: ' + e.message;
      msg.style.color = 'var(--danger)';
      $('#adm-conn-state', panel).textContent = 'Lỗi kết nối';
    }
  });

  $('#adm-refresh', panel).addEventListener('click', () => loadAdminOrders(panel));
  $('#adm-phone', panel).addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      loadAdminOrders(panel);
    }
  });

  if (!panel.dataset.bound) {
    panel.addEventListener('click', (e) => {
      const save = e.target.closest('[data-save-status]');
      if (save) return saveOrderStatus(panel, save.dataset.saveStatus);
      const copyBtn = e.target.closest('[data-copy-text]');
      if (copyBtn) return copy(copyBtn.dataset.copyText, 'Đã copy');
    });
    panel.dataset.bound = '1';
  }

  $('#vc-create', panel).addEventListener('click', () => createVoucherUI(panel));
}

/* ---------- Render ---------- */
const RENDERERS = {
  services: renderServices,
  maps: renderMaps,
  shop: renderShop,
  factors: renderFactors,
  presets: renderPresets,
  discounts: renderDiscounts,
  referral: renderReferral,
  orders: renderOrders,
  texts: renderTexts,
  export: renderExport,
};

function render(tab = currentTab) {
  currentTab = tab;
  $$('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
  $$('.tab-panel').forEach((p) => p.classList.toggle('on', p.dataset.panel === tab));

  const panel = $(`.tab-panel[data-panel="${tab}"]`);
  panel.innerHTML = RENDERERS[tab]();
  fillValues(panel);

  // giá trị đặc biệt
  if (tab === 'presets') {
    $$('[data-preset-qty]', panel).forEach((el) => {
      const i = Number(el.dataset.presetQty);
      el.value = qtyToStr(cfg.presets[i].qty);
    });
  }
  if (tab === 'texts') {
    $$('[data-lines]', panel).forEach((el) => {
      el.value = (getPath(el.dataset.lines) || []).join('\n');
    });
  }
  if (tab === 'export') {
    const t = $('#preview-toggle');
    t.checked = localStorage.getItem(KEY_PREVIEW) === '1';
    t.addEventListener('change', () => {
      localStorage.setItem(KEY_PREVIEW, t.checked ? '1' : '0');
      toast(t.checked ? 'Đã bật xem trước bằng bản nháp' : 'Đã tắt xem trước');
    });
  }
  if (tab === 'orders') initOrdersPanel(panel);
}

/* ---------- Thêm / xoá / đổi thứ tự ---------- */
const DEFAULTS = {
  servers: () => ({ id: uid('sv'), label: 'Server mới', factor: 1 }),
  arTiers: () => ({ id: uid('ar'), label: 'AR mới', factor: 1 }),
  speeds: () => ({ id: uid('sp'), label: 'Tốc độ mới', factor: 1 }),
  accounts: () => ({ id: uid('ac'), label: 'Account mới', factor: 1, count: 1 }),
  services: () => ({
    id: uid('svc'),
    name: 'Dịch vụ mới',
    desc: '',
    price: 10000,
    per: 1,
    unit: 'lượt',
    min: 1,
    step: 1,
    def: 1,
    minPerUnit: 30,
    map: false,
  }),
  presets: () => ({ label: 'Gói mới', qty: {} }),
  maps: () => ({ id: uid('map'), label: 'Map mới' }),
  'discounts.longTerm': () => ({ minDays: 7, percent: 5, label: 'Gói mới' }),
  'discounts.combo': () => ({ minServices: 2, percent: 5, label: 'Combo mới' }),
  'texts.stats': () => ({ value: '0', label: 'mô tả' }),
  'texts.policyCards': () => ({ title: 'Khối mới', items: ['Nội dung...'] }),
  'referral.codes': () => ({
    code: 'GT-' + Math.random().toString(36).slice(2, 7).toUpperCase(),
    type: 'referral',
    owner: '',
    percent: cfg.referral.percent,
    reward: cfg.referral.rewardPercent,
    active: true,
    expires: '',
    maxUses: 0,
    note: '',
  }),
};

const uid = (p) => `${p}_${Math.random().toString(36).slice(2, 8)}`;

function addItem(path) {
  const list = getPath(path);
  const make = DEFAULTS[path];
  if (!Array.isArray(list) || !make) return;
  list.push(make());
  render();
  markDirty();
  toast('Đã thêm — nhớ điền nội dung');
}

function deleteItem(path) {
  const keys = path.split('.');
  const idx = Number(keys.pop());
  const list = getPath(keys.join('.'));
  if (!Array.isArray(list)) return;

  const protectedLists = ['servers', 'arTiers', 'speeds', 'accounts', 'maps'];
  if (protectedLists.includes(keys.join('.')) && list.length <= 1) {
    return toast('Cần giữ ít nhất 1 dòng ở mục này');
  }
  if (!confirm(`Xoá mục này? Hành động không hoàn tác được (bản nháp vẫn còn cho tới khi bạn khôi phục).`)) return;

  const removed = list.splice(idx, 1)[0];
  if (keys.join('.') === 'services' && removed?.id) {
    Object.values(cfg.presets).forEach((p) => {
      if (p.qty) delete p.qty[removed.id];
    });
  }
  render();
  markDirty();
  toast('Đã xoá');
}

function moveItem(path, delta) {
  const keys = path.split('.');
  const idx = Number(keys.pop());
  const list = getPath(keys.join('.'));
  const j = idx + delta;
  if (!Array.isArray(list) || j < 0 || j >= list.length) return;
  [list[idx], list[j]] = [list[j], list[idx]];
  render();
  markDirty();
}

/* ---------- Sự kiện ---------- */
function bindEvents() {
  $$('#tabs button').forEach((b) =>
    b.addEventListener('click', () => render(b.dataset.tab))
  );

  // nhập liệu
  $('#panels').addEventListener('input', (e) => {
    const el = e.target;
    if (el.dataset.path) {
      let v;
      if (el.type === 'checkbox') v = el.checked;
      else if (el.type === 'number') v = el.value === '' ? 0 : Number(el.value);
      else v = el.value;
      setPath(el.dataset.path, v);
      // cập nhật tiêu đề card ngay khi đổi tên dịch vụ
      if (/\.name$/.test(el.dataset.path) || /\.label$/.test(el.dataset.path)) {
        const h = el.closest('.a-card')?.querySelector('.a-card-head h3');
        if (h) h.textContent = v || '(chưa đặt tên)';
      }
      markDirty();
      return;
    }
    if (el.dataset.presetQty) {
      const i = Number(el.dataset.presetQty);
      cfg.presets[i].qty = parseQty(el.value);
      markDirty();
    }
  });

  // dòng nhiều giá trị (mỗi dòng 1 item)
  $('#panels').addEventListener('change', (e) => {
    const el = e.target;
    if (el.dataset.lines) {
      const items = el.value.split('\n').map((s) => s.trim()).filter(Boolean);
      setPath(el.dataset.lines, items);
      markDirty();
    }
    if (el.dataset.presetQty) {
      const i = Number(el.dataset.presetQty);
      cfg.presets[i].qty = parseQty(el.value);
      markDirty();
    }
  });

  // nút hành động
  $('#panels').addEventListener('click', (e) => {
    const add = e.target.closest('[data-add]');
    if (add) return addItem(add.dataset.add);

    const del = e.target.closest('[data-del]');
    if (del) return deleteItem(del.dataset.del);

    const gen = e.target.closest('[data-gen]');
    if (gen) {
      const i = Number(gen.dataset.gen);
      const c = cfg.referral.codes[i];
      c.code = 'GT-' + Math.random().toString(36).slice(2, 7).toUpperCase();
      render();
      markDirty();
      toast('Đã tạo mã mới: ' + c.code);
      return;
    }

    const mv = e.target.closest('[data-move]');
    if (mv) {
      const [path, delta] = mv.dataset.move.split('|');
      return moveItem(path, Number(delta));
    }

    if (e.target.id === 'btn-change-pass') {
      const p1 = $('#new-pass').value;
      const p2 = $('#new-pass2').value;
      if (p1.length < 6) return toast('Mật khẩu cần ít nhất 6 ký tự');
      if (p1 !== p2) return toast('Hai lần nhập không khớp');
      sha256Hex(p1).then((h) => {
        cfg.shop.adminPassHash = h;
        markDirty();
        $('#new-pass').value = '';
        $('#new-pass2').value = '';
        toast('Đã đổi mật khẩu (nhớ xuất prices.js)');
      });
      return;
    }

    if (e.target.id === 'btn-download') return download('prices.js', pricesJs());
    if (e.target.id === 'btn-copy-js') return copy(pricesJs(), 'Đã copy nội dung prices.js');
    if (e.target.id === 'btn-json') return download('site-backup.json', JSON.stringify(cfg, null, 2));
    if (e.target.id === 'btn-reset') {
      if (!confirm('Khôi phục toàn bộ về bản trong file assets/prices.js?')) return;
      cfg = clone(BASE);
      localStorage.setItem(KEY_DRAFT, JSON.stringify(cfg));
      render();
      toast('Đã khôi phục bản gốc');
      return;
    }
  });

  // nhập JSON
  $('#panels').addEventListener('change', (e) => {
    if (e.target.id !== 'file-json') return;
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        if (!data.services || !data.shop) throw new Error('Sai cấu trúc');
        cfg = data;
        localStorage.setItem(KEY_DRAFT, JSON.stringify(cfg));
        render();
        toast('Đã nhập cấu hình');
      } catch (err) {
        toast('File JSON không hợp lệ');
      }
    };
    reader.readAsText(file);
  });

  $('#btn-logout').addEventListener('click', () => {
    sessionStorage.removeItem(KEY_SESSION);
    location.reload();
  });
}

/* ---------- Tiện ích ---------- */
function pricesJs() {
  return 'window.SITE = ' + JSON.stringify(cfg, null, 2) + ';\n';
}

function download(filename, text) {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  toast(`Đã tải ${filename}`);
}

async function copy(text, msg) {
  try {
    await navigator.clipboard.writeText(text);
  } catch (_) {
    const ta = document.createElement('textarea');
    ta.value = text;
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
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}

/* ---------- Khởi động ---------- */
let appReady = false;
function showApp() {
  $('#login').hidden = true;
  $('#app').hidden = false;
  if (appReady) return; // tránh gắn sự kiện 2 lần
  appReady = true;
  render('services');
  bindEvents();
}

function initLogin() {
  $('#login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = $('#login-msg');
    const pass = $('#pass').value;
    try {
      const h = await sha256Hex(pass);
      if (h === cfg.shop.adminPassHash) {
        sessionStorage.setItem(KEY_SESSION, '1');
        msg.textContent = '';
        showApp();
      } else {
        msg.textContent = 'Sai mật khẩu.';
        $('#pass').select();
      }
    } catch (err) {
      msg.textContent = 'Trình duyệt chặn mã hoá (cần HTTPS hoặc localhost). Mở bằng GitHub Pages hoặc live server.';
    }
  });

  if (sessionStorage.getItem(KEY_SESSION) === '1') showApp();
}

document.addEventListener('DOMContentLoaded', initLogin);
