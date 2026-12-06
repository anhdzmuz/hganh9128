# Web báo giá cày thuê Genshin Impact

Trang tĩnh: **bảng giá + máy tính báo giá tự động**. Không backend, không build, không tốn tiền host.
Deploy bằng GitHub Pages từ chính repo này.

## Cấu trúc

```
index.html            # trang báo giá cho khách
admin.html            # 🔒 trang quản trị (có mật khẩu)
assets/prices.js      # ⭐ TOÀN BỘ CẤU HÌNH: giá, dịch vụ, text, mật khẩu
assets/app.js         # logic trang báo giá
assets/admin.js       # logic trang quản trị
assets/styles.css     # giao diện trang khách
assets/admin.css      # giao diện trang quản trị
apps-script/Code.gs   # (tuỳ chọn) API mã giới thiệu bằng Google Sheet
HUONG-DAN-API.md      # hướng dẫn bật xác thực mã thật
.nojekyll             # cần cho GitHub Pages
```

## Trang quản trị `/admin.html`

Mở `https://<user>.github.io/<repo>/admin.html`

- Mật khẩu mặc định: **`caythue2026`** — đổi ngay ở tab **Thông tin shop**.
- Sửa được: giá, **thêm/xoá/đổi thứ tự dịch vụ**, hệ số server/AR/tốc độ/số account,
  gói nhanh, chiết khấu, và **toàn bộ text trên trang** (tiêu đề, mô tả, chính sách, cảnh báo, footer).
- Thay đổi lưu **nháp trong trình duyệt** (`localStorage`). Bật “Áp dụng bản nháp cho trang chính”
  để xem trước ngay trên máy mình.
- Để mọi người thấy thay đổi: **Tải prices.js → ghi đè `assets/prices.js` trong repo → commit**.

> ⚠️ Web tĩnh không có server, nên mật khẩu chỉ là **lớp chặn giao diện** (hash SHA-256 nằm trong
> `prices.js`, ai rành code vẫn đọc được). Đừng dùng mật khẩu bạn dùng ở nơi khác. Cần bảo mật thật
> thì phải có backend (Supabase/Firebase) kiểm tra quyền.

## Mã giới thiệu & voucher

Mô hình: **A giới thiệu B → B giảm ngay, A nhận voucher cho đơn sau.**

- A chia sẻ link: `https://...github.io/hganh9128/?ref=HGANG-9128`
- B mở link → mã tự điền → báo giá trừ % của B, kèm dòng "người giới thiệu bạn nhận voucher −10%".
- B gửi báo giá (đã có mã) cho shop → shop thu tiền.
- Shop tạo 1 mã loại `voucher` cho A trong tab **Giới thiệu** → gửi A qua Zalo.
- A nhập mã đó ở đơn sau → được giảm.

Cấu hình ở `referral` trong `prices.js` (hoặc tab **Giới thiệu** trong admin):

| Trường | Ý nghĩa |
|---|---|
| `percent` | % giảm cho người **nhập** mã (B) |
| `rewardPercent` | % voucher cho **chủ** mã (A) |
| `codes[]` | danh sách mã: `code`, `type`, `owner`, `percent`, `reward`, `active`, `expires`, `maxUses` |
| `endpoint` | URL Google Apps Script — để trống thì dùng `codes[]` |

> Mã nằm trong `codes[]` thì ai xem source cũng thấy. Muốn xác thực thật, đếm lượt, đặt hạn dùng →
> làm theo [`HUONG-DAN-API.md`](HUONG-DAN-API.md) (Google Sheet miễn phí, ~5 phút).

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

- **Mã giới thiệu / voucher** — khách nhập mã được giảm ngay, chủ mã nhận voucher đơn sau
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

1. Thay `SHOP.hotline` / `zalo` / `discord` bằng thông tin thật (đang là placeholder).
2. Kiểm tra lại giá theo mặt bằng thị trường — giá trong file chỉ là mẫu hợp lý.
3. Thêm ảnh feedback khách (khu vực "đánh giá") nếu muốn tăng tỉ lệ chốt.
4. Nếu cần lưu đơn tự động: thêm form gửi về Google Sheet / Discord webhook — vẫn không cần server.
