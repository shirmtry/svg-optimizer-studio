# SVG Optimizer Studio

**Website:** https://shirmtry.github.io/svg-optimizer-studio/

Bản mở rộng tiếng Việt của SVGOMG, giữ trình tối ưu và so sánh trực quan SVGO, bổ sung xử lý hàng loạt thành ZIP.

- Mở file, dán mã, xem trước và so sánh bản gốc / tối ưu; tùy chỉnh các plugin SVGO.
- Chọn tối đa 50 SVG (4 MB mỗi file, tổng 20 MB), áp dụng thiết lập hiện tại và tải ZIP.
- Báo lỗi từng file, tránh trùng tên trong ZIP; giữ bản gốc khi tối ưu không giảm dung lượng.
- Thống kê dung lượng bằng byte UTF-8, hỗ trợ nội dung tiếng Việt chính xác.
- Xem trước SVG như hình ảnh tĩnh để không thực thi script hoặc tải tài nguyên ảnh bên ngoài.
- Không analytics hoặc tải file lên máy chủ; thiết lập lưu cục bộ nếu trình duyệt cho phép.

## Chạy và kiểm thử

Yêu cầu Node.js 24 trở lên.

```sh
npm ci
npm run build
node scripts/serve.cjs
# http://127.0.0.1:4313
npm run test:e2e
```

Nếu máy chưa có trình duyệt cho kiểm thử: `npx playwright install chromium`. Bốn kịch bản E2E kiểm tra tải file, ZIP thật, cách ly preview và giao diện điện thoại. Workflow build và chạy E2E trước khi deploy GitHub Pages. Build kèm giấy phép gốc cùng thông báo của 23 thư viện runtime.

Tệp gốc không bị ghi đè. Tối ưu SVG không thay thế một bộ khử mã độc; kiểm tra các tùy chọn SVGO trước khi dùng file đầu ra trong ngữ cảnh có thể thực thi mã.

## Nguồn và giấy phép

Clone từ [jakearchibald/svgomg](https://github.com/jakearchibald/svgomg), commit `f925656d40a507c512bf95ee14ad16445a4ad3ed`. Giữ nguyên LICENSE.md (MIT), tác giả Jake Archibald, lịch sử Git và ghi nhận SVGO. README gốc ở [UPSTREAM.md](UPSTREAM.md), các thông báo bổ sung ở [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Tài liệu upstream

[SVGOMG](https://jakearchibald.github.io/svgomg/) is **[SVGO](https://github.com/svg/svgo)**'s **M**issing **G**UI, aiming to expose the majority, if not all the configuration options of SVGO.

## Feature requests

[Check out the issues](https://github.com/jakearchibald/svgomg/issues) to see what's planned, or suggest ideas of your own!

## Running locally

Install dependencies:

```sh
npm install
```

Run dev server:

```sh
npm run dev
```
