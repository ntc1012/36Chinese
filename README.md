# 36Chinese · 36中文

Ứng dụng học tiếng Trung phổ thông cho người Việt, dùng chữ giản thể.

- 4 bài nhập môn với 24 từ và cụm từ, Pinyin, nghĩa và câu ví dụ.
- Minh họa bốn thanh điệu và thanh nhẹ. Nút nghe dùng giọng zh-CN của trình duyệt, có thể cần mạng và giọng đọc cài trên thiết bị.
- Tìm từ, lưu vào sổ, lật thẻ và tự đánh giá. Chọn “Chưa nhớ” để ôn sau 10 phút. Chọn “Đã nhớ” để ôn sau 1 ngày, sau đó tăng gấp đôi đến 60 ngày.
- Tiến độ chỉ lưu trong localStorage của trình duyệt hiện tại. Xóa dữ liệu trang sẽ xóa tiến độ.

## Phát triển

Dùng Node.js 24 và npm. Chạy `npm ci` rồi `npm run dev`. Mở http://localhost:3000.

## Kiểm tra

- `npm test` kiểm tra lịch ôn.
- `npm run build` kiểm tra TypeScript và tạo bản production.
- `npm start -- -p 3636` rồi chạy `node tests/smoke.mjs` ở cửa sổ khác với Chrome đã cài.

Dự án Next.js không cần khóa API. Có thể triển khai trực tiếp trên Vercel với cấu hình mặc định.
