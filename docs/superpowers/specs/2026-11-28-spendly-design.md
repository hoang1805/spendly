# Spendly: thiết kế

Ngày: 2026-11-28

## Mục đích

Một app quản lý tiền cá nhân cài trên iPhone bằng "Thêm vào Màn hình chính" (PWA), host trên GitHub Pages. Dữ liệu chỉ nằm trên máy. App dùng phương pháp chia quỹ: tiền thu được chủ động chia vào các quỹ, mỗi khoản chi lấy từ một quỹ. Người dùng muốn nhìn theo lịch xem mỗi ngày thu/chi bao nhiêu, xem thống kê theo tháng và năm, và khóa app để người khác không xem trộm.

## Mục tiêu

- Ghi khoản thu và khoản chi, mỗi khoản có: số tiền (VNĐ), ngày, danh mục, ghi chú.
- Khoản thu: người dùng tự nhập mỗi quỹ nhận bao nhiêu. Có nút "Chia theo %" để điền sẵn theo % mặc định của các quỹ, rồi sửa được. App báo khi tổng đã chia khác số tiền thu, và không cho lưu khi còn lệch.
- Khoản chi: chọn đúng một quỹ để trừ tiền.
- Chuyển tiền giữa hai quỹ. Thao tác này không tính là thu hay chi trong thống kê.
- Quỹ và danh mục (thu và chi có danh sách riêng) được thêm, sửa và ẩn. Mỗi cái có tên, icon (emoji), màu. Quỹ có thêm % mặc định (không bắt buộc).
- Màn hình Lịch (trang chính): lịch tháng, mỗi ô hiện tổng thu (xanh) và tổng chi (đỏ). Bấm một ngày thì danh sách giao dịch của ngày đó hiện bên dưới. Chuyển tháng bằng nút hoặc vuốt.
- Màn hình Thống kê:
  - Theo tháng: tổng thu, tổng chi, chênh lệch, biểu đồ tròn chi theo danh mục, thu/chi của từng quỹ trong tháng.
  - Theo năm: tổng cả năm, biểu đồ cột thu/chi 12 tháng, biểu đồ tròn chi theo danh mục.
- Màn hình Quỹ: số dư hiện tại của từng quỹ (tổng đã vào − đã chi ± chuyển). Số dư âm hiện màu đỏ, và vẫn cho phép chi vượt số dư.
- Khoản định kỳ (thu hoặc chi):
  - Chu kỳ hằng ngày, hằng tuần (chọn thứ), hằng tháng (chọn ngày; tháng thiếu ngày thì lấy ngày cuối tháng) hoặc hằng năm (chọn ngày/tháng).
  - Có ngày bắt đầu và ngày kết thúc (không bắt buộc).
  - Mẫu khoản định kỳ lưu sẵn danh mục, ghi chú, quỹ (với khoản chi) hoặc cách chia quỹ (với khoản thu).
- Xác nhận khoản định kỳ: mỗi lần mở app, hoặc quay lại app, các lần đến hạn từ lần trước tới hôm nay được đưa vào danh sách "Chờ xác nhận".
  - Người dùng sửa số tiền hoặc cách chia nếu cần, rồi bấm Xác nhận (tạo giao dịch đúng ngày đến hạn, có dấu 🔁) hoặc Bỏ qua.
  - Trang chính hiện chỉ báo khi có khoản đang chờ.
- Khóa app bằng mã PIN 4–6 số. Face ID là tùy chọn bật thêm. App khóa khi mở lại và khi quay lại từ nền.
- Giao diện sáng/tối: Theo hệ thống (mặc định), Sáng, Tối.
- Sao lưu: nút xuất toàn bộ dữ liệu ra file JSON, và nút nhập lại từ file (thay toàn bộ dữ liệu sau khi hỏi xác nhận).

## Không làm (ít nhất ở bản này)

- Kết nối với app Lịch của iPhone.
- Đồng bộ nhiều máy, server, tài khoản.
- Nhiều loại tiền. Chỉ dùng VNĐ, số nguyên, không có số lẻ.
- Ngân sách hay hạn mức chi kèm cảnh báo.
- Khoản định kỳ tự ghi khi chưa có người xác nhận.

## Điều tuyệt đối tránh

- **Mất dữ liệu.** Dữ liệu chỉ có trên máy, nên mọi thao tác xóa đều phải hỏi trước. Danh mục và quỹ đã có giao dịch chỉ được ẩn, không được xóa. Ghi dữ liệu phải dùng transaction để không bị lưu dở dang.
- **Dữ liệu rời khỏi máy.** Không analytics, không gọi mạng nào ngoài việc tải chính app.
- **Ngày sai.** Ngày giao dịch lưu dạng chuỗi `YYYY-MM-DD` theo giờ trên máy, không bao giờ qua UTC hay `toISOString()`. Khoản chi lúc 23h không được nhảy sang ngày hôm sau.

