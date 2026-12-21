# Nhập học liệu Trung – Việt

Chạy từ thư mục gốc với Python 3.11+ và Node như ứng dụng. Bản dựng thông thường dùng dữ liệu đã duyệt trong Git và không tải kho thô.

## Nguồn và phạm vi

- [CVDICT của Phong Phan](https://github.com/ph0ngp/CVDICT) dựa trên CC-CEDICT, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Bản nhập giữ dạng phồn thể, giản thể, Pinyin số và các nghĩa. Dữ liệu từ điển chỉ dùng để rà soát, không tự thay nghĩa HSK. Khi chia sẻ bản từ điển chuyển đổi, kèm nguồn, thay đổi và giấy phép tương ứng như trong [ghi nguồn HSK](../public/hsk-sources.txt).
- [Tatoeba](https://tatoeba.org/en/downloads), [CC BY 2.0 FR](https://creativecommons.org/licenses/by/2.0/fr/). Dùng tệp câu chi tiết cmn, vie và liên kết trực tiếp cmn-vie. Không ghép qua ngôn ngữ trung gian. Mỗi ví dụ xuất bản có tên hai tác giả và liên kết hai câu ở [bảng nguồn](../public/example-sources.txt). Giấy phép âm thanh là vấn đề riêng, quy trình này chỉ nhập văn bản.
- [FLORES-200](https://github.com/facebookresearch/flores/blob/main/flores200/README.md) là bộ đánh giá dịch thuật. Chưa nhập vào kho học để có thể dùng độc lập khi đánh giá chất lượng dịch sau này.

## Nhập và kiểm tra

1. Chạy `npm run corpus:fetch` để tải lại bốn tệp và phân tích. Muốn dùng lại bản đã tải, chạy `npm run corpus:import`. Giữ bản sao thư mục `.corpus/raw` trước khi tải mới nếu cần tái lập bản cũ. Tatoeba thay đổi theo thời gian.
2. Đối chiếu `.corpus/report.json` với [bản ghi đợt đầu](corpus-report.json). Báo cáo chứa URL, SHA-256 của các tệp nguồn, số lượng theo trạng thái và từng cờ. Một dòng có thể có nhiều cờ. Thư mục `.corpus` bị Git bỏ qua.
3. Xem `.corpus/dictionary.jsonl` và `.corpus/pairs.jsonl` theo từng dòng JSON UTF-8. `candidate` chỉ có nghĩa là chưa thấy dấu hiệu bất thường. `review` cần xem xét, `duplicate` trỏ đến bản đầu, `reject` thiếu chữ Hán, thiếu chữ Việt hoặc có dấu hiệu hỏng dữ liệu. Tệp `.corpus/hsk-review.json` liệt kê thẻ hiện hành cần rà soát.
4. Khi duyệt cặp câu, kiểm tra ngữ nghĩa hai chiều, chủ thể, phủ định, lượng từ, thời gian, văn phong tiếng Việt và nghĩa cụ thể của từ trên thẻ. Không tự động xác nhận nghĩa dựa vào cờ. Từ như “xe” có thể đúng dù không có dấu. Số viết bằng chữ có thể khác biểu diễn bằng chữ số.
5. Thêm một dòng vào [reviewed.tsv](reviewed.tsv) theo thứ tự bốn cột cách bằng tab gồm ref, hash trong pairs.jsonl, mã nghĩa HSK và câu Việt đã biên tập. Chỉ chọn câu giản thể gốc có đủ tác giả và chưa có ví dụ khác trên thẻ. Nếu nguồn thay đổi, đối chiếu và duyệt lại từng dòng bị ảnh hưởng trước khi cập nhật hash.
6. Chạy `npm run corpus:publish`, `npm run corpus:test` và `npm test`. Kiểm tra thay đổi của app/reviewed-examples.json, public/example-sources.txt và reviewed.tsv cùng nhau trước khi phát hành. Lệnh publish chỉ tạo tệp trong repo. Không sửa mã từ, lịch ôn hoặc dữ liệu Supabase.

## Quy tắc chuẩn hóa

Nội dung dùng Unicode NFC, bỏ ký tự vô hình và gom khoảng trắng. Khóa so trùng dùng NFKC, bỏ dấu câu và phân biệt dấu thanh tiếng Việt. Từ điển xét cả Pinyin để giữ cách đọc khác nhau. Cùng câu Trung nhưng khác câu Việt là phương án cần xem xét. Các thay thế phồn thể từ bảng ánh xạ CVDICT chỉ là gợi ý, có thể sai ngữ cảnh và bị chặn khi xuất bản.

Bộ lọc tìm chữ Hán lẫn trong nghĩa Việt, ký tự ngoại ngữ, một số từ Anh, văn bản thiếu dấu, ký tự lặp bất thường, chênh lệch số, dấu hỏi và tỷ lệ độ dài. Các phép kiểm tra này không phát hiện hết lỗi chính tả hay dịch sai nghĩa.
