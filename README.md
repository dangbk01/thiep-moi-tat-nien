# Thiệp Mời Tiệc Gặp Mặt Cuối Năm (PWA · Ready for Vercel)

Website thiệp mời điện tử phong cách **Midnight Navy · Burgundy · Gold**, hỗ trợ đầy đủ **Mobile (iOS/Android), Desktop OS và cài như ứng dụng (PWA)**, triển khai trực tiếp lên **Vercel (`*.vercel.app`)** không cần bước build.

## 1. Chỉnh sửa nội dung khi có thông tin chính thức

Toàn bộ nội dung đều tập trung trong **1 file duy nhất**: [`config.js`](./config.js).

Chỉ cần mở `config.js` và cập nhật:
- `organization`, `groupName`, `groupDisplay`: tên công ty, tên phòng/nhóm.
- `eventTime.startIso`: ngày giờ khai tiệc theo chuẩn ISO Việt Nam (`"2026-12-31T18:00:00+07:00"`) — tự động cập nhật đồng hồ đếm ngược và file lịch `.ics`.
- `eventTime.timeDisplay`, `eventTime.dateDisplay`: giờ & ngày hiển thị trên thiệp.
- `venue.name`, `venue.address`, `venue.mapsUrl`: tên nhà hàng, địa chỉ, link Google Maps.
- `rsvp.endpointUrl` *(tùy chọn)*: dán link Webhook / Google Apps Script nếu muốn tự động lưu danh sách RSVP về Google Sheets (nếu để trống `""`, khách vẫn xác nhận mượt trên thiết bị và có nút sao chép gửi nhóm Zalo).

> **Mẹo cá nhân hóa tên khách mời:** Thêm `?to=Tên+Khách` vào cuối link khi gửi thiệp, ví dụ:
> `https://ten-du-an.vercel.app/?to=Anh%20Minh`

## 2. Đưa lên `vercel.app` (Miễn phí, tự cập nhật khi sửa nội dung)

### Cách A: Qua GitHub + Vercel (Khuyên dùng — sửa `config.js` là web tự cập nhật)
1. Đẩy thư mục này lên một repository GitHub (Public hoặc Private).
2. Vào [vercel.com](https://vercel.com) → **Add New → Project** → chọn repo vừa tạo.
3. Giữ nguyên cấu hình mặc định (Framework Preset: **Other**, Build Command để trống, Output Directory: `.`) → bấm **Deploy**.
4. Bạn sẽ nhận được link `https://<ten-du-an>.vercel.app`.
5. Sau này có thông tin chính thức, bạn có thể sửa trực tiếp `config.js` ngay trên web GitHub → Vercel tự động deploy lại sau ~10 giây!

### Cách B: Dùng Vercel CLI (nếu cài Node.js)
```powershell
npm i -g vercel
vercel --prod
```

## 3. Cài chạy như Application trên Mobile & Desktop (PWA)

- **iPhone / iPad (Safari):** Mở link `vercel.app` → bấm biểu tượng **Chia sẻ (Share)** → chọn **Thêm vào MH chính (Add to Home Screen)**.
- **Android (Chrome):** Bấm nút **Cài App** ở góc trên phải hoặc menu `⋮` → **Cài đặt ứng dụng**.
- **Windows / macOS (Chrome / Edge):** Bấm nút **Cài App** trên trang hoặc biểu tượng cài đặt trên thanh địa chỉ.
