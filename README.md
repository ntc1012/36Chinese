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

## Kho từ HSK

Mở **Từ vựng** để chọn cấp, lọc theo trạng thái học, tìm chữ Hán, Pinyin hay nghĩa Việt. Nút **Học 10 từ mới** lấy tối đa 10 mục chưa học trong kết quả lọc. Từng mục có lịch ôn riêng, kể cả khi một chữ xuất hiện nhiều lần. Một số thẻ có câu ví dụ song ngữ.

Bộ tham khảo GF 0025-2021 có 11.092 mục, với 500, 772, 973, 1.000, 1.071, 1.140 mục ở các cấp 1 đến 6 và 5.636 mục ở nhóm 7–9. Đây là chuẩn phân cấp 2021, khác danh mục thi tháng 11/2025. Các mục cấp 2 trở lên chủ yếu ghép tự động, cần tiếp tục rà soát nghĩa theo ngữ cảnh.

- [Nguồn, giấy phép và thay đổi](public/hsk-sources.txt). Dữ liệu [hsk.json](public/hsk.json) phát hành theo CC BY-SA 4.0.
- Chạy `python scripts/hsk.py` với Python 3 để tạo lại JSON từ hai bản nguồn đã ghim và các nghĩa trong `scripts/glosses.txt`. Thứ tự trường là chữ, Pinyin, nghĩa Việt, cấp, mã ôn tập, chữ phồn thể hỗ trợ tra cứu.
- Không thay đổi mã ôn tập khi cập nhật dữ liệu. Chữ đầu tiên giữ khóa dạng chữ Hán tương thích bản nhập môn, các mục trùng dùng mã riêng.
- Chạy `node tests/library.mjs` với biến môi trường BASE_URL trỏ tới ứng dụng đang chạy để kiểm tra kho từ trên máy tính và điện thoại.

## Pinyin và thanh điệu

Bảng chính có 411 âm tiết, lọc theo 21 thanh mẫu và 36 vận mẫu. y và w là nhóm tra cứu theo cách viết. Dùng `nv3`, `nü3` hoặc `nǚ` để thử tìm âm. Bốn dạng luyện cho mỗi âm tiết minh họa thanh điệu, kể cả tổ hợp ít dùng. Nghe thanh nhẹ trong từ hai âm tiết. Thán từ và âm hiếm nằm trong ghi chú riêng.

Bài nghe gồm thanh đơn, phân biệt thanh 2 và 3, nhận diện thanh cuối. Điểm cao nhất của mỗi dạng được lưu trong tiến độ cá nhân. Micro chỉ bật khi nhấn Đọc theo, thu tối đa bốn giây. Bản thu tạm nằm trong bộ nhớ trình duyệt để người học tự so sánh và không gửi lên máy chủ.

