# Quy chuẩn ảnh và video

Áp dụng cho mọi ảnh, video đưa lên minhhieu.design từ nay về sau. Các mức dưới đây dựa trên số đo portorocha.com (27/12/2026) và cách web này đang hiển thị ảnh.

## Bảng xuất file

| Loại | Dùng ở đâu | Kích thước xuất (px) | Tỉ lệ | Định dạng | Nặng tối đa |
| --- | --- | --- | --- | --- | --- |
| Cover | Work, All project, đầu trang dự án | 2400 × 1800 | 4:3 | webp, chất lượng 80 | 350 KB |
| Ảnh lớn trong dự án | Trang chi tiết | rộng 2400, cao tùy ảnh | ưu tiên 3:2, 4:3, 16:9 | webp, 80 | 350 KB |
| Ảnh ghép rất cao (cao hơn rộng) | Trang chi tiết | rộng 2400 | tự do | webp, 80 | 500 KB |
| Màn hình website | Đặt trong khung trình duyệt | rộng 1920 | theo trang | webp, 80 | 250 KB |
| Màn hình điện thoại | Đặt trong khung máy | rộng 786 (393 × 2) | theo máy | webp, 80 | 200 KB |
| Ảnh Gallery | Gallery | 1200 × 900 | 4:3 | webp, 80 | 100 KB |
| Logo, icon | Mọi nơi | vector | – | svg | 15 KB |
| Video lặp | Gallery, thẻ dự án | 2 bản: rộng 1280 và 800 | theo clip | mp4 (H.264), không tiếng, 4–10 giây | 800 KB và 450 KB |

## Quy tắc

1. **Xuất từ file gốc**, đúng kích thước trong bảng. Không phóng to ảnh nhỏ: ảnh gốc nhỏ hơn thì giữ nguyên cỡ gốc.
2. **Không tự làm bản nhỏ cho điện thoại.** Next.js tự thu nhỏ và nén lại theo màn hình người xem. Riêng video thì phải tự xuất đủ hai cỡ.
3. **Quá mức nặng thì giảm chất lượng trước** (80 → 75 → 70), vẫn quá mới giảm kích thước. Chữ trong giao diện bị nhòe thì dừng lại và chấp nhận nặng hơn một chút.
4. **Không dùng GIF.** Ảnh động chuyển sang mp4.
5. **Chủ thể của cover nằm giữa**, chừa khoảng 10% mỗi cạnh, vì Work và All project có thể cắt bớt mép.
6. **Điện thoại và cửa sổ trình duyệt trong ảnh phải thấy trọn**, không bị cắt.
7. **Mỗi dự án 6–12 ảnh lớn**, tổng khoảng 2 MB trở xuống.

## Tên file và chỗ đặt

- Tên chữ thường, không dấu, nối bằng gạch ngang.
- Cover: `public/images/work/<du-an>/cover.webp`
- Ảnh lớn: `public/images/work/<du-an>/01.webp`, `02.webp`…
- Màn hình lẻ: `public/images/work/<du-an>/site/` (web) hoặc `app/` (điện thoại)
- Gallery: `public/images/shots/`; video: `public/videos/playground/<ten>-1280.mp4` và `<ten>-800.mp4`
- Bản gốc chưa nén: `.image-originals/` (không đưa lên GitHub)

Ảnh xem trước khi gửi link: `public/images/og/<địa chỉ dự án>.jpg`, 1200×630, JPG, dưới 150 KB.

## Kiểm tra trước khi đưa lên

- [ ] Đúng chiều rộng trong bảng
- [ ] Không vượt mức nặng tối đa
- [ ] Xem ở 100%: chữ còn nét
- [ ] Mô tả ngắn của dự án (`short`) tối đa khoảng 60 ký tự, vừa 2 dòng

## Số đo portorocha.com

Đo trang chủ và hai trang dự án (Tinder, Robinhood Market), màn 1440 × 900 @2x và điện thoại 390 × 844 @3x. "Giữa" là trung vị.

| Loại | Khách tải về | Nặng |
| --- | --- | --- |
| Ảnh lớn, máy tính | rộng 2992, tỉ lệ 3:2, avif, chất lượng 90 | giữa 196 KB ở trang chủ, 81–149 KB ở trang dự án; nặng nhất 632 KB |
| Ảnh đứng, máy tính | 1488 × 1984, tỉ lệ 3:4, avif | giữa 73–111 KB |
| Ảnh lưới, máy tính | rộng 922, avif | giữa 24 KB |
| Ảnh trong dự án, điện thoại | rộng 748, avif | giữa 22 KB, nặng nhất 47 KB |
| Hình thu nhỏ | 130 × 130, avif | 1–2 KB |
| Video | 3000 × 2000 hoặc 1500 × 2000, mp4, thường 4–15 giây | giữa 0,6–1 MB, nặng nhất 3,8 MB |

Nên học: một tỉ lệ chính xuyên suốt, thu nhỏ theo màn hình, ảnh ở xa thì tải sau. Không nên học: trang chủ của họ tải khoảng 15,5 MB ảnh trong 9 giây đầu trên máy tính; điện thoại vẫn nhận video cỡ máy tính (trang Tinder khoảng 23 MB); vài GIF nặng 1,7–2 MB.

## File hiện có vượt mức

Còn vài file chỉ lố nhẹ (dưới 45 KB) không ghi ở đây. Vẫn chạy bình thường, khi nào thay ảnh thì xuất lại.

| File trong `public/images/work/` | Nặng |
| --- | --- |
| vuon-uom/cover.webp | 601 KB |
| c-tvtl/cover.webp | 359 KB |
| memory-map/10.webp | 419 KB |
| vuon-uom/08.webp | 370 KB |

## Cỡ file trong studio

Bản hướng dẫn hiện ngay cạnh chỗ tải ảnh trong `/studio`; các con số nằm ở lib/studio/guide.ts.

| Loại | Xuất file | Dung lượng | Hiện ở |
| --- | --- | --- | --- |
| Desktop (bắt buộc) | 2400×1800, 4:3 | dưới 350 KB | Work, All projects, đầu trang dự án, ảnh xem trước khi gửi link |
| Mobile | 1800×1350, 4:3, chủ thể ở nửa trên | dưới 250 KB | Đầu trang dự án trên điện thoại, tablet dọc |
| Video | 1280×960, 4:3, 4–8 giây, 60 fps, không tiếng | dưới 1,5 MB | Thẻ ở All projects và danh sách Work trên điện thoại |
| Ảnh trong dự án | rộng 2400, cao tự do | dưới 350 KB (ảnh dọc dài 500 KB) | Trang chi tiết, cả hàng hoặc nửa hàng |
| Video trong dự án | rộng 1920, tỉ lệ tự do, 4–10 giây, 60 fps | dưới 2,5 MB | Trang chi tiết |
| Ảnh chân dung | 1050×1210 | dưới 120 KB | About |

Ảnh và video Gallery theo bảng đầu trang (1200×900; video 1280×960, hoặc quay màn hình ngang đặt trọn trên nền màu).

Studio tự cắt, thu nhỏ và nén theo bảng này, nên cứ tải bản gốc nét nhất.
