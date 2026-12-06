# Web báo giá cày thuê Genshin Impact

Trang tĩnh: **bảng giá + máy tính báo giá tự động**. Không backend, không build, không tốn tiền host.
Deploy bằng GitHub Pages từ chính repo này.

## Cấu trúc

```
index.html            # giao diện
assets/prices.js      # ⭐ BẢNG GIÁ — sửa mọi con số ở đây
assets/app.js         # logic tính tiền (không cần sửa)
assets/styles.css     # giao diện
.nojekyll             # cần cho GitHub Pages
```

## Sửa giá / thông tin shop

Mở `assets/prices.js`:

| Muốn đổi | Sửa ở |
|---|---|
| Tên shop, hotline, link Zalo/Discord | `SHOP` |
| Giá từng dịch vụ | `price` trong `SERVICES` |
| Thêm dịch vụ mới | thêm 1 object vào `SERVICES` (tự hiện ở cả bảng giá và máy tính) |
| Hệ số server / AR / tốc độ / số acc | `SERVERS`, `AR_TIERS`, `SPEEDS`, `ACCOUNT_TIERS` |
| Chiết khấu gói dài / combo / khách quen | `DISCOUNTS` |
| % đặt cọc, số ngày hiệu lực | `depositPercent`, `quoteValidDays` |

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
