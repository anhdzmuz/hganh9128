/* =========================================================
   CẤU HÌNH WEBSITE — file duy nhất cần sửa.
   Mẹo: mở /admin.html, đăng nhập, sửa bằng giao diện rồi tải file này về.
   ========================================================= */
window.SITE = {
  version: 2,

  /* ---------- Kết nối API ----------
     URL Google Apps Script (kết thúc bằng /exec). Để trống = chỉ chạy chế độ demo:
     không tạo được đơn, không lưu lịch sử. Xem HUONG-DAN-API.md
  ----------------------------------- */
  api: {
    endpoint: '',
  },

  /* ---------- Tạo đơn ---------- */
  order: {
    enabled: true,
    prefix: 'GH',
    autoRef: true,     // tự sinh mã giới thiệu cho khách ở đơn đầu tiên
    currency: '₫',
  },

  /* ---------- Thông tin shop ---------- */
  shop: {
    name: 'Genshin Cày Thuê',
    tagline: 'Bảng giá công khai — báo giá tự động trong 10 giây',
    hotline: '09xx xxx xxx',
    zalo: 'https://zalo.me/09xxxxxxxx',
    discord: 'https://discord.gg/xxxxxxx',
    minutesPerDay: 240,      // giờ công mỗi ngày để tính ETA
    depositPercent: 50,      // % đặt cọc
    quoteValidDays: 7,       // số ngày hiệu lực báo giá
    // Thông tin chuyển khoản — hiện trong nội dung xác nhận đơn
    bank: {
      name: '',
      number: '',
      holder: '',
    },
    // SHA-256 của mật khẩu admin. Mặc định: caythue2026 (đổi trong /admin.html)
    adminPassHash: '727661ac00f498014a9a0dc7cfadc30d329490fb567d612f56e3181da6bef71b',
  },

  /* ---------- Hệ số ---------- */
  servers: [
    { id: 'asia', label: 'Asia', factor: 1.0 },
    { id: 'eu', label: 'Châu Âu (EU)', factor: 1.0 },
    { id: 'na', label: 'Bắc Mỹ (NA)', factor: 1.05 },
    { id: 'tw', label: 'TW / HK / MO', factor: 1.05 },
  ],

  arTiers: [
    { id: 'ar1', label: 'AR 1 – 35', factor: 0.95 },
    { id: 'ar2', label: 'AR 36 – 45', factor: 1.0 },
    { id: 'ar3', label: 'AR 46 – 55', factor: 1.0 },
    { id: 'ar4', label: 'AR 56 – 60', factor: 1.1 },
  ],

  speeds: [
    { id: 'normal', label: 'Thường (3–7 ngày)', factor: 1.0 },
    { id: 'fast', label: 'Nhanh (trong 48h)', factor: 1.2 },
    { id: 'rush', label: 'Hỏa tốc (trong 24h)', factor: 1.5 },
  ],

  accounts: [
    { id: 'acc1', label: '1 account', factor: 1.0, count: 1 },
    { id: 'acc2', label: '2 account', factor: 1.94, count: 2 },
    { id: 'acc3', label: '3 account trở lên', factor: 2.82, count: 3 },
  ],

  /* ---------- Danh mục dịch vụ ----------
     price / (per||1) = giá mỗi đơn vị; min/step/def = số lượng;
     minPerUnit = số phút công cho 1 đơn vị (tính ETA)
  ------------------------------------------- */
  services: [
    {
      id: 'daily', name: 'Ủy thác hàng ngày',
      desc: '4 ủy thác + nhận thưởng BP + quán rượu + điểm danh Hoyolab',
      price: 8000, per: 1, unit: 'ngày', min: 1, step: 1, def: 7, minPerUnit: 20,
    },
    {
      id: 'resin', name: 'Đốt nhựa',
      desc: 'Dùng hết nhựa mỗi ngày, farm theo yêu cầu (tinh luyện / sách / vàng)',
      price: 1200, per: 60, unit: 'nhựa', min: 60, step: 60, def: 120, minPerUnit: 1.5,
    },
    {
      id: 'domain', name: 'Farm thánh di vật',
      desc: 'Chạy domain theo set khách chỉ định, giữ lại đồ có substat tốt',
      price: 500, per: 1, unit: 'lượt', min: 20, step: 20, def: 40, minPerUnit: 3,
    },
    {
      id: 'leyline', name: 'Ley Line (nhựa vàng / xanh)',
      desc: 'Farm Mora hoặc sách kinh nghiệm',
      price: 900, per: 1, unit: 'lượt', min: 20, step: 20, def: 40, minPerUnit: 2.5,
    },
    {
      id: 'weekly', name: 'Boss tuần',
      desc: '3 boss tuần, chọn boss theo nhu cầu nâng thiên phú',
      price: 12000, per: 1, unit: 'lượt', min: 1, step: 1, def: 3, minPerUnit: 8,
    },
    {
      id: 'abyss', name: 'La Hoàn Thâm Cảnh',
      desc: 'Full 9 sao tầng 9–12, có quay video bằng chứng từng tầng',
      price: 180000, per: 1, unit: 'lần', min: 1, step: 1, def: 1, minPerUnit: 90,
    },
    {
      id: 'explore', name: 'Khám phá map 100%',
      desc: 'Mở rương, thần đồng, dịch chuyển, nhiệm vụ thế giới trong vùng',
      price: 280000, per: 1, unit: 'vùng', min: 1, step: 1, def: 1, minPerUnit: 240,
    },
    {
      id: 'quest', name: 'Nhiệm vụ Ma Thần / Thế Giới',
      desc: 'Chạy theo đúng thứ tự, không skip thoại nếu khách yêu cầu',
      price: 45000, per: 1, unit: 'nhiệm vụ', min: 1, step: 1, def: 1, minPerUnit: 45,
    },
    {
      id: 'bp', name: 'Cày Battle Pass',
      desc: 'Làm hết nhiệm vụ BP tuần + sự kiện',
      price: 20000, per: 1, unit: 'cấp', min: 5, step: 5, def: 10, minPerUnit: 12,
    },
  ],

  /* ---------- Gói nhanh ---------- */
  presets: [
    { label: 'Gói tuần', qty: { daily: 7, resin: 120 } },
    { label: 'Gói tháng', qty: { daily: 30, resin: 120 } },
    { label: 'La Hoàn 9★', qty: { abyss: 1 } },
    { label: 'Khám phá map', qty: { explore: 1 } },
    { label: 'Farm thánh di vật', qty: { domain: 120 } },
    { label: 'Cày Battle Pass', qty: { bp: 20, daily: 7 } },
  ],

  /* ---------- Mã giới thiệu / voucher ----------
     endpoint: dán URL Google Apps Script (kết thúc bằng /exec) để xác thực mã thật.
               Để trống = dùng danh sách codes bên dưới (ai xem source cũng thấy).
     codes: dùng khi chưa có endpoint, hoặc để làm mã dự phòng.
  -------------------------------------------------- */
  referral: {
    enabled: true,
    endpoint: '',
    percent: 5,        // % giảm ngay cho NGƯỜI ĐƯỢC giới thiệu (B)
    rewardPercent: 5,  // % voucher tặng NGƯỜI GIỚI THIỆU (A), dùng cho đơn sau
    voucherNote:
      'Người giới thiệu bạn nhận voucher giảm 5% cho đơn kế tiếp sau khi đơn của bạn được thanh toán.',
    codes: [
      {
        code: 'HGANG-9128',
        type: 'referral',
        owner: 'Anh Dzmuz',
        percent: 5,        // để trống = dùng percent ở trên
        reward: 5,         // để trống = dùng rewardPercent ở trên
        active: true,
        expires: '',
        maxUses: 0,
        note: 'Mã mẫu — sửa hoặc xoá trong /admin.html',
      },
    ],
  },

  /* ---------- Chiết khấu ---------- */
  discounts: {
    longTerm: [
      { minDays: 30, percent: 12, label: 'Gói tháng (≥30 ngày)' },
      { minDays: 14, percent: 8, label: 'Gói 2 tuần (≥14 ngày)' },
      { minDays: 7, percent: 5, label: 'Gói tuần (≥7 ngày)' },
    ],
    combo: [
      { minServices: 5, percent: 8, label: 'Combo 5+ dịch vụ' },
      { minServices: 3, percent: 5, label: 'Combo 3+ dịch vụ' },
    ],
    loyal: { percent: 5, label: 'Khách quen / giới thiệu' },
  },

  /* ---------- Nội dung / text trên trang ---------- */
  texts: {
    eyebrow: 'Bảng giá minh bạch · Không phí ẩn',
    heroTitle: 'Cày thuê Genshin, <em>giá rõ ràng</em><br>tính xong trong 10 giây.',
    heroLead:
      'Chọn đúng thứ bạn cần — ủy thác, đốt nhựa, thánh di vật, La Hoàn hay khám phá map — hệ thống tự cộng giá theo server, AR, tốc độ và số account. Không cần inbox hỏi giá.',
    stats: [
      { value: '7', label: 'ngày hiệu lực báo giá' },
      { value: '0đ', label: 'phí ẩn / phí phát sinh' },
      { value: '50%', label: 'đặt cọc, hoàn nếu không đúng cam kết' },
      { value: '24/7', label: 'nhận đơn qua Zalo' },
    ],
    priceTitle: 'Bảng giá gốc',
    priceNote:
      'Giá tham khảo cho 1 account, server Asia, AR 36–45, giao thường. Báo giá chính xác ở mục dưới.',
    calcTitle: 'Tính báo giá',
    calcNote: 'Tick dịch vụ → giá cập nhật ngay. Có thể chia sẻ link báo giá cho khách.',
    formTitle: '1. Thông tin account',
    formHint: 'Hệ số được áp theo server, AR (world level) và tốc độ giao.',
    servicesTitle: '2. Chọn dịch vụ',
    servicesHint: 'Bấm vào tên dịch vụ để chọn nhanh, hoặc dùng − / + để chỉnh số lượng. 0 = không chọn.',
    loyalLabel: 'Khách quen / được giới thiệu',
    loyalDesc: 'Giảm thêm 5% cho khách đã dùng dịch vụ hoặc có người giới thiệu',
    quoteTitle: 'Báo giá của bạn',
    quoteNote: 'Giá đã gồm công cày, không gồm phí nạp hay mua nguyên thạch.',
    refTitle: '3. Mã giới thiệu / voucher',
    refPlaceholder: 'Nhập mã, ví dụ HGANG-9128',
    refHint: 'Được bạn bè giới thiệu? Nhập mã để được giảm giá. Chưa có mã thì bỏ trống.',
    refInvalid: 'Mã không hợp lệ, đã hết hạn hoặc đã dùng hết lượt.',
    refApplied: 'Đã áp dụng mã',
    refRemove: 'Bỏ mã',
    voucherTitle: 'Tặng voucher cho người giới thiệu',
    voucherText:
      'Sau khi đơn của bạn được thanh toán, người giới thiệu bạn sẽ nhận voucher giảm giá cho đơn kế tiếp. Nhớ gửi kèm mã trong báo giá cho shop.',
    orderBtn: 'Tạo đơn & nhận mã đơn',
    orderTitle: 'Tạo đơn — nhận mã đơn',
    orderHint:
      'Điền tên và số điện thoại (Zalo). Shop sẽ xác nhận kèm mã đơn trước khi bạn thanh toán.',
    orderSuccess: 'Đã tạo đơn. Gửi mã đơn cho shop qua Zalo/Discord để xác nhận và thanh toán.',
    orderNote:
      'Mã đơn dùng để tra cứu và đối chiếu khi thanh toán. Giữ mã, không chia sẻ công khai.',
    orderNoApi:
      'Chưa nối Google Sheet nên đơn chỉ lưu trên trình duyệt này. Xem HUONG-DAN-API.md để lưu đơn thật.',
    refShareTitle: 'Mã giới thiệu của bạn',
    refShareNote:
      'Gửi link này cho bạn bè — họ được giảm 5% ngay, bạn nhận voucher 5% cho đơn sau.',
    historyTitle: 'Tra cứu đơn hàng',
    historyNote:
      'Nhập số điện thoại đã dùng khi tạo đơn để xem lịch sử đơn và mã giới thiệu của bạn.',
    policyTitle: 'Quy trình & chính sách',
    policyNote: 'Biết trước để không phát sinh tranh chấp.',
    policyCards: [
      {
        title: 'Quy trình 4 bước',
        items: [
          '<b>1.</b> Chọn dịch vụ, gửi link báo giá qua Zalo.',
          '<b>2.</b> Đặt cọc 50%, xác nhận khung giờ chạy.',
          '<b>3.</b> Nhận ảnh/video cập nhật mỗi ngày trong group riêng.',
          '<b>4.</b> Nghiệm thu, thanh toán phần còn lại.',
        ],
      },
      {
        title: 'Cam kết',
        items: [
          'Không dùng tool can thiệp bộ nhớ game, không nạp tiền hộ.',
          'Không đổi mật khẩu, không đụng nguyên thạch / vũ khí 5 sao.',
          'Đăng xuất và xoá thông tin đăng nhập ngay khi xong đơn.',
          'Trễ hạn do lỗi của shop: hoàn 100% phần chưa làm.',
        ],
      },
      {
        title: 'Hoàn tiền',
        items: [
          'Huỷ trước khi bắt đầu: hoàn 100% tiền cọc.',
          'Huỷ giữa chừng: hoàn theo phần trăm công chưa làm.',
          'Bảo trì server / mất mạng: dời lịch, không tính phí.',
        ],
      },
    ],
    warnTitle: 'Lưu ý quan trọng:',
    warnText:
      'dịch vụ cày thuê là dịch vụ bên thứ ba, không liên kết với HoYoverse. Việc chia sẻ tài khoản và dùng tool tự động vi phạm Điều khoản sử dụng của game và có thể khiến account bị khoá. Khách hàng tự cân nhắc rủi ro; shop chỉ nhận account sau khi khách đã đồng ý điều khoản này. Khuyến nghị dùng hình thức <b>co-op, không cần mật khẩu</b> cho các gói farm domain / boss.',
    footerNote: 'báo giá tự động, không phí ẩn.',
  },
};
