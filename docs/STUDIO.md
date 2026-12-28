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

## Ba phần

- **Work**: thêm, sửa, xoá, đổi thứ tự. Cover gồm ảnh (bắt buộc) và video. Trong trang dự án có ảnh và video, mỗi thứ rộng cả hàng hoặc nửa hàng (hai mục "Nửa hàng" liền nhau thành một hàng, cao bằng nhau, không bị cắt; điện thoại xếp trên dưới). Người tham gia: tự đặt nhãn cho từng dự án.
- **Gallery**: thêm ảnh, video, sửa alt text, đổi chỗ, thay, gỡ. Ba cột trong studio là ba cột trên desktop: sửa cột nào chỉ đổi cột đó. Màn hình động (số liệu tự đếm, Light/Dark) là code: đổi chỗ, gỡ và đưa lại được.
- **About**: ảnh chân dung, câu mở đầu, khách hàng, kinh nghiệm, năng lực, email, điện thoại, mạng xã hội.

## Cách dùng

- Sửa gì cũng được giữ lại trên máy đang dùng cho tới khi bấm **Đăng lên web**. Bấm rồi thì web tự dựng lại, 1–2 phút là xong.
- Dự án nào xong mới đăng: thiếu tên, ảnh cover, mô tả, giới thiệu, năm hoặc dịch vụ thì studio không cho đăng, nhưng vẫn giữ phần đang làm dở trên máy.
- Ảnh chỉ nhận webp (dưới 4 MB). Ảnh không đúng 4:3 thì studio cho chọn phần giữ lại. Video nén ngay trong trình duyệt (dùng Chrome bản mới).
- Mockup website và app bấm được là code: studio chỉ đổi chỗ hoặc gỡ, không tạo mới.

## Cho người viết code

- Mỗi lần đăng là một commit lên `main` qua GitHub API. **Luôn `git pull` trước khi sửa trên máy.**
- Chạy trên máy (`npm run dev`, `localhost:3000/studio`): không cần mật khẩu, "Lưu" ghi thẳng vào thư mục dự án. File bị thay được cất ở `.image-originals/studio-removed`.
- Ảnh đổi thì tên file đổi theo (mã ở cuối tên), vì trình duyệt giữ ảnh cũ một tháng.
- Code: `app/studio`, `components/studio`, `lib/studio`. Dữ liệu: `content/projects.json`, `content/gallery.json`, `content/about.json`.
