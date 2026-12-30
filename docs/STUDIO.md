# Studio: sửa web từ xa

Địa chỉ: `minhhieu.design/studio`. Đăng nhập bằng mật khẩu, dùng được trên máy tính và điện thoại.

## Cài đặt (một lần)

1. **Tạo khoá GitHub.** GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token.
   - Repository access: Only select repositories → `hieu-portfolio`
   - Permissions: Contents = Read and write, Commit statuses = Read-only
   - Chọn hạn dùng và ghi nhớ ngày hết hạn: hết hạn thì studio không đăng được, phải tạo khoá mới.
2. **Thêm hai biến trên Vercel.** Project → Settings → Environment Variables, môi trường Production, đánh dấu Sensitive:
   - `STUDIO_GITHUB_TOKEN`: khoá vừa tạo
   - `STUDIO_PASSWORD`: mật khẩu tự đặt, ít nhất 14 ký tự
3. **Redeploy** để hai biến có hiệu lực.

Không để khoá hay mật khẩu trong code: repo đang công khai. Đổi mật khẩu là mọi thiết bị bị đăng xuất.

## Bốn phần

- **Work**: thêm, sửa, xoá, đổi thứ tự. Cover gồm ảnh (bắt buộc) và video. Trong trang dự án có ảnh và video, mỗi thứ rộng cả hàng hoặc nửa hàng (hai mục "Nửa hàng" liền nhau thành một hàng, cao bằng nhau, không bị cắt; điện thoại xếp trên dưới). Công tắc **Parallax** ở từng ảnh, video: ảnh trượt chậm trong khung khi cuộn, chỉ trên desktop (khung thấp hơn ảnh khoảng 13%, không cắt hai bên). Người tham gia: tự đặt nhãn cho từng dự án. Tag tìm kiếm: các nút lọc trong ô tìm kiếm của web, chọn sẵn hoặc tự thêm (quản lý chung ở Settings).
- **Gallery**: thêm ảnh, video, sửa alt text, đổi chỗ, thay, gỡ. Ba cột trong studio là ba cột trên desktop: sửa cột nào chỉ đổi cột đó. Màn hình động (số liệu tự đếm, Light/Dark) là code: đổi chỗ, gỡ và đưa lại được.
- **About**: ảnh chân dung, câu mở đầu, khách hàng, kinh nghiệm, năng lực.
- **Settings**: title và mô tả chung, title và mô tả riêng của All projects, About, Gallery (để trống thì dùng bản chung), favicon (svg hoặc png), ảnh khi gửi link, email, điện thoại, mạng xã hội, âm thanh, và tag tìm kiếm (đổi tên, xoá, xếp thứ tự, thêm; đổi ở đây là mọi dự án đổi theo).

### Âm thanh (trong Settings)

- **Nhạc nền**: tải mp3, m4a hoặc wav, tối đa 4 phút. File trên 3 MB tự nén ngay trong trình duyệt (dùng Chrome bản mới). Nhạc phát lặp; khoảng lặng ở đầu và cuối file tự bỏ.
- **Hiệu ứng âm thanh**: mỗi tiếng một file, tối đa 5 giây: 5 tiếng giao diện, 8 tiếng game. Tiếng nào không có file thì dùng tiếng mặc định của web.
- **Âm lượng**: một thanh cho nhạc, một thanh cho hiệu ứng, 0–200%, 100% là mức gốc. File to hay nhỏ đều tự được chỉnh về cùng độ to với tiếng gốc trước, nên đổi file không cần chỉnh lại âm lượng.
- Nút ▶ phát đúng như trên web, kể cả âm lượng. Nút ✕ đưa về tiếng mặc định.

## Cách dùng

- Sửa gì cũng được giữ lại trên máy đang dùng cho tới khi bấm **Đăng lên web**. Bấm rồi thì web tự dựng lại, 1–2 phút là xong.
- Dự án nào xong mới đăng: thiếu tên, ảnh cover, mô tả, giới thiệu, năm, dịch vụ hoặc tag thì studio không cho đăng, nhưng vẫn giữ phần đang làm dở trên máy.
- Chữ quá dài hay mã màu sai thì studio báo, không tự cắt. Gỡ nhầm thì bấm **Hoàn tác** (8 giây). Đang tải ảnh, video thì chưa đăng được.
- Mỗi lúc chỉ sửa ở một tab; mở tab thứ hai thì studio hỏi có chuyển sang tab đó không. Nút mặt trăng / mặt trời đổi nền tối, sáng.
- Ảnh chỉ nhận webp (dưới 4 MB). Ảnh không đúng 4:3 thì studio cho chọn phần giữ lại. Video nén ngay trong trình duyệt (dùng Chrome bản mới).
- Mockup website và app bấm được là code: studio chỉ đổi chỗ hoặc gỡ, không tạo mới.

## Cho người viết code

- Mỗi lần đăng là một commit lên `main` qua GitHub API. **Luôn `git pull` trước khi sửa trên máy.**
- Chạy trên máy (`npm run dev`, `localhost:3000/studio`): không cần mật khẩu, chỉ máy đó mở được (thiết bị khác cùng Wi-Fi không vào được cả web lẫn studio). Muốn xem web đang làm bằng điện thoại: `npm run dev:phone`, khi đó studio khoá. "Lưu" ghi thẳng vào thư mục dự án. File bị thay được cất ở `.image-originals/studio-removed`.
- Ảnh đổi thì tên file đổi theo (mã ở cuối tên), vì trình duyệt giữ ảnh cũ một tháng.
- Giao diện theo Material 3 (m3.material.io): màu và thành phần ở `components/studio/m3.css`, `ui.tsx`; icon Material Symbols ở `icons.ts`; chữ Roboto, chỉ tải ở studio. Mặt nền xám trung tính thay cho hồng của M3, viền ô nhập nhạt hơn M3.
- Code: `app/studio`, `components/studio`, `lib/studio`. Dữ liệu: `content/projects.json`, `content/gallery.json`, `content/about.json`, `content/settings.json`.
