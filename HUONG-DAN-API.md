# Bật xác thực mã giới thiệu thật (Google Sheet — miễn phí)

Mặc định web đọc mã từ `prices.js`. Ai mở source cũng thấy hết mã và có thể dùng lại vô hạn.
Làm theo hướng dẫn này (~5 phút) để mã được kiểm tra trên Google Sheet: không lộ mã, đếm được lượt,
đặt được hạn dùng.

## 1. Tạo Google Sheet

1. Vào https://sheets.new → đặt tên, ví dụ `ma-gioi-thieu`.
2. Menu **Extensions → Apps Script**.
3. Xoá nội dung mặc định, dán toàn bộ file [`apps-script/Code.gs`](../apps-script/Code.gs) → **Save** (Ctrl+S).
4. Trong danh sách hàm, chọn `setup` → **Run** → cấp quyền cho script.
   → Sheet sẽ có 2 tab: `codes` (danh sách mã) và `claims` (đơn khách gửi).

## 2. Deploy thành Web App

1. Bấm **Deploy → New deployment**.
2. Chọn loại **Web app**.
3. Thiết lập:
   - Description: `api-ma-gioi-thieu`
   - Execute as: **Me**
   - Who has access: **Anyone**
4. **Deploy** → copy URL có dạng:
   `https://script.google.com/macros/s/AKfy.../exec`

> Mỗi lần sửa `Code.gs` phải **Deploy → Manage deployments → Edit → Version: New version → Deploy**.
> URL giữ nguyên.

## 3. Nối vào web

1. Mở `admin.html` → tab **Giới thiệu**.
2. Dán URL vào ô **API Google Apps Script**.
3. **Tải prices.js** → ghi đè `assets/prices.js` trong repo → commit.

Xong. Từ giờ web gọi Google Sheet để kiểm tra mã.

## 4. Quản lý mã trong Sheet

Tab `codes`:

| code | type | owner | percent | reward | active | expires | maxUses | uses | note |
|---|---|---|---|---|---|---|---|---|---|
| HGANG-9128 | referral | Anh Dzmuz | 5 | 10 | TRUE | 2026-12-31 | 0 | 0 | khách quen |

- `percent` — % giảm cho **người nhập mã** (B).
- `reward` — % voucher tặng **chủ mã** (A).
- `active` = `FALSE` để tạm khoá mã.
- `expires` để trống = không hết hạn (định dạng ngày của Sheet).
- `maxUses` = 0 là không giới hạn; script tự tăng `uses` mỗi lần có đơn.

Tab `claims` ghi đơn khách gửi: thời gian, mã, tên, SĐT, tổng tiền, nội dung, trạng thái.
Cột `status` bạn tự đổi thành `paid` / `rejected` để theo dõi.

## 5. Kiểm tra nhanh

Mở trên trình duyệt:

```
<URL_APPS_SCRIPT>?action=check&code=HGANG-9128
```

Kết quả đúng:

```json
{"ok":true,"code":"HGANG-9128","type":"referral","owner":"Anh Dzmuz","percent":5,"reward":10}
```

Sai/hết hạn:

```json
{"ok":false,"error":"not_found"}
```

## 6. Lưu ý bảo mật

- URL `/exec` là công khai — bất kỳ ai có URL đều gọi được `check`. Việc này không sao vì nó chỉ trả về
  đúng mã họ nhập, không liệt kê được toàn bộ mã.
- Hàm `doPost` (ghi đơn) có chống trùng 24h theo số điện thoại, nhưng người rành vẫn spam được.
  Nếu bị spam: mở `Code.gs`, thêm kiểm tra `p.secret !== 'mật-khẩu'` và gửi kèm `secret` từ web.
- Đừng để thông tin nhạy cảm (giá vốn, doanh thu) trong tab `codes`/`claims` rồi share Sheet ra ngoài.
