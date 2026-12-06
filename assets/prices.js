/* =========================================================
   BẢNG GIÁ — SỬA MỌI CON SỐ Ở ĐÂY, KHÔNG CẦN ĐỘNG VÀO CODE KHÁC
   Đơn vị tiền: VND
   ========================================================= */

const SHOP = {
  name: 'Genshin Cày Thuê',
  tagline: 'Bảng giá công khai — báo giá tự động trong 10 giây',
  hotline: '09xx xxx xxx',
  zalo: 'https://zalo.me/09xxxxxxxx',
  discord: 'https://discord.gg/xxxxxxx',
  // Thời gian làm việc / giờ công mỗi ngày cho 1 rig (dùng để tính ETA)
  minutesPerDay: 240,
  depositPercent: 50,
  quoteValidDays: 7,
};

/* ---------- Tuỳ chọn toàn cục (hệ số nhân) ---------- */
const SERVERS = [
  { id: 'asia', label: 'Asia', factor: 1.0 },
  { id: 'eu',   label: 'Châu Âu (EU)', factor: 1.0 },
  { id: 'na',   label: 'Bắc Mỹ (NA)', factor: 1.05 },
  { id: 'tw',   label: 'TW / HK / MO', factor: 1.05 },
];

const AR_TIERS = [
  { id: 'ar1',  label: 'AR 1 – 35',  factor: 0.95, note: 'World level thấp' },
  { id: 'ar2',  label: 'AR 36 – 45', factor: 1.00, note: 'Tiêu chuẩn' },
  { id: 'ar3',  label: 'AR 46 – 55', factor: 1.00, note: 'Tiêu chuẩn' },
  { id: 'ar4',  label: 'AR 56 – 60', factor: 1.10, note: 'Quái khoẻ, tốn thời gian hơn' },
];

const SPEEDS = [
  { id: 'normal', label: 'Thường (3–7 ngày)',  factor: 1.0 },
  { id: 'fast',   label: 'Nhanh (trong 48h)',  factor: 1.2 },
  { id: 'rush',   label: 'Hỏa tốc (trong 24h)', factor: 1.5 },
];

const ACCOUNT_TIERS = [
  { id: 'acc1', label: '1 account',  factor: 1.0,  count: 1 },
  { id: 'acc2', label: '2 account',  factor: 1.94, count: 2 },
  { id: 'acc3', label: '3 account trở lên', factor: 2.82, count: 3 },
];

/* ---------- Danh mục dịch vụ ----------
   price     : đơn giá
   unit      : nhãn đơn vị
   per       : (tuỳ chọn) giá tính cho mỗi bao nhiêu đơn vị — bỏ trống = 1
   min/step  : giá trị nhỏ nhất và bước tăng
   def       : giá trị mặc định khi khách tick chọn
   minPerUnit: số phút công để tính ETA (tính theo 1 đơn vị)
------------------------------------------- */
const SERVICES = [
  {
    id: 'daily', name: 'Ủy thác hàng ngày',
    desc: '4 ủy thác + nhận thưởng BP + quán rượu + điểm danh Hoyolab',
    price: 8000, unit: 'ngày', min: 1, step: 1, def: 7, minPerUnit: 20,
  },
  {
    id: 'resin', name: 'Đốt nhựa',
    desc: 'Dùng hết nhựa mỗi ngày, farm theo yêu cầu (tinh luyện / sách / vàng)',
    price: 1200, per: 60, unit: 'nhựa', min: 60, step: 60, def: 120, minPerUnit: 1.5,
  },
  {
    id: 'domain', name: 'Farm thánh di vật',
    desc: 'Chạy domain theo set khách chỉ định, giữ lại đồ có substat tốt',
    price: 500, unit: 'lượt', min: 20, step: 20, def: 40, minPerUnit: 3,
  },
  {
    id: 'leyline', name: 'Ley Line (nhựa vàng / xanh)',
    desc: 'Farm Mora hoặc sách kinh nghiệm',
    price: 900, unit: 'lượt', min: 20, step: 20, def: 40, minPerUnit: 2.5,
  },
  {
    id: 'weekly', name: 'Boss tuần',
    desc: '3 boss tuần, chọn boss theo nhu cầu nâng thiên phú',
    price: 12000, unit: 'lượt', min: 1, step: 1, def: 3, minPerUnit: 8,
  },
  {
    id: 'abyss', name: 'La Hoàn Thâm Cảnh',
    desc: 'Full 9 sao tầng 9–12, có quay video bằng chứng từng tầng',
    price: 180000, unit: 'lần', min: 1, step: 1, def: 1, minPerUnit: 90,
  },
  {
    id: 'explore', name: 'Khám phá map 100%',
    desc: 'Mở rương, thần đồng, dịch chuyển, nhiệm vụ thế giới trong vùng',
    price: 280000, unit: 'vùng', min: 1, step: 1, def: 1, minPerUnit: 240,
  },
  {
    id: 'quest', name: 'Nhiệm vụ Ma Thần / Thế Giới',
    desc: 'Chạy theo đúng thứ tự, không skip thoại nếu khách yêu cầu',
    price: 45000, unit: 'nhiệm vụ', min: 1, step: 1, def: 1, minPerUnit: 45,
  },
  {
    id: 'bp', name: 'Cày Battle Pass',
    desc: 'Làm hết nhiệm vụ BP tuần + sự kiện',
    price: 20000, unit: 'cấp', min: 5, step: 5, def: 10, minPerUnit: 12,
  },
];

/* ---------- Gói nhanh (bấm 1 lần là có báo giá mẫu) ---------- */
const PRESETS = [
  { label: 'Gói tuần', qty: { daily: 7, resin: 120 } },
  { label: 'Gói tháng', qty: { daily: 30, resin: 120 } },
  { label: 'La Hoàn 9★', qty: { abyss: 1 } },
  { label: 'Khám phá map', qty: { explore: 1 } },
  { label: 'Farm thánh di vật', qty: { domain: 120 } },
  { label: 'Cày Battle Pass', qty: { bp: 20, daily: 7 } },
];

/* ---------- Chiết khấu ---------- */
const DISCOUNTS = {
  // Gói dài: áp dụng theo số ngày của dịch vụ "Ủy thác hàng ngày"
  longTerm: [
    { minDays: 30, percent: 12, label: 'Gói tháng (≥30 ngày)' },
    { minDays: 14, percent: 8,  label: 'Gói 2 tuần (≥14 ngày)' },
    { minDays: 7,  percent: 5,  label: 'Gói tuần (≥7 ngày)' },
  ],
  // Combo: số dịch vụ khác nhau được chọn
  combo: [
    { minServices: 5, percent: 8, label: 'Combo 5+ dịch vụ' },
    { minServices: 3, percent: 5, label: 'Combo 3+ dịch vụ' },
  ],
  // Khách quen (tick tay)
  loyal: { percent: 5, label: 'Khách quen / giới thiệu' },
};
