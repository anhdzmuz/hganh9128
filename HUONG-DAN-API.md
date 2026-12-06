# Bật hệ thống đơn hàng + mã giới thiệu (Google Sheet — miễn phí)

Mặc định web chạy **chế độ demo**: mã đơn và lịch sử chỉ lưu trên trình duyệt của khách, mã giới thiệu
nằm trong `prices.js`. Làm theo hướng dẫn này (~5 phút, 0đ) để có backend thật:

- Mỗi đơn có **mã đơn** dạng `GH-2607-8K3F`, lưu vĩnh viễn trên Google Sheet.
- Khách **tra cứu lịch sử** bằng số điện thoại, thấy trạng thái đơn.
- **Tự sinh mã giới thiệu** riêng cho từng khách (dạng `GT-XXXX`) ngay ở đơn đầu tiên.
- Mã giới thiệu / voucher được **xác thực trên server**, đếm được lượt dùng, đặt được hạn.
- (Tuỳ chọn) Thông báo **Discord** mỗi khi có đơn mới.

---

## 1. Tạo Google Sheet + dán code

1. Vào https://sheets.new → đặt tên, ví dụ `don-hang-cay-thue`.
2. Menu **Extensions → Apps Script**.
3. Xoá nội dung mặc định, dán toàn bộ file [`apps-script/Code.gs`](../apps-script/Code.gs) → **Save** (Ctrl+S).
4. Trong thanh chọn hàm, chọn `setup` → **Run** → cấp quyền cho script.
   → Sheet có 3 tab: `codes`, `orders`, `claims`.

## 2. Deploy thành Web App

1. **Deploy → New deployment**.
2. Chọn loại **Web app**.
3. Thiết lập:
   - Description: `api-don-hang`
   - Execute as: **Me**
   - Who has access: **Anyone**
4. **Deploy** → copy URL dạng `https://script.google.com/macros/s/AKfy.../exec`.

> Mỗi lần sửa `Code.gs` phải **Deploy → Manage deployments → Edit → Version: New version → Deploy**.
> URL `/exec` giữ nguyên.

## 3. Nối vào web

1. Mở `admin.html` → tab **Đơn hàng**.
2. Dán URL vào ô **API endpoint**.
3. Bấm **Tải prices.js** → ghi đè `assets/prices.js` trong repo → commit.

Xong. Từ lúc này: tạo đơn, tra cứu, xác thực mã đều đi qua Google Sheet.

> Có thể sửa tay `api.endpoint` trong `prices.js` thay vì dùng admin.

## 4. Kiểm tra nhanh

Mở trên trình duyệt (thay `<URL>` bằng link `/exec`):

```
<URL>?action=check&code=HGANG-9128
<URL>?action=history&phone=0912345678
<URL>?action=myref&phone=0912345678
```

Kết quả đúng:

```json
{"ok":true,"code":"HGANG-9128","type":"referral","owner":"Anh Dzmuz","percent":5,"reward":10}
```

```json
{"ok":true,"phone":"0912345678","ownCode":"GT-8K3F","percent":5,"reward":10,"orders":[]}
```

Thử tạo đơn (dán thẳng lên thanh địa chỉ):

```
<URL>?action=order&name=Test&phone=0912345678&items=Uy%20thac%20x7&total=55000&deposit=27500
```

## 5. Cấu trúc các tab

### `orders` — mỗi đơn 1 dòng

| time | code | customer | phone | items | subtotal | total | deposit | status | ref | ownCode | server | ar | speed | accounts | note | updated |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 07/12/2026 | GH-2612-Y9DA | Nguyễn An | 0912345678 | Ủy thác ×7 ngày; Đốt nhựa ×120 | 55000 | 53000 | 26500 | new | HGANG-9128 | GT-HP58 | Asia | AR 56–60 | Thường | 1 account | chạy tối | … |

- `status`: đổi tay thành `confirmed` → `paid` → `done` (hoặc `cancelled`).
  Khách tra cứu sẽ thấy đúng trạng thái này.
- `ref`: mã giới thiệu khách đã nhập (rỗng nếu không).
- `ownCode`: mã giới thiệu của chính khách đó.

### `codes` — mã giới thiệu / voucher

| code | type | owner | phone | percent | reward | active | expires | maxUses | uses | note |
|---|---|---|---|---|---|---|---|---|---|---|
| GT-HP58 | referral | Nguyễn An | 0912345678 | 5 | 10 | TRUE | | 0 | 0 | tự sinh khi tạo đơn |
| HGANG-9128 | referral | Anh Dzmuz | | 5 | 10 | TRUE | 2026-12-31 | 0 | 0 | mã mẫu |

- `percent` — % giảm cho **người nhập** mã (B).
- `reward` — % voucher tặng **chủ** mã (A).
- `active` = `FALSE` để tạm khoá mã.
- `expires` để trống = không hết hạn (dùng định dạng ngày của Sheet).
- `maxUses` = 0 là không giới hạn; script tự tăng `uses` khi có đơn dùng mã.
- Mã `GT-XXXX` do hệ thống tự sinh; muốn đổi % mặc định thì sửa
  `DEFAULT_REF_PERCENT` / `DEFAULT_REF_REWARD` ở đầu `Code.gs` rồi deploy new version.

### `claims` — dữ liệu cũ

Chỉ dùng cho action `claim` (bản cũ). Có thể bỏ qua.

## 6. Thông báo Discord (tuỳ chọn)

1. Discord → Server settings → **Integrations → Webhooks → New Webhook** → copy URL.
2. Mở `Code.gs`, dán vào hằng số đầu file:

   ```js
   const DISCORD_WEBHOOK = 'https://discord.com/api/webhooks/...';
   ```

3. Deploy **New version**.

Webhook nằm phía server nên khách không thấy. Để trống = không thông báo.

## 7. Giới hạn & bảo mật

- URL `/exec` là công khai — ai có link đều gọi được. Việc này chấp nhận được vì:
  - `check` chỉ trả đúng mã họ nhập, không liệt kê được toàn bộ mã.
  - `history` cần đúng số điện thoại mới xem được đơn của mình.
- Chống tạo trùng: cùng SĐT + cùng tổng tiền trong **10 phút** trả về đơn cũ, không tạo mới.
- Chống ghi đè mã đơn: dùng `LockService` + kiểm tra mã đã tồn tại.
- Không đặt thông tin nhạy cảm (giá vốn, doanh thu) trong Sheet rồi share ra ngoài.
- Apps Script có giới hạn ~20.000 request/ngày — quá đủ cho quy mô shop nhỏ.

## 8. Khi chưa muốn làm backend

Web vẫn chạy được ở **chế độ demo**:

- Vẫn tạo được mã đơn `GH-…`, vẫn xem được lịch sử, vẫn sinh mã giới thiệu.
- Nhưng dữ liệu chỉ nằm trong `localStorage` của **chính trình duyệt khách** — shop không thấy,
  khách đổi máy là mất. Khách sẽ thấy dòng cảnh báo màu đỏ trong hộp tạo đơn.

Dùng demo để thử giao diện; chốt đơn thật thì vẫn gửi Zalo như trước, và bật Google Sheet khi rảnh.
