# Nghĩa tiếng Việt cho từ vựng Nhật

Dữ liệu trong thư mục này được trích lọc và chuyển đổi từ [Từ điển Nhật - Việt Bunchaway](https://github.com/bunchaway/tu-dien-nhat-viet), do Bunchaway phát hành dưới giấy phép [Creative Commons Attribution-ShareAlike 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Dữ liệu dẫn xuất này tiếp tục được phát hành theo CC BY-SA 4.0.

Mỗi mục được liên kết với ID của [OpenJLPT](https://github.com/evanclan/OpenJLPT) theo cách viết chính xác. Các cách viết có nhiều cách đọc trong tập OpenJLPT và các khóa trùng trong dữ liệu nguồn được bỏ qua. Nguồn Bunchaway không ghi cách đọc hoặc ID nghĩa, vì vậy nghĩa được cung cấp để tham khảo, không đảm bảo tương ứng từng nghĩa tiếng Anh hoặc phân biệt hết mọi từ đồng hình. Vui lòng đối chiếu ngữ cảnh khi học.

`meta.json` ghi checksum của tệp nguồn và số mục được ghép theo cấp. Có thể tái tạo từ CSV gốc bằng `python scripts/build-japanese-vietnamese.py path/to/final.csv`.

Dự án biên soạn thêm các nghĩa còn thiếu dựa trên mục từ và cách đọc OpenJLPT trong `src/japanese/curated-n1.ts` đến `curated-n5.ts`. Một bản dịch ví dụ do dự án biên soạn cho câu `もうスミスさんに会われましたね。` được lưu trong `src/japanese/data.ts`. Các bản dịch ví dụ khác lấy từ Tatoeba được ghi nguồn riêng trong `public/japanese/tatoeba-vi/NOTICE.md`.