Âm thanh [Audio-CMN](https://github.com/hugolpz/audio-cmn) (CC BY-SA 4.0, 2015), Chen Wang, Yue Tan, Nicolas Vion, Hugo Pierre Lopez. Xem [ghi nguồn các bản thu](public/pinyin/NOTICE.txt). Tham khảo [bảng ghép âm](https://en.wikipedia.org/wiki/Pinyin_table) và [Mastering Mandarin Sounds](https://pressbooks.uiowa.edu/zheng/).

Chạy `node tests/pinyin-browser.mjs` với BASE_URL trỏ tới ứng dụng để thử nghe, ghi âm bằng micro giả lập, làm bài và xem điểm trên hai kích thước màn hình.

## Luyện viết chữ Hán

Mở Luyện viết hoặc chọn một từ trên thẻ học để tập từng chữ. Xem thứ tự nét, tô theo mẫu hoặc ẩn mẫu để tự viết. Nét sai hai lần sẽ được gợi ý. Ứng dụng lưu số lần sai ít nhất cho mỗi chữ đã hoàn thành và đồng bộ khi đăng nhập. Đường bút được xử lý ngay trong trình duyệt.

[Hanzi Writer](https://hanziwriter.org/) kiểm tra gần đúng hình dạng, hướng và thứ tự nét. Khi chạy npm run dev hoặc npm run build, scripts/writing-data.mjs chia [dữ liệu nét](https://github.com/chanind/hanzi-writer-data) thành các tệp tĩnh tải theo nhu cầu. Giấy phép được phân phối tại /strokes/ARPHICPL.TXT và /strokes/hanzi-writer-license.txt.

Đặt BASE_URL tới ứng dụng rồi chạy node tests/writing-browser.mjs để kiểm tra với chuột và cảm ứng mô phỏng trên Chrome.

## Dashboard và thống kê

Tổng quan hiển thị nhiệm vụ theo ngày địa phương và biểu đồ 7 ngày. Mở Kho học để xem bài học, kho HSK và sổ từ. Luyện tập chứa Pinyin, bài nghe và luyện viết. Thống kê hiển thị cách tính XP, cấp độ và các kỷ lục. Nút mặt trăng đổi giao diện riêng cho trình duyệt.

XP được suy ra từ lịch ôn và hoạt động từng ngày. Khi đồng bộ, cùng một từ, chữ, dạng nghe hoặc phút hoạt động chỉ được ghi nhận một lần trong ngày. Thời gian là ước tính theo phút trọn vẹn trong phiên có tương tác.

## Bộ từ cá nhân và chủ đề

Vào Kho học → Bộ từ để học 32 chủ đề, sao chép một chủ đề hoặc tự tạo bộ. Thẻ từ có sẵn dùng chung lịch ôn với kho HSK. Đánh dấu khó, ghi chú và lưu trữ áp dụng trong từng bộ. Lưu trữ thẻ HSK trong một bộ vẫn giữ lịch ôn chung. Từ tự nhập có lịch riêng, xóa từ tự nhập sẽ bỏ cả lịch ôn của từ đó.

Nhập CSV UTF-8, dán từ bảng tính hoặc dùng trang đầu của tệp XLSX. Các cột theo thứ tự gồm chữ Hán, Pinyin, nghĩa Việt, ghi chú, từ khó và lưu trữ. Hai cột cuối dùng 1 hoặc 0. Có thể chỉ điền chữ Hán nếu đã có trong kho. Khi có nhiều nghĩa nên chọn trực tiếp từ Kho HSK. Xuất Excel để lấy mẫu. Tệp được đọc trong trình duyệt. Các mục đã nhập được lưu cùng tiến độ cá nhân.

## Bộ thủ và cấu tạo chữ

Mở Kho học → Bộ thủ hoặc chọn từng chữ trên thẻ từ. Màn luyện viết có mục mở rộng để tra cứu mà vẫn giữ bài đang viết. Số nét lọc theo 214 bộ Khang Hy, số nét luyện theo mẫu Hanzi Writer. Xem [nguồn và giấy phép](public/hanzi-sources.txt). Sau npm ci, chạy node scripts/writing-data.mjs rồi python scripts/characters.py để tạo lại dữ liệu. Các tệp được phục vụ tĩnh, không cần truy vấn API khi học.

## Nghe từ vựng

Trong Kho học → Từ vựng, chọn cấp độ và bộ lọc rồi nhấn Nghe để phát toàn bộ kết quả, kể cả các trang sau. Bộ từ, Sổ từ và Ôn tập cũng dùng cùng trình phát. Tốc độ và số lần lặp được lưu trên trình duyệt. Phát tiếp bắt đầu lại từ đang nghe. Nghe thụ động không cộng XP hay đổi lịch ôn.

Âm tiết có thanh điệu dùng MP3 Pinyin cùng website. Bản thu từ vựng chưa có trên website được yêu cầu trực tiếp từ raw.githubusercontent.com khi phát, với tên tệp chứa từ tương ứng. Cần mạng. Nếu thiếu bản thu, có nhiều phiên âm HSK cho một từ ghép hoặc tải lỗi, ứng dụng thử giọng zh-CN của trình duyệt. Phát âm có thể khác ngữ cảnh. Xem [ghi nguồn Audio-CMN](public/pinyin/NOTICE.txt).

Tạo lại danh sách bằng node scripts/audio-index.mjs <đường-dẫn-repo-audio-cmn> với bản Git chứa commit đã ghim. Chạy lại khi thay đổi danh sách HSK hoặc tệp Pinyin.

## Ngữ pháp

Kho học → Ngữ pháp gồm 106 bài tự biên soạn. Cấp độ tham khảo [danh mục ngữ pháp 2021](https://github.com/krmanik/HSK-3.0/tree/main/New%20HSK%20(2021)/HSK%20Grammar), không bao phủ toàn bộ đề cương. Ví dụ có thể dùng từ ngoài cấp. Chọn nghe để phát câu bằng giọng tiếng Trung của trình duyệt. Mỗi bài có một câu điền khuyết và một bài xếp cụm theo đúng câu mẫu. Điểm cao nhất được lưu theo mã bài, lần đầu đạt 2/2 nhận 25 XP.

## Chép chính tả

Trong Luyện tập → Chép chính tả, chọn cấp HSK và độ dài bài. Hai dạng luyện từ ưu tiên bản thu Audio-CMN. Hai dạng luyện câu dùng 106 ví dụ trong kho ngữ pháp và cần giọng đọc zh-CN của thiết bị. Nhập Pinyin bằng dấu hoặc số, dùng v hoặc u: cho ü và 5 hoặc 0 cho thanh nhẹ. Chấm thanh gốc theo từ điển. Bài chữ Hán bỏ qua khoảng trắng và dấu câu.

Kết quả phân biệt sai thanh, sai âm, sai chữ, thiếu, thừa và câu bỏ qua. Chỉ điểm phần trăm cao nhất mỗi ngày theo dạng được lưu cùng tiến độ. Luyện lại lỗi trong lượt hiện tại không ghi đè điểm. Mỗi dạng hoàn thành lần đầu trong ngày cộng 20 XP và được tính vào nhiệm vụ nghe.

## Luyện dịch

Mở Luyện tập → Luyện dịch để chọn Việt → Trung, Trung → Việt hoặc xếp câu. Bản đồ có 24 chủ đề, mỗi chặng gồm 5 câu. Đúng 4 câu khác nhau trong một dạng sẽ mở chặng tiếp theo. Có thể chọn tự do để luyện vượt chặng.

Chấm theo đáp án đã biên soạn, bỏ qua chữ hoa và dấu câu, giữ dấu tiếng Việt. Phản hồi đối chiếu với đáp án gần nhất theo số lần sửa ký tự hoặc từ. Các cách dịch khác vẫn có thể đúng. Câu trả lời chỉ ở trong lượt học. Ngày đầu làm đúng từng câu theo từng dạng được lưu với tiến độ để tính 5 XP một lần. Mã tiến độ dựa trên mã chủ đề, dạng và vị trí câu nên giữ thứ tự câu khi cập nhật dữ liệu.

## Giai đoạn 12 · Shadowing

Trong **Luyện tập → Luyện nói**, chọn âm tiết, cụm từ hoặc câu hội thoại. Phần hội thoại dùng chung 120 câu thuộc 24 chủ đề với Luyện dịch. **Nghe rồi nhại** phát mẫu trước khi bắt đầu ghi tối đa 15 giây. **Mẫu → Tôi** phát nối tiếp để nghe đối chiếu. Micro cần HTTPS hoặc localhost và quyền truy cập. Bản ghi chỉ giữ trong bộ nhớ của trang tới khi ghi đè, xóa, đổi mẫu hoặc rời bài.

Ứng dụng dùng YIN để ước lượng cao độ trên thiết bị. Đồ thị so sánh theo thời gian tương đối và số bán âm so với trung vị riêng của mỗi giọng. Mẫu Audio-CMN có thể hiển thị hai đường. Với câu hội thoại, trình duyệt đọc tiếng Trung và chỉ bản ghi người học có dữ liệu để vẽ. Đường cao độ không xác nhận người học đã nói đúng từ. Chỉ mã mẫu và ngày luyện đầu tiên có cao độ đo được được lưu trong tiến độ (+5 XP mỗi mẫu).

## Giai đoạn 13 · Đọc hiểu

Mở **Luyện tập → Đọc hiểu**. Có 28 bài tự biên soạn, chia theo độ khó tham khảo HSK 1–6 và 7–9. Bài có thể chứa từ vượt cấp. Chạm vào một từ để xem nghĩa, nghe và thêm vào bộ cá nhân. Từ mở rộng dùng thẻ tự tạo. Pinyin hiển thị theo dạng từ điển. Nghe toàn bài dùng giọng zh-CN của trình duyệt, hỗ trợ tốc độ và lặp theo câu.

Mỗi câu hỏi có một câu dẫn chứng và bản dịch. Mỗi câu trả lời đúng lần đầu nhận 5 XP. Tiến độ được đồng bộ theo mã bài và vị trí câu hỏi, nên giữ nguyên thứ tự câu hỏi đã phát hành trong `app/reading.json`.

## Giai đoạn 13.5 · Nhập học liệu mở

[Quy trình nhập, lọc và duyệt](scripts/CORPUS.md) dùng Python 3.11+ và thư viện chuẩn. Dữ liệu thô nằm ngoài ứng dụng. Trong Kho học → Từ vựng, các ví dụ bổ sung dùng [nguồn Tatoeba](public/example-sources.txt). Thẻ nhập môn và ví dụ biên soạn trước đó luôn được ưu tiên.

## G02 · Game Center và Hanzi Legends

Mở **Game** và chọn một trong hai chế độ. G02 thay màn bắn thủ công của G01, giữ phong cách pixel art và bộ 30 từ nhập môn.

- **Typing Battle** có 3 tim, mục tiêu 15 câu đúng. Năm mức gồm chép Pinyin, Pinyin không dấu, Pinyin có dấu hoặc số, nhập chữ Hán theo nghĩa Việt và nghe rồi nhập chữ Hán. Bấm loa để nghe ở mức cuối, mức này không đếm ngược. Mỗi câu đúng có 5–30 vàng tùy mức độ. Trả lời sai, hết giờ hoặc bỏ qua sẽ mất một tim.
- **Idle Battle** tự đánh mỗi giây. Hạ 10 yêu linh có thưởng sẽ lên một ải. Vàng dùng để nâng cấp kiếm khí, mỗi cấp thêm 4 sát thương cơ bản cho Idle. Trắc nghiệm cho chọn một trong bốn nghĩa. Có thể tiếp tục trả lời khi cạn Linh lực.
- Mỗi đáp án đúng ở cả hai chế độ hồi 10 Linh lực, tối đa 100. Mỗi chuỗi 5 câu đúng làm mới hiệu ứng nhân đôi sát thương trong 30 giây Idle có Linh lực, không cộng dồn. Chỉ Idle tiêu hao 5 Linh lực/phút. Hết Linh lực, nhân vật vẫn đánh nhưng ngừng nhận vàng và tiến ải.
- Esc hoặc chuyển tab sẽ tạm dừng. Không có phần thưởng khi đóng trang, ở tab nền hoặc rời trận. Thời gian tính bằng các khoảng hoạt động liên tiếp, không dùng chênh lệch thời gian từ lần đăng nhập trước.
- Phiên gõ và chuỗi hiện tại kết thúc khi rời trận. Điểm game tách khỏi XP học tập. G03 bổ sung đồng bộ ví và các chỉ số dài hạn.

Kiểm tra luật chơi bằng `node --test tests/survivor.test.mjs`.

## G03 · Tu luyện nhân vật

Trong **Game → Tu luyện nhân vật**, chọn ×1, ×10, ×100 hoặc MAX, sau đó mua trên từng thẻ. MAX tìm số cấp tối đa theo số dư và giới hạn riêng. Giá mỗi cấp tăng tuyến tính, tổng giá mua nhiều cấp bằng tổng từng lần mua lẻ. Vàng, linh thạch, HP, sát thương và các cấp dùng số nguyên lớn, chuyển thành chuỗi thập phân khi lưu JSON.

- Công kích, sinh lực, phòng thủ, sát thương chí mạng, thu nhập vàng và ngọc công kích không giới hạn cấp. Tốc độ tối đa 3 đòn/giây, chí mạng 100% và hút máu 20%. Phần trăm chí mạng tích lũy theo từng đòn. Mỗi 3 giây yêu linh phản công, hết HP nghỉ 5 giây. Vàng cơ bản mỗi quái bằng 5 cộng căn bậc hai số ải làm tròn lên. Phần lẻ của vàng và hút máu được cộng dồn.
- Mỗi 10 từ khác nhau trả lời đúng trong ngày nhận 1 linh thạch, tối đa 3 viên/ngày dùng chung hai chế độ. Đổi ngày theo UTC+7. Mỗi cấp ngọc cộng 10% công cơ bản. Typing Battle chỉ thưởng vàng 3 lượt đúng đầu tiên cho mỗi từ trong ngày. Vẫn hồi Linh lực khi ôn lại.
- Khách lưu riêng trên trình duyệt. Tài khoản đã đăng nhập dùng trường legends trong learner_progress của Supabase. Khi chưa có ví trên máy chủ, ví G02 của cùng tài khoản trên máy đầu tiên sẽ được dùng làm dữ liệu ban đầu. Ví khách không tự chuyển sang tài khoản. Không cộng gộp nhiều ví G02.
- Thao tác trả lời đúng và mua được gửi ngay, thời gian Idle đang hoạt động được gom tối đa 15 giây giữa các đợt gửi khi trực tuyến. Khi mất kết nối, hàng đợi lưu cục bộ và thử lại khi vào Game, có mạng hoặc quay lại tab. Mỗi thiết bị có số thứ tự thao tác để tránh tính trùng. Nếu thiết bị khác đã mua cùng chỉ số và giá thay đổi, giao dịch cũ bị bỏ qua. Hãy đợi trạng thái “Đã đồng bộ” trước khi đổi thiết bị hoặc xóa dữ liệu trang.
- Máy khách tính kết quả cho game chơi đơn. Quyền truy cập từng tài khoản do Supabase quản lý. Hệ thống chưa xác minh thành tích bằng máy chủ độc lập và chưa phù hợp cho giao dịch tiền thật hay xếp hạng cạnh tranh.

Chạy `npm test` để kiểm tra công thức và đồng bộ. Bài kiểm tra `tests/account.mjs` mô phỏng máy chủ cho hai trình duyệt, bao gồm nâng cấp ngoại tuyến và kết nối lại.

## G04 · Kho từ dùng chung trong Game

Tại **/game**, mặc định là HSK 1. Chọn tất cả 11.092 mục HSK, một cấp, một trong 32 chủ đề, bộ cá nhân hoặc danh sách đến hạn. Trận dùng danh sách lúc bắt đầu. Mục đã lưu trữ trong bộ cá nhân được bỏ qua. Chơi với từ đến hạn không thay đổi lịch ôn.

- Typing Battle có thêm nghe rồi gõ Pinyin có thanh và nghe rồi nhập chuỗi thanh. Ví dụ với 朋友, nhập péngyou hoặc peng2you5 khi luyện Pinyin, nhập 25 khi luyện thanh. Thanh nhẹ chấp nhận cả 0 và 5. Các câu nghe không đếm ngược.
- Idle Battle hỗ trợ chọn nghĩa, Pinyin, nghe chọn chữ Hán và nghe chọn chuỗi thanh. Khi thiếu lựa chọn phân biệt được, game bổ sung đáp án nhiễu từ bộ nhập môn.
- Bộ lọc Audio-CMN dùng chỉ mục bản thu của kho từ. Người chơi có thể nghe lại. Khi thiếu hoặc không tải được bản thu, ứng dụng thử giọng tiếng Trung của trình duyệt. Nếu phát thất bại, có thể đổi câu nghe mà vẫn giữ tim.

## B01 · Thử nghiệm người dùng

Từ trang Hôm nay, chọn trình độ, trọng tâm và 5, 10, 15 hoặc 30 phút hoạt động mỗi ngày. Có thể để sau hoặc thay đổi khi cần. Kế hoạch dùng chung cơ chế lưu tiến độ. Khi nhập dữ liệu khách, ưu tiên kế hoạch có sẵn của tài khoản.

Thanh Beta mở thông tin phiên bản, quyền riêng tư, báo lỗi và góp ý. Nút cờ bên cạnh từ điền sẵn chữ, Pinyin và nghĩa để người học kiểm tra trước khi gửi. Khách có thể tự gửi qua email. Tài khoản đăng nhập gửi trực tiếp.

- Khi triển khai dự án mới, áp dụng các migration trong supabase/migrations theo thứ tự thời gian.
- Người quản lý dự án xem phản hồi tại Supabase → Table Editor → beta_feedback, sắp xếp created_at giảm dần. Đây là nội dung do người dùng nhập. Tránh công khai bản ghi hoặc mã tài khoản.
- Chỉ cấp quyền thêm các trường nội dung cho authenticated. Máy chủ xác định tài khoản và thời điểm, giới hạn một phản hồi mỗi tài khoản trong từng khoảng 30 giây cố định. Ứng dụng không được đọc, sửa hoặc xóa bản ghi.
- Trước khi mở rộng Beta, kiểm tra chuyển thiết bị với tài khoản thử, khả năng nghe trên thiết bị thật và theo dõi dung lượng Supabase. B01 chưa có trang quản trị riêng hoặc dịch vụ phân tích hành vi.

## B01.5 · Điều hướng và tiếp tục học

- Dùng kính lúp hoặc Ctrl/Cmd + K để tìm tính năng, bài nhập môn, bộ cá nhân, chữ Hán, Pinyin và nghĩa. Dùng ↑ ↓ và Enter để chọn. Nút quay lại dùng lịch sử điều hướng trong app, khi mở trang trực tiếp sẽ về Tổng quan.
- Tổng quan giữ vị trí của một phiên Flashcard hoặc Học 4 bước từ hai thẻ trở lên cho mỗi tài khoản trên trình duyệt hiện tại. Phiên lưu theo mã từ. Câu chưa chuyển tiếp có thể được hỏi lại, văn bản đang gõ không được lưu. Xóa hoặc lưu trữ từ trong phiên có thể khiến phiên đó không mở lại được.
- Sau bài học, chọn ôn tập hoặc chuyển bộ vừa học sang Game và Nghe chép. Danh sách gần nhất lưu theo tab và tài khoản. Đường dẫn không chứa từ riêng tư. Nghe chép lọc theo bản thu và dạng bài khả dụng.
- Kiểm tra luồng trên màn hình 375 px bằng BASE_URL và node tests/navigation.mjs trên bản build đang chạy.

## B02 · Quản trị Beta

Đăng nhập Google, mở **Tài khoản → Quản trị Beta** hoặc vào **/admin**. Trang quản trị có ba mục.

- **Phản hồi** — tìm theo mã, từ, nội dung, ghi chú, phiên bản hoặc đường dẫn. Lọc theo trạng thái, loại và mức ưu tiên. Mỗi trang tối đa 15 phiếu. Khi xử lý, đổi trạng thái và lưu ghi chú nội bộ. Nếu phiên bản phiếu đã thay đổi, sao chép ghi chú trước khi tải lại. Thay đổi trạng thái không sửa nội dung gốc, không gửi thư và không tự sửa kho từ.
- **Người dùng** — tổng số tài khoản, số bản tiến độ, kế hoạch và hoạt động trong 7 hoặc 30 ngày. Tài khoản hoạt động có ngày trong days hoặc activity của tiến độ đã đồng bộ. Đây là chỉ báo hoạt động học, không phải số lượt xem hay người đang trực tuyến. Ngày hoạt động theo thiết bị, đăng ký theo giờ Việt Nam. Không thu thập tiến độ khách.
- **Tình trạng** — thời gian trả lời truy vấn quản trị, kiểm tra Supabase Auth và khả năng truy cập các tệp HSK, Pinyin, nét viết. Trang tự cập nhật mỗi phút khi hiển thị. Đây là kiểm tra từ trình duyệt, không phải dịch vụ cảnh báo chạy 24/7.

### Phân quyền và dữ liệu

Áp dụng migration admin_portal sau beta_feedback. Dự án mới khởi đầu không có quản trị viên. Người vận hành có quyền SQL trong Supabase thêm hoặc xóa mã UUID tài khoản Google đã xác minh tại admin_internal.members. Không công khai schema admin_internal qua Data API. Không cấp quyền xem trực tiếp bảng này cho người dùng ứng dụng. Mỗi thao tác quản trị kiểm tra lại mã người dùng và phiên Supabase còn tồn tại. Không cấp quyền từ email hay trường người dùng tự sửa. Ứng dụng không cần service role key.

Phiếu được quản lý qua admin_portal. Danh sách không trả mã tài khoản người gửi, email hoặc dữ liệu học cá nhân. Người dùng có thể tự nhập thông tin riêng tư vào phản hồi, vì vậy tránh chia sẻ ảnh chụp hoặc nội dung phiếu ra bên ngoài.

Báo cáo lỗi tự động ghi nhận một số lỗi trình duyệt, hiển thị, tải kho, đồng bộ và trình phát âm thanh chung. Mỗi nhóm lỗi giới hạn một bản ghi mỗi tài khoản trong từng khung 10 phút. Chỉ lưu mã tài khoản, nhóm lỗi, chỉ số màn hình, phiên bản và thời điểm. Không ghi văn bản ngoại lệ hoặc URL. Có thể tắt trong **Beta → Quyền riêng tư** trên từng thiết bị. Bảng tổng hợp hiển thị 24 giờ gần nhất. Khi quản trị viên tải tổng quan, máy chủ dọn tín hiệu cũ hơn 30 ngày. Nếu máy chủ không truy cập được, bản ghi có thể không đến nơi.

### Kiểm tra

Đặt BASE_URL trỏ tới bản build chạy cục bộ. Chạy node tests/admin.mjs và node tests/account.mjs để thử giao diện với xác thực và phản hồi Supabase mô phỏng. Phân quyền cơ sở dữ liệu cần được xác minh riêng với vai trò authenticated và anon.

## B03 · Closed Beta tự nguyện

Chế độ khách và tài khoản thông thường vẫn hoạt động. Từ **Quản trị Beta → Closed Beta**, quản trị viên tạo nhóm từ 1 đến 100 chỗ và sao chép liên kết để chia sẻ riêng. Liên kết có hiệu lực 14 ngày. Bất kỳ người nào có liên kết và tài khoản Google đều có thể tham gia nếu còn chỗ. Đóng liên kết để ngừng nhận người mới, không xóa thành viên hiện tại.

- Mã lời mời nằm trong phần fragment của URL và được giữ trong phiên tab để đi qua bước Google. Người dùng cần chọn tham gia sau khi đăng nhập. Mỗi tài khoản tham gia tối đa một nhóm.
- Sau một lượt Flashcard hoặc Học 4 bước gồm ít nhất hai từ, thành viên có thể chấm độ dễ sử dụng từ 1 đến 5 hoặc gửi góp ý. Có thể chỉnh điểm và rời nhóm ở Tổng quan. Rời nhóm giải phóng chỗ, xóa mốc tham gia, mốc hoàn thành và điểm, giữ nguyên tiến độ học và phiếu đã gửi.
- Số người hoàn thành, đánh giá và gửi phản hồi được tính trên thành viên hiện tại. Số người gửi phản hồi tính theo tài khoản có phiếu kể từ lúc tham gia. Chỉ số hoàn thành do trình duyệt báo khi kết thúc bài, có thể thiếu khi mất mạng.
- Luồng thử gợi ý gồm mở liên kết, học thử ở chế độ khách, đăng nhập Google, tham gia nhóm, hoàn tất một bài, chấm điểm và báo lỗi nếu gặp vướng mắc. Tránh đưa mã mời hoặc dữ liệu cá nhân vào báo lỗi.
- Bản cài mới cần migration optional_beta_cohorts sau admin_portal. Không lưu mã mời thật trong mã nguồn. Kiểm thử giao diện trong tests/account.mjs, tests/admin.mjs và tests/navigation.mjs.
