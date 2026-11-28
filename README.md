# Spendly

App quản lý thu chi cá nhân, chạy offline trên iPhone. Dữ liệu chỉ lưu trong máy của bạn.

**Link app:** https://hoang1805.github.io/spendly/

## Cài lên iPhone

1. Mở link trên bằng **Safari**. Chrome trên iPhone không thêm được web app vào màn hình chính.
2. Bấm nút **Chia sẻ** (hình vuông có mũi tên lên).
3. Chọn **Thêm vào MH chính**, rồi bấm **Thêm**.
4. Mở Spendly từ icon trên màn hình chính. Từ đây app chạy được kể cả khi không có mạng.

## Lưu ý về dữ liệu

- Dữ liệu **chỉ nằm trong điện thoại**, không gửi đi đâu và không có trên GitHub.
- **Xóa app khỏi màn hình chính là mất dữ liệu.** Hãy vào Cài đặt, mục Sao lưu, xuất file thường xuyên, rồi lưu file vào app Tệp hoặc iCloud Drive.
- **Quên mã PIN thì không khôi phục được.** Cách duy nhất là xóa app, cài lại, rồi nhập file sao lưu.

## Cho người phát triển

- `npm install`, rồi `npm run dev` để chạy thử, `npm test` để chạy test, `npm run build` để build.
- Mỗi lần push lên `main`, GitHub Actions tự test, build và deploy.
- Cài đặt một lần: vào repo, mở **Settings**, chọn **Pages**, rồi ở **Source** chọn **GitHub Actions**.
