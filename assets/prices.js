window.SITE = {
  "version": 1,
  "shop": {
    "name": "- Shawty Land -",
    "tagline": "An Toàn - Chất Lượng",
    "hotline": "0393739128",
    "zalo": "https://zalo.me/0393739128",
    "discord": "https://discord.gg/WTfrRG7xF",
    "minutesPerDay": 0,
    "depositPercent": 0,
    "quoteValidDays": 0,
    "adminPassHash": "c8bf24ba4e30e9cc53060309f94a469682a8266f1f2f32936434f8b25486a486",
    "bank": {
      "name": "",
      "number": "",
      "holder": ""
    }
  },
  "servers": [
    {
      "id": "asia",
      "label": "Asia",
      "factor": 1
    },
    {
      "id": "eu",
      "label": "EU",
      "factor": 1
    },
    {
      "id": "na",
      "label": "NA",
      "factor": 1
    },
    {
      "id": "tw",
      "label": "TW / HK / MO",
      "factor": 1
    }
  ],
  "arTiers": [
    {
      "id": "ar1",
      "label": "AR 1 – 26",
      "factor": 0.95
    },
    {
      "id": "ar2",
      "label": "AR 26 – 35",
      "factor": 1
    },
    {
      "id": "ar3",
      "label": "AR 35 – 45",
      "factor": 1.08
    },
    {
      "id": "ar4",
      "label": "AR 45 – 60",
      "factor": 1.2
    }
  ],
  "speeds": [
    {
      "id": "normal",
      "label": "Thường",
      "factor": 1
    },
    {
      "id": "fast",
      "label": "Update...",
      "factor": 1
    },
    {
      "id": "rush",
      "label": "Update..",
      "factor": 1
    }
  ],
  "accounts": [
    {
      "id": "acc1",
      "label": "1 Account",
      "factor": 1,
      "count": 1
    },
    {
      "id": "acc2",
      "label": "2 Account",
      "factor": 1.96,
      "count": 2
    },
    {
      "id": "acc3",
      "label": "3 Account trở lên",
      "factor": 2.96,
      "count": 3
    }
  ],
  "services": [
    {
      "id": "daily",
      "name": "Daily , Chăm Acc",
      "desc": "Làm 4 Uỷ Thác , Nhận Thưởng , Xả Nhựa Hàng Ngày",
      "price": 4000,
      "per": 1,
      "unit": "ngày",
      "min": 7,
      "step": 1,
      "def": 7,
      "minPerUnit": 0
    },
    {
      "id": "resin",
      "name": "Xả Nhựa , Fram Thánh Di Vật",
      "desc": "Fram Thánh Vi Vật Theo Yêu Cầu Của Bạn ( Nên Đặt Vào 10 Ngày Đầu Ảo Cảnh Mới )",
      "price": 500,
      "per": 1,
      "unit": "Nhựa Dễ Vỡ",
      "min": 20,
      "step": 10,
      "def": 20,
      "minPerUnit": 0
    },
    {
      "id": "domain",
      "name": "Xả Nhựa",
      "desc": "Xả Theo Yêu Cầu",
      "price": 500,
      "per": 1,
      "unit": "60 Nhựa",
      "min": 6000,
      "step": 120,
      "def": 1200,
      "minPerUnit": 0
    },
    {
      "id": "weekly",
      "name": "Boss Tuần",
      "desc": "Boss Tuần Theo Thiên Phú Nhân Vật - Không Đảm Bảo Ra Cái Bạn Cần Nhé =))",
      "price": 3000,
      "per": 1,
      "unit": "Boss",
      "min": 3,
      "step": 1,
      "def": 3,
      "minPerUnit": 0
    },
    {
      "id": "quest",
      "name": "Nhiệm vụ Ma Thần",
      "desc": "Chạy theo đúng thứ tự, không skip thoại nếu khách yêu cầu",
      "price": 0,
      "per": 1,
      "unit": "nhiệm vụ",
      "min": 1,
      "step": 1,
      "def": 1,
      "minPerUnit": 45,
      "map": true
    },
    {
      "id": "explore",
      "name": "Khám phá map 100%",
      "desc": "Mở rương, thần đồng, dịch chuyển, nhiệm vụ thế giới trong vùng",
      "price": 280000,
      "per": 1,
      "unit": "vùng",
      "min": 1,
      "step": 1,
      "def": 1,
      "minPerUnit": 240,
      "map": true
    },
    {
      "id": "abyss",
      "name": "La Hoàn Thâm Cảnh",
      "desc": "Tầng 1 -> 8 Và Tầng 9 -> 12",
      "price": 15000,
      "per": 1,
      "unit": "Giai Đoạn",
      "min": 1,
      "step": 1,
      "def": 1,
      "minPerUnit": 0
    }
  ],
  "presets": [
    {
      "label": "Daily 30 Ngày",
      "qty": {
        "daily": 30,
        "resin": 1
      }
    },
    {
      "label": "La Hoàn 12★",
      "qty": {
        "abyss": 1
      }
    },
    {
      "label": "Chạy Map",
      "qty": {
        "explore": 1
      }
    },
    {
      "label": "Farm Thánh Di Vật",
      "qty": {
        "domain": 120
      }
    }
  ],
  "discounts": {
    "longTerm": [
      {
        "minDays": 30,
        "percent": 2,
        "label": "Gói tháng (≥30 ngày)"
      },
      {
        "minDays": 14,
        "percent": 2,
        "label": "Gói 2 tuần (≥14 ngày)"
      },
      {
        "minDays": 7,
        "percent": 1,
        "label": "Gói tuần (≥7 ngày)"
      }
    ],
    "combo": [
      {
        "minServices": 5,
        "percent": 10,
        "label": "Combo 5+ dịch vụ"
      },
      {
        "minServices": 3,
        "percent": 4,
        "label": "Combo 3+ dịch vụ"
      }
    ],
    "loyal": {
      "percent": 5,
      "label": "Khách quen / giới thiệu"
    }
  },
  "texts": {
    "eyebrow": "Welcome  Shawty Land",
    "heroTitle": "Dịch vụ game <em>Genshin IMPACT<em>",
    "heroLead": "Tự động tính giá và lên đơn , chi tiết ở phía dưới.",
    "stats": [
      {
        "value": "7",
        "label": "ngày hiệu lực báo giá"
      },
      {
        "value": "0đ",
        "label": "phí ẩn / phí phát sinh"
      },
      {
        "value": "50%",
        "label": "đặt cọc, hoàn nếu không đúng cam kết"
      },
      {
        "value": "24/7",
        "label": "nhận đơn qua Zalo"
      }
    ],
    "priceTitle": "Bảng giá gốc",
    "priceNote": "Giá tham khảo cho 1 account, server Asia, AR 36–45, giao thường. Báo giá chính xác ở mục dưới.",
    "calcTitle": "Tính báo giá",
    "calcNote": "Tick dịch vụ → giá cập nhật ngay. Có thể chia sẻ link báo giá cho khách.",
    "formTitle": "1. Thông tin account",
    "formHint": "Hệ số được áp theo server, AR (world level) và tốc độ giao.",
    "servicesTitle": "2. Chọn dịch vụ",
    "servicesHint": "Bấm vào tên dịch vụ để chọn nhanh, hoặc dùng − / + để chỉnh số lượng. 0 = không chọn.",
    "loyalLabel": "Khách quen / được giới thiệu",
    "loyalDesc": "Giảm thêm 5% cho khách đã dùng dịch vụ hoặc có người giới thiệu",
    "quoteTitle": "Báo giá của bạn",
    "quoteNote": "Giá đã gồm công cày, không gồm phí nạp hay mua nguyên thạch.",
    "refTitle": "3. Mã giới thiệu / voucher",
    "refPlaceholder": "Nhập mã, ví dụ HGANG-9128",
    "refHint": "Được bạn bè giới thiệu? Nhập mã để được giảm giá. Chưa có mã thì bỏ trống.",
    "refInvalid": "Mã không hợp lệ, đã hết hạn hoặc đã dùng hết lượt.",
    "refApplied": "Đã áp dụng mã",
    "refRemove": "Bỏ mã",
    "voucherTitle": "Tặng voucher cho người giới thiệu",
    "voucherText": "Sau khi đơn của bạn được thanh toán, người giới thiệu bạn sẽ nhận voucher giảm giá cho đơn kế tiếp. Nhớ gửi kèm mã trong báo giá cho shop.",
    "orderBtn": "Tạo Đơn",
    "orderTitle": "Tạo đơn — nhận mã đơn",
    "orderHint": "Tên Người Thuê",
    "orderSuccess": "Đã Tạo Đơn - Copy Mã Đơn Rồi Liên Hệ Qua Discord / Zalo Để Xác Nhận",
    "orderNote": "Mã Dùng Để Tra Cứu Trạng Thái Và Xác Nhận Đơn",
    "orderNoApi": "Chưa nối Google Sheet nên đơn chỉ lưu trên trình duyệt này. Xem HUONG-DAN-API.md để lưu đơn thật.",
    "refShareTitle": "Mã Giới Thiệu Của Bạn",
    "refShareNote": "Gửi Link Cho Bạn Bè , Bạn Nhận Voucher Giảm 5%",
    "historyTitle": "Tra Cứu Đơn",
    "historyNote": "Nhập số điện thoại để xem lịch sử , trạng thái đơn",
    "policyTitle": "Quy trình & chính sách",
    "policyNote": "Biết trước để không phát sinh tranh chấp.",
    "policyCards": [
      {
        "title": "Cách Xác Nhận Đơn , Quy Trình",
        "items": [
          "<b>1.</b> Chọn Dịch Vụ -> Tạo Mã Đơn",
          "<b>2.</b> Gửi Mã Đơn Qua Zalo/Discord",
          "<b>3.</b> Xác Nhận + Chuyển Phí Cày",
          "<b>4.</b> Nhận Ngày Dự Kiến Trả Kèo",
          "<b>5.</b> Trả Tài Khoản Về Tay Khách"
        ]
      },
      {
        "title": "Lưu Ý",
        "items": [
          "- Sử Dụng Tool Nên Rủi Ro Phải Chấp Nhận"
        ]
      },
      {
        "title": "Chính Sách Hoàn Tiền",
        "items": [
          "Hủy Kèo Trước Khi Làm : Mất 20% Phí",
          "Huỷ Kèo Khi Đã Làm: Mất 40% Phí"
        ]
      }
    ],
    "warnTitle": "Lưu ý quan trọng:",
    "warnText": "",
    "footerNote": "báo giá tự động, không phí ẩn."
  },
  "referral": {
    "enabled": true,
    "endpoint": "",
    "percent": 5,
    "rewardPercent": 5,
    "voucherNote": "Người giới thiệu bạn nhận voucher giảm 5% cho đơn kế tiếp sau khi đơn của bạn được thanh toán.",
    "codes": [
      {
        "code": "HGANG-9128",
        "type": "referral",
        "owner": "KT-HgAnh",
        "percent": 5,
        "reward": 5,
        "active": true,
        "expires": "",
        "maxUses": 10,
        "note": "Mã mẫu — sửa hoặc xoá trong /admin.html"
      }
    ]
  },
  "api": {
    "endpoint": "https://script.google.com/macros/s/AKfycbyymg9e6lVeEUmZMNQf8u-OzHe5eE-E_3TwJn9pxioOoSFGR-DPDzbvqUBC6RsFEkVzrA/exec"
  },
  "order": {
    "enabled": true,
    "prefix": "SHAWTY",
    "autoRef": false,
    "currency": "₫"
  },
  "maps": [
    {
      "id": "MOND",
      "label": "Mondstadt"
    },
    {
      "id": "LYE",
      "label": "Liyue"
    },
    {
      "id": "INZ",
      "label": "INAZUMA"
    },
    {
      "id": "SMR",
      "label": "Sumeru"
    },
    {
      "id": "FOT",
      "label": "Fontaine"
    },
    {
      "id": "NATL",
      "label": "Natlan"
    },
    {
      "id": "SNEZ",
      "label": "Snezhnaya"
    },
    {
      "id": "TNCL",
      "label": "Trầm Ngọc Cốc"
    },
    {
      "id": "VDSL",
      "label": "Vực Đá Sâu ( Trên + Dưới )"
    }
  ]
};
