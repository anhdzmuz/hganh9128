# Web báo giá cày thuê Genshin Impact

Trang tĩnh: **bảng giá + máy tính báo giá + tạo đơn/mã đơn + lịch sử thuê**. Không build, không tốn tiền host.
Deploy bằng GitHub Pages từ chính repo này. Backend đơn hàng (tuỳ chọn) dùng Google Apps Script + Sheet — miễn phí.

## Cấu trúc

```
index.html            # trang báo giá cho khách
admin.html            # 🔒 trang quản trị (có mật khẩu)
assets/prices.js      # ⭐ TOÀN BỘ CẤU HÌNH: giá, dịch vụ, text, mật khẩu, API
assets/app.js         # logic trang báo giá
assets/order.js       # tạo đơn, mã đơn, lịch sử thuê, mã giới thiệu tự sinh
assets/admin.js       # logic trang quản trị
assets/styles.css     # giao diện trang khách
assets/admin.css      # giao diện trang quản trị
apps-script/Code.gs   # backend Google Sheet (đơn hàng + mã giới thiệu)
HUONG-DAN-API.md      # hướng dẫn bật backend (5 phút, miễn phí)
.nojekyll             # cần cho GitHub Pages
```

## Trang quản trị `/admin.html`

Mở `https://<user>.github.io/<repo>/admin.html`

- Mật khẩu mặc định: **`caythue2026`** — đổi ngay ở tab **Thông tin shop**.
- Sửa được: giá, **thêm/xoá/đổi thứ tự dịch vụ**, hệ số server/AR/tốc độ/số account,
  gói nhanh, chiết khấu, mã giới thiệu, **kết nối API đơn hàng**, và **toàn bộ text trên trang**.
- Thay đổi lưu **nháp trong trình duyệt** (`localStorage`). Bật “Áp dụng bản nháp cho trang chính”
  để xem trước ngay trên máy mình.
- Để mọi người thấy thay đổi: **Tải prices.js → ghi đè `assets/prices.js` trong repo → commit**.

> ⚠️ Web tĩnh không có server, nên mật khẩu chỉ là **lớp chặn giao diện** (hash SHA-256 nằm trong
> `prices.js`, ai rành code vẫn đọc được). Đừng dùng mật khẩu bạn dùng ở nơi khác. Cần bảo mật thật
> thì phải có backend (Supabase/Firebase) kiểm tra quyền.

## Mã giới thiệu & voucher (giảm 5% cho cả 2)

Mô hình: **A giới thiệu B → B giảm ngay 5%, A nhận voucher 5% cho đơn sau.**

- A chia sẻ link: `https://...github.io/hganh9128/?ref=HGANG-9128`
- B mở link → mã tự điền → báo giá trừ 5%, kèm dòng "người giới thiệu bạn nhận voucher 5%".
- B bấm **Tạo đơn & nhận mã đơn** → hệ thống sinh mã `GH-2607-8K3F` và **mã giới thiệu riêng**
  `GT-XXXX` cho B, kèm link `?ref=GT-XXXX` để B chia sẻ tiếp.
- Shop xác nhận đơn, thu tiền. Khi đơn của B chuyển sang **Đã thanh toán** trong admin → hệ thống
  **tự phát voucher 5%** cho A (mã `VC-XXXXX`, ghi vào cột `voucher` của đơn). Shop chỉ cần gửi mã cho A.
- Cần tặng voucher tay (khách quen, đền bù…): tab **Đơn hàng** → mục **Tạo voucher**.

Cấu hình ở `referral` trong `prices.js` (hoặc tab **Giới thiệu** trong admin):

| Trường | Ý nghĩa |
|---|---|
| `percent` | % giảm cho người **nhập** mã (B) |
| `rewardPercent` | % voucher cho **chủ** mã (A) |
| `codes[]` | danh sách mã: `code`, `type`, `owner`, `percent`, `reward`, `active`, `expires`, `maxUses` |

> Mã nằm trong `codes[]` thì ai xem source cũng thấy. Muốn xác thực thật, đếm lượt, đặt hạn dùng →
> làm theo [`HUONG-DAN-API.md`](HUONG-DAN-API.md) (Google Sheet miễn phí, ~5 phút).

## Đơn hàng & mã đơn

Khách bấm **Tạo đơn & nhận mã đơn** trong hộp báo giá → nhập tên + SĐT → nhận:

- **Mã đơn** `GH-YYMM-XXXX` (sinh ngẫu nhiên, kiểm tra trùng).
- Nội dung xác nhận đã gồm mã đơn, dịch vụ, tổng tiền, đặt cọc, thông tin chuyển khoản →
  bấm **Gửi Zalo / Gửi Discord** để copy + mở chat shop.
- **Mã giới thiệu của bạn** + link chia sẻ.

Mục **Tra cứu đơn** (`#don-hang`): nhập SĐT → xem lịch sử đơn, trạng thái do shop cập nhật
(`new` / `confirmed` / `paid` / `done` / `cancelled`).

Mặc định chạy **chế độ demo** (lưu trên trình duyệt khách). Bật lưu thật bằng Google Sheet:

1. Làm theo [`HUONG-DAN-API.md`](HUONG-DAN-API.md) → lấy URL `/exec` và đặt `ADMIN_KEY`.
2. Admin → tab **Đơn hàng** → dán `api.endpoint` + `ADMIN_KEY` → **Lưu & kiểm tra kết nối**.
3. Tải `prices.js` → commit (chỉ URL `/exec` cần nằm trong `prices.js`; `ADMIN_KEY` chỉ lưu trên máy bạn).
4. (Tuỳ chọn) Dán webhook Discord vào `DISCORD_WEBHOOK` trong `Code.gs` để nhận thông báo đơn mới.