## Ràng buộc

- Chạy trên iOS Safari, ở chế độ standalone PWA. Giao diện ưu tiên điện thoại, theo safe-area (tai thỏ, thanh home), cỡ chữ đủ lớn, vùng bấm ≥ 44px.
- Hoạt động offline hoàn toàn sau lần tải đầu: service worker cache toàn bộ app, không có thư viện tải từ CDN.
- GitHub Pages chạy dưới đường dẫn `/<tên-repo>/`, nên mọi đường dẫn và scope của service worker phải theo base path này.
- Repo công khai. Code thì ai cũng thấy, dữ liệu thì không bao giờ nằm trong repo.
- Web app không chạy ngầm, nên khoản định kỳ chỉ được xử lý khi app đang mở.
- Giao diện tiếng Việt. Tiền hiển thị kiểu `1.250.000 ₫`. Tuần bắt đầu từ thứ Hai.

## Các cách đã cân nhắc

1. **HTML/JS thuần, không build.** Đơn giản nhất và sửa thẳng trên GitHub được. Nhưng với khoảng 8 màn hình có form và trạng thái thì code sẽ rối, khó bảo trì.
2. **Svelte + Vite, build và deploy bằng GitHub Actions.** Mỗi màn hình là một component, code gọn, push là tự deploy. **Đã chọn.**
3. **App iOS native (Swift).** Bị loại vì cần Mac, tài khoản Apple Developer 99 USD/năm, và không phân phối qua GitHub được.

Người dùng chọn cách 2.

## Thiết kế kỹ thuật

### Công nghệ

- Svelte 5 + Vite, JavaScript (không dùng TypeScript, cho nhẹ). *Lựa chọn của Claude.*
- `vite-plugin-pwa` sinh manifest và service worker (precache toàn bộ build).
- IndexedDB qua thư viện nhỏ `idb`. *Lựa chọn của Claude.*
- Biểu đồ tròn và cột vẽ bằng SVG tự viết, không dùng thư viện biểu đồ. *Lựa chọn của Claude:* hai biểu đồ đơn giản không đáng thêm một thư viện.
- Điều hướng bằng một thanh tab dưới cùng (Lịch, Thống kê, Quỹ, Cài đặt) và nút "+" nổi để thêm giao dịch. Không cần router theo URL.
- Thiết kế UI: dùng skill `ui-ux-pro-max` để chọn style, bảng màu, font, và kiểm tra UX/accessibility. Dùng `ponytail` để giữ code tối giản (người dùng chọn).
- Test: Vitest cho các hàm logic thuần (ngày, định kỳ, số dư, chia %).

### Dữ liệu (IndexedDB, mỗi mục là một object store)

- `funds`: `{ id, name, icon, color, percent|null, hidden, order }`
- `categories`: `{ id, kind: 'income'|'expense', name, icon, color, hidden, order }`
- `transactions`: `{ id, kind: 'income'|'expense'|'transfer', amount, date: 'YYYY-MM-DD', categoryId|null, note, allocations: [{fundId, amount}] (thu), fundId (chi), fromFundId/toFundId (chuyển), recurringId|null, createdAt }`, có index theo `date`.
- `recurring`: `{ id, kind, amount, categoryId, note, fundId | allocations, freq: 'daily'|'weekly'|'monthly'|'yearly', weekday, day, month, startDate, endDate|null, generatedThrough: 'YYYY-MM-DD', active }`
- `pending`: `{ id, recurringId, dueDate, amount, allocations|fundId }`
  - Khi app mở: với mỗi khoản định kỳ đang bật, tạo các lần đến hạn trong khoảng (`generatedThrough`, hôm nay], rồi cập nhật `generatedThrough`.
  - Xác nhận thì tạo giao dịch và xóa mục chờ. Bỏ qua thì chỉ xóa mục chờ.
  - Khi tạo mới, `generatedThrough` = ngày trước `startDate`. Nếu ngày bắt đầu nằm trong quá khứ thì các lần đến hạn đã qua cũng vào danh sách chờ, ví dụ lương đã về hôm mùng 5. Màn hình chờ có nút "Xác nhận tất cả" và "Bỏ qua tất cả" cho trường hợp có nhiều mục. *Lựa chọn của Claude.*
  - Sửa mẫu định kỳ không đụng tới các giao dịch đã tạo. Xóa mẫu thì xóa luôn các mục đang chờ của nó. *Lựa chọn của Claude.*
- `settings` (key-value): `theme`, `pinHash`, `pinSalt`, `webauthnCredentialId`, `faceIdEnabled`, `dbVersion`.
- Số dư quỹ và mọi số thống kê đều **tính từ `transactions`** mỗi lần cần, không lưu riêng, nên không bao giờ bị lệch. Dữ liệu cá nhân vài nghìn dòng thì tính trực tiếp vẫn nhanh.

### Dữ liệu mặc định khi mở lần đầu

