# 36Chinese · 36中文

Ứng dụng học tiếng Trung phổ thông cho người Việt, dùng chữ giản thể.

- 4 bài nhập môn với 24 từ và cụm từ, Pinyin, nghĩa và câu ví dụ.
- Minh họa bốn thanh điệu và thanh nhẹ. Nút nghe dùng giọng zh-CN của trình duyệt, có thể cần mạng và giọng đọc cài trên thiết bị.
- Tìm từ, lưu vào sổ, lật thẻ và tự đánh giá. Chọn “Chưa nhớ” để ôn sau 10 phút. Chọn “Đã nhớ” để ôn sau 1 ngày, sau đó tăng gấp đôi đến 60 ngày.
- Khách học trên trình duyệt. Khi đăng nhập Google, sổ từ, thẻ ôn và lịch học đồng bộ qua Supabase. Trong Tài khoản, chọn **Nhập tiến độ khách** để gộp thủ công. Dữ liệu khách vẫn còn trên máy.
- Khi mất mạng, thao tác chưa đồng bộ được xếp hàng riêng theo tài khoản. Mở lại ứng dụng với cùng tài khoản để thử lại trước khi xóa dữ liệu trình duyệt.

## Phát triển

Dùng Node.js 24 và npm. Chạy `npm ci` rồi `npm run dev`. Mở http://localhost:3000.

## Kiểm tra

- `npm test` kiểm tra lịch ôn.
- `npm run build` kiểm tra TypeScript và tạo bản production.
- `npm start -- -p 3636` rồi chạy `node tests/smoke.mjs` ở cửa sổ khác với Chrome đã cài.

## Google và Supabase

Nếu thiếu cấu hình, ứng dụng chạy ở chế độ khách. Để dùng đăng nhập, áp dụng migration trong `supabase/migrations` cho dự án mới và bật Google trong Supabase Auth. Khai báo URL callback do Supabase cung cấp trên Google Cloud. Đặt Site URL và các redirect URL chính xác cho website và môi trường phát triển. Thêm các biến sau vào `.env.local` hoặc Vercel trước khi build.

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

Chỉ đặt Google Client Secret trong Supabase. Không dùng service role trong trình duyệt. Bảng learner_progress dùng RLS theo auth.uid() và kiểm tra revision để tránh ghi đè phiên bản mới trên thiết bị khác.

Để kiểm thử mô phỏng đăng nhập và hai thiết bị, chạy `npm start -- -p 3691` sau khi build có cấu hình Supabase, rồi chạy `node tests/account.mjs`. Kiểm thử này giả lập phản hồi của Google và Supabase.