Trong tab **Đơn hàng** của admin, sau khi kết nối:

- **Tải đơn** — xem 50 đơn gần nhất, lọc theo SĐT / trạng thái.
- Đổi trạng thái bằng ô chọn → **Lưu trạng thái**. Khách tra cứu thấy ngay trạng thái mới.
- Chuyển sang **Đã thanh toán** → tự sinh voucher cho chủ mã giới thiệu (hiện toast + mã trong thẻ đơn).
- **Tạo voucher** — nhập tên, % giảm, số lần dùng, hạn dùng → nhận mã + lời nhắn copy sẵn.

| Cấu hình | Ý nghĩa |
|---|---|
| `api.endpoint` | URL Apps Script. Để trống = chế độ demo |
| `ADMIN_KEY` (trong `Code.gs`) | Khoá cho lệnh quản trị; nhập đúng chuỗi này trong admin. Không nằm trong `prices.js` |
| `order.enabled` | Cho phép khách tạo đơn trên web |
| `order.prefix` | Tiền tố mã đơn (mặc định `GH`) |
| `shop.bank` | Ngân hàng / số TK / chủ TK hiện trong nội dung xác nhận |

## Sửa tay (không dùng admin)

Mở `assets/prices.js`:

| Muốn đổi | Sửa ở |
|---|---|
| Tên shop, hotline, link Zalo/Discord | `shop` |
| Giá / mô tả từng dịch vụ | `services[]` |
| Thêm–bớt dịch vụ | thêm/xoá object trong `services[]` (tự hiện ở bảng giá + máy tính) |
| Hệ số server / AR / tốc độ / số acc | `servers`, `arTiers`, `speeds`, `accounts` |
| Chiết khấu | `discounts` |
| Gói nhanh | `presets` |
| Text / tiêu đề / chính sách | `texts` |
| % đặt cọc, số ngày hiệu lực | `shop.depositPercent`, `shop.quoteValidDays` |

Không cần sửa `index.html` khi thêm dịch vụ — mọi thứ render từ config.

## Cách tính giá

```
tạm tính      = Σ (số lượng × đơn giá)
sau hệ số     = tạm tính × server × AR × tốc độ × số acc
chiết khấu    = gói dài (theo số ngày ủy thác) + combo (số dịch vụ) + khách quen
tổng          = sau hệ số − chiết khấu      (làm tròn 1.000đ)
cọc           = tổng × 50%
ETA           = Σ(số lượng × phút/đơn vị) ÷ (240 phút/ngày × số acc)
```

Chiết khấu cộng dồn nhưng chặn trần **30%**.

## Tính năng sẵn có

- **Tạo đơn + mã đơn** `GH-YYMM-XXXX`, gửi xác nhận qua Zalo/Discord
- **Lịch sử thuê** — khách tra cứu bằng SĐT, thấy trạng thái đơn
- **Quản lý đơn trong admin** — xem/lọc đơn, đổi trạng thái bằng nút, không cần mở Google Sheet
- **Mã giới thiệu tự sinh** cho từng khách, kèm link `?ref=` chia sẻ tiếp
- **Giới thiệu 5% / 5%** — khách nhập mã giảm 5% ngay, chủ mã nhận voucher 5% đơn sau
- **Tự phát voucher** khi đơn chuyển *Đã thanh toán* + công cụ **tạo voucher** trong admin
- **Trang quản trị** có mật khẩu: sửa giá, thêm/xoá dịch vụ, sửa text/UI, quản lý mã, xuất `prices.js`
- **Gói nhanh**: chip "Gói tuần / Gói tháng / La Hoàn / Khám phá map…" chọn 1 phát ra báo giá
- Tick dịch vụ + stepper số lượng, giá cập nhật realtime
- Báo giá in được / lưu PDF (`window.print`)
- **Sao chép báo giá** dạng text để dán vào Zalo / Discord / Facebook
- **Chia sẻ link** — toàn bộ lựa chọn được mã hoá vào URL (`#q=...`), khách mở là thấy đúng báo giá
- Tự lưu lựa chọn vào `localStorage`
- Responsive, hỗ trợ dark/light theo hệ thống

## Deploy GitHub Pages (2 phút)

> Máy chưa cài Git? Cài [Git for Windows](https://git-scm.com/download/win), hoặc dùng
> [GitHub Desktop](https://desktop.github.com/), hoặc tạo repo trên web rồi bấm **Add file → Upload files**
> và kéo thả `index.html`, `README.md`, `.nojekyll` + cả thư mục `assets`.

```bash
git init
git add .
git commit -m "web bao gia cay thue genshin"
git branch -M main
git remote add origin https://github.com/<user>/<repo>.git
git push -u origin main
```

Vào **Settings → Pages → Source: Deploy from a branch → main / (root)** → Save.
Web lên tại `https://<user>.github.io/<repo>/`.

Muốn dùng domain riêng: thêm file `CNAME` chứa `baogia.tenmien.com`, rồi trỏ CNAME DNS về `<user>.github.io`.

## Việc nên làm tiếp

1. Thay `SHOP.hotline` / `zalo` / `discord` / `shop.bank` bằng thông tin thật (đang là placeholder).
2. Kiểm tra lại giá theo mặt bằng thị trường — giá trong file chỉ là mẫu hợp lý.
3. Thêm ảnh feedback khách (khu vực "đánh giá") nếu muốn tăng tỉ lệ chốt.
4. Bật backend Google Sheet theo `HUONG-DAN-API.md` để lưu đơn thật + thông báo Discord.