- Quỹ: chỉ **một quỹ "Quỹ chung"** (người dùng chọn). Người dùng tự thêm quỹ sau.
  - Khi chỉ có một quỹ, form khoản thu tự chia toàn bộ vào quỹ đó và ẩn phần chia quỹ.
  - Từ hai quỹ trở lên mới hiện phần chia quỹ và nút "Chia theo %".
- Danh mục thu: Lương, Thưởng, Kinh doanh, Được cho, Khác.
- Danh mục chi: Ăn uống, Đi lại, Nhà cửa, Hóa đơn, Mua sắm, Sức khỏe, Học tập, Giải trí, Hiếu hỉ, Khác.
- Mỗi cái có emoji và màu riêng. *Lựa chọn của Claude,* người dùng sửa được hết.

### Khóa app

- PIN được băm bằng PBKDF2 (WebCrypto) với salt ngẫu nhiên, chỉ lưu bản băm.
- Màn hình khóa phủ toàn bộ app. Dữ liệu chỉ được render sau khi mở khóa.
- Khóa khi khởi động và khi `visibilitychange` sang hidden (quay lại là phải mở khóa).
- Face ID dùng WebAuthn với platform authenticator (`userVerification: 'required'`):
  - Bật: gọi `navigator.credentials.create`, lưu credential id.
  - Mở khóa: gọi `navigator.credentials.get`, thành công thì mở. Không có server nên không kiểm chữ ký, đây chỉ là lớp chặn nhìn trộm.
  - Face ID thất bại hoặc bị hủy thì quay về nhập PIN.
  - Trên iOS, `get()` cần thao tác của người dùng, nên màn hình khóa có nút "Mở bằng Face ID". Nếu iOS cho phép thì thử gọi tự động khi mở app.
- Bật khóa là tùy chọn trong Cài đặt. Lần đầu mở app thì chưa có khóa.
- Quên PIN: **không có đường khôi phục** (người dùng chọn). Cách duy nhất là xóa app khỏi màn hình chính, cài lại, rồi nhập file sao lưu.
  - Vì vậy, khi bật khóa, app cảnh báo rõ điều này và đề nghị xuất file sao lưu ngay.
  - Màn hình khóa có dòng chữ nhỏ "Quên mã PIN?" để giải thích cách trên.

### Sao lưu

- Xuất: tạo file `spendly-YYYY-MM-DD.json` chứa mọi store trừ dữ liệu khóa. Dùng `navigator.share` với file nếu có (để lưu vào app Tệp), không có thì dùng link tải.
- Nhập: đọc file, kiểm tra cấu trúc và phiên bản, hỏi xác nhận, rồi thay toàn bộ trong một transaction.
- Gọi `navigator.storage.persist()` khi khởi động.
- Cài đặt hiện ngày sao lưu gần nhất. Trang chính nhắc nếu đã quá 30 ngày chưa sao lưu, hoặc chưa sao lưu lần nào mà đã có giao dịch. *Lựa chọn của Claude.*

### Ngày giờ

- Có một module tiện ích duy nhất: `today()`, `toKey(date)`, `parseKey(key)`, `addDays`, `daysInMonth`, lưới lịch tháng bắt đầu thứ Hai.
- Mọi hàm chỉ dùng giờ trên máy.
- Có test cho các trường hợp cuối tháng, năm nhuận, ngày 31.

### Deploy

- GitHub Actions: khi push lên `main` thì chạy `npm ci`, `npm test`, `npm run build`, rồi deploy lên GitHub Pages (`actions/deploy-pages`).
- `base` của Vite đặt bằng `/<tên-repo>/`.
- Manifest gồm: `display: standalone`, tên "Spendly", theme color, icon PNG 192/512 và `apple-touch-icon` 180.
- Có meta `apple-mobile-web-app-capable` và `apple-mobile-web-app-status-bar-style`.
- README tiếng Việt hướng dẫn cài lên iPhone: mở link trong Safari, bấm Chia sẻ, chọn Thêm vào MH chính.

### Cập nhật app

- Service worker mới tải về ở nền. App hiện "Có bản mới, bấm để cập nhật". Không tự reload giữa lúc đang nhập liệu.

## Tên và địa chỉ

- Tên app: **Spendly** (người dùng chọn). Repo: `spendly`, công khai.
- Địa chỉ: `https://<tài-khoản>.github.io/spendly/`. Không đổi tên repo sau khi đã có dữ liệu thật, vì dữ liệu trên iPhone gắn với địa chỉ này.

## Để người xây dựng tự quyết

- Bảng màu cụ thể, bộ emoji, bố cục chi tiết từng form, hiệu ứng chuyển cảnh.
- Cách chia component và store của Svelte.
- Có tạo icon app bằng SVG rồi xuất PNG hay không.
- Rút gọn số tiền trong ô lịch cho vừa chỗ (ví dụ `1,2tr`, `350k`).
