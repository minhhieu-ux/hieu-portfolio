# Site overview — hieu-portfolio

> Mở preview: `Cmd+Shift+V` (hoặc `Cmd+K V` để xem song song).
> Figma: **Web - VOL 2** → page **UI Design** → **Section 1** (`14:1279`)

## Sitemap

```
┌───────────── khung chung (app/(site)/layout.tsx) ─────────────┐
│  Sidebar (cố định)          │  Panel (đổi theo trang)          │
│  ├ logo + illustration/game │                                  │
│  ├ email                    │   /  → /work (không còn Home)    │
│  ├ menu Work·About·Play…    │   /work        Work   60:2637  ● │
│  └ đồng hồ chạy + sóng âm   │   /about       About  14:1163  ● │
│                             │   /playground  Play.  14:1193  ● │
└─────────────────────────────┴──────────────────────────────────┘
```

Ký hiệu: ○ chưa có design · ◐ đang làm · ● xong theo Figma (desktop)

## Trạng thái từng trang

| Trang | Route | File | Figma | Panel bên phải |
|---|---|---|---|---|
| Work | `/work` | [app/(site)/work/page.tsx](../app/(site)/work/page.tsx) | `36:1789` | Hai góc dưới (Figma 68:3906, 68:3933; cách mép 20, cách đáy 16, Instrument Sans Medium 14): "Scroll down" đen 40% bên trái; "→ All project" bên phải (gạch chân, mở trang All projects `/work/all`), mặc định không có mũi tên; hover thì gạch chân chạy lại từ trái và mũi tên vẽ ra (rời chuột thì mũi tên rút lại). Danh sách tên dự án nhoè dần (blur) về phía trên và dưới, chồng lên lớp mờ. Góc trên trái panel: giờ Hà Nội chạy từng giây "Hanoi, UTC+7 23:14:36" ([components/local-time.tsx](../components/local-time.tsx), Figma 67:3694, Instrument Sans Regular 13, trắng qua mix-blend-difference nên trên nền xám thành chữ tối), đối xứng với nhãn Available; cả hai ẩn khi mở chi tiết. **Dải ảnh dự án** ([components/work-reel.tsx](../components/work-reel.tsx)) giữa panel, tên dự án bên trái; cuộn vòng vô tận, snap từng dự án. Đứng yên: đúng Figma (ảnh giữa to nhất, trên dưới nhỏ dần; ảnh giữa **380×350**, kế bên rộng 279, ngoài cùng 153, mọi khung cùng tỉ lệ 380:350 và scale theo viewport; tên dự án Sixrow Bold 16, tracking 2%, cách nhau 10, cách mép trái 24). **Minimap** ở mép phải (Figma 62:3250, cách mép 21): cột ô vuông màu, mỗi dự án một màu, ô active 16, hai bên 12 rồi 8, cách nhau 16; click ô để chuyển tới dự án đó. Danh sách tên và cột ô vuông **nhảy từng dự án** như pagination của carousel (mỗi lần đổi dự án ở giữa thì trượt 0,55 s, chậm dần), không trôi theo từng pixel của dải ảnh; **Bộ đếm** (Figma 62:3302) nằm giữa danh sách tên và dải ảnh, ngay đường giữa, cách mép trái ảnh giữa 112: "02" rồi bên cạnh là "/05" (Sixrow Bold 16, đen 30%) với "‘năm" của dự án nằm ngay dưới "/05" (Instrument Sans 14, Figma 68:3922), giữ cố định mép trái; số đổi độ rộng thì chỉ "/05" dịch, năm đứng yên một chỗ. **Giới thiệu dự án** (Figma 62:3297) bên phải dải ảnh, cách mép phải ảnh giữa 112 (hai bên đều nhau), căn giữa theo chiều dọc, rộng 261, Instrument Sans Medium 16, đen 60%, tối đa 4 dòng (cắt bằng …), đổi theo dự án ở giữa, hoặc theo ảnh đang hover nếu có (bộ đếm, năm, giới thiệu đều theo ảnh hover; chữ giới thiệu đổi ngay, hiện ra từ trạng thái nhoè rồi nét lại trong 0,4 s, không mờ hay ẩn đi). Cả hai ẩn khi panel hẹp). Khi scroll: mọi ảnh cùng chiều rộng và dải ảnh **cong như mặt bánh xe** (3D, phối cảnh), cong và mờ hai đầu theo tốc độ; dừng là phẳng lại. **Tự chạy**: dải ảnh trượt liên tục, chậm (không nhảy từng ảnh); rê chuột lên ảnh thì dừng ngay tại chỗ (không trôi thêm tới dự án kế), rê ra là chạy lại liền, không chờ; dừng êm khi đang mở ảnh, chờ 3 s sau khi người xem scroll / click / bấm phím rồi chạy tiếp; khi dừng (mở ảnh) dải ảnh trôi chậm dần tới đúng dự án kế tiếp rồi mới bật snap lại, không giật. Mọi khung có cùng một kích thước thật (380×350) và chỉ scale bằng transform: không tính lại layout hay vẽ lại ảnh mỗi frame. **Hover ảnh**: nhãn "View project" (pill trắng, Instrument Sans Medium 14, Figma 61:3007) đi theo con trỏ, con trỏ hệ thống vẫn giữ; có tiếng tick hover, các ảnh khác mờ đi (6 px, bằng CSS transition, không tốn script mỗi frame), ảnh đang hover luôn nét; cả khung phóng 6% và nghiêng (tới 5°, trôi tới 9), trôi nhẹ theo con trỏ, luôn nằm **trên cùng**, không bị khung nào đè. **Click ảnh**: ảnh phóng ra **ngay từ chỗ nó đang đứng** (không kéo về giữa trước) cho tới đúng khung thẻ ảnh đầu của trang chi tiết (cách mép panel 8, góc bo dần lên cùng lúc), nên lúc chuyển sang trang chi tiết không có bước nhảy; dải ảnh âm thầm xoay tới dự án đó phía sau, (có âm thanh "whoosh" khi mở, ngược lại khi thu về, khi sang dự án kế; click tên hoặc ô vuông có tiếng tick; mọi âm thanh chỉ phát khi đĩa nhạc đang bật) rồi thành **trang chi tiết dự án** ([components/work-detail.tsx](../components/work-detail.tsx)): scroll xuống xem năm, khách hàng, vai trò, dịch vụ, đoạn giới thiệu, gallery ảnh, cuối là "Next project". Sidebar không đổi khi mở chi tiết (vẫn mặc định); theo Figma 60:2637: trên ảnh cover, cách mép trái và đáy 16, là "năm · dịch vụ" (Instrument Sans 20) và tên dự án (Sixrow Bold 64, letter spacing −2); ngay dưới là thẻ trắng thông tin (padding 16, cao tối thiểu 237, hai nửa cách 32): trái là nhãn "Project overview" + đoạn giới thiệu (Medium 20) ở đáy; phải là 2 cột nhãn (Medium 12, đen 40%) / giá trị (14): Client, Year, Studio, Services (vai trò · dịch vụ) và đội ngũ (trường `credits` trong lib/work.ts): chỉ hiện vai trò có điền, nhưng luôn có Art Direction và Designer (mặc định "Minh Hiếu" khi chưa điền); Developer, Others chỉ hiện khi có. Lần đầu thẻ thông tin vào khung nhìn, từng dòng chữ lật lên vào chỗ (lần lượt, 0,8 s). Mọi ảnh trong trang chi tiết (cả ảnh cover, khối thông tin trên màn hẹp và footer) là **thẻ bo góc nằm gọn trong khung panel**: tràn sát mép trái, phải, trên của panel (không còn viền nền; khi mở chi tiết, khung panel cũng bỏ bóng đổ, ảnh nằm thẳng trên nền trang — [components/panel-frame.tsx](../components/panel-frame.tsx)), cách nhau 4; góc bo 16 như mọi thẻ khác (squircle iOS). Nền xám quanh thẻ là nền đặc, nên footer bên dưới không lộ qua khe. Mỗi ảnh gallery chỉ fade lần đầu thấy (cuộn ngược hay mở lại không fade nữa): khi thẻ đã vào khung nhìn, nó fade và trượt lên ~80 vào chỗ (0,9 s), ảnh trong thẻ thu nhẹ từ zoom 108%. Chân trang (Figma 60:2725): chạm sát mép panel; khi footer lộ quá nửa thì khung panel (bóng đổ) hiện lại quanh nó, nên footer trông như một thẻ thẳng hàng với các thẻ sidebar (mép dưới trùng nhau); cuộn lên thì khung lại ẩn, cao 60% panel, cố định ở đáy và nằm dưới các ảnh (cuộn xuống thì ảnh cuối trượt lên, lộ dần footer); một hàng ngang cách nhau 32: "Next project" (Instrument Sans 14, đen 40%) · vòng tròn 120 (nền đen 10%, nét cam mảnh chạy từ 12 giờ theo chiều kim đồng hồ, % Sixrow 32 màu cam ở giữa) · tên dự án kế (Sixrow Bold 16). Không tự chuyển: đang ở chân trang mà cuộn tiếp thì vòng đầy theo lượng cuộn (cuộn nhanh đầy nhanh; ~2800 px cuộn chuột, ~1000 px vuốt: cần cuộn có chủ đích), đầy 100% thì nội dung footer mờ đi (0,35 s) rồi sang dự án kế (phần cuộn còn thừa bị chặn, dự án mới luôn mở ở đầu trang); cú cuộn vừa trôi tới chân trang chưa tính (0,3 s đầu); dừng giữa chừng thì vòng giữ nguyên % đang có (không tự rút), cuộn ngược lên thì vòng quay ngược theo đúng lượng cuộn (% đếm lùi, nét rút lại), trang chỉ bắt đầu cuộn lên khi vòng đã về 0 (bàn phím: ↑ / PageUp cũng vậy). Nội dung footer gần như ẩn khi ảnh cuối còn che (tới quá nửa footer), sáng dần khi cuộn xuống và sáng hẳn khi footer lộ hết; cuộn ngược thì mờ lại theo đúng lượng cuộn. Mỗi thẻ ảnh lần đầu vào khung nhìn thì fade và trượt lên vào chỗ. Khi đang mở một ảnh/dự án, dải ảnh phía sau bị khoá cuộn (không tự đóng, không trôi). Trang chi tiết không cuộn ngang được, không nảy (rubber-band) ở đầu trang hay chân trang: ở đầu không cuộn ngược được, ở chân trang cuộn tiếp chỉ làm vòng tròn đầy, dự án mới hiện ra bằng fade chứ không cắt cứng; click vòng để chuyển ngay. Nút back tròn góc trên trái panel (cách mép trên/trái 12; kính mờ: trắng 10%, blur 20, icon trắng nét 1,3; hover: trắng đặc, icon cam) hoặc Esc, hoặc bấm Work ở menu / logo để thu về: trang chi tiết ẩn ngay, nhưng sidebar chỉ đổi lại game sau khi ảnh đã thu xong (tránh giật giữa animation). Khi mở, bàn phím (mũi tên, PageDown, Space) cuộn trang chi tiết. Rời trang Work rồi quay lại luôn về trạng thái đóng. Nội dung: 5 dự án từ portorocha.com/all (Sundance Film Festival, Nike Run, Kunsthalle Basel, Tudum Global, Melissa), ảnh trong `public/images/work/<slug>`, dữ liệu trong [lib/work.ts](../lib/work.ts); dải ảnh lặp 5 dự án 2 vòng để bánh xe luôn kín. Năm là ước đoán, vai trò đang để "Designer": cần kiểm tra. Sidebar: mặc định |
| All projects | `/work/all` | [app/(site)/work/all/page.tsx](../app/(site)/work/all/page.tsx) | `69:3939` | Vào từ link "All project" ở góc dưới phải màn Work. **12 thẻ**, 3 cột × 4, khe 4, tràn sát mép panel; chiều cao từng thẻ theo Figma (cột 1: 350 · 509 · 350 · 350; cột 2: 509 · 509 · 350 · 389; cột 3: 389 · 509 · 389 · 509). Dữ liệu hiện mới có 5 dự án nên tạm lặp lại cho đủ 12 ô; thêm đủ dự án vào lib/work.ts thì mỗi ô là một dự án riêng. Thẻ (Figma 70:5957): mặc định chỉ có ảnh cover kín cả thẻ, bo góc 16 (squircle); hover thì ảnh co lại phía dưới và một dòng chú thích hiện ra cách 8 (Instrument Sans 14): tên (Medium) + loại dự án (40%) ở nửa trái, năm + vai trò ở nửa phải; màn cảm ứng luôn hiện dòng này. Hover thẻ còn có nhãn "View project" đi theo con trỏ, giống màn Work. Thẻ fade lên khi vào khung nhìn. Bấm thẻ → ảnh phóng ra ngay từ chỗ thẻ đang đứng cho tới kín panel và thành trang chi tiết dự án, ngay trên trang All (không quay về Work; như màn Work: âm thanh, khung panel hiện lại quanh footer, Next project). Back / Esc / bấm Work ở menu → ảnh thu về đúng thẻ đó (nếu đã sang dự án khác bằng Next project thì thu về thẻ của dự án đang xem). Ctrl/⌘-click vẫn mở `/work?p=<số thứ tự>` ở tab mới. Khung panel không có nền / bóng đổ (như Playground). Nút close (dấu ×, kính mờ, góc trên phải) về Work; giờ Hà Nội và badge Available ẩn ở trang này. Thanh tìm kiếm "I want to see" của Figma: tạm chưa làm, sẽ thêm sau. Menu Work vẫn sáng ở trang này. Sidebar: mặc định |
| About | `/about` | [app/(site)/about/page.tsx](../app/(site)/about/page.tsx) | `61:3010` | Ảnh chân dung 210×242 (bo góc 8, cố định suốt hiệu ứng; cứ 5 s có một vệt sáng quét qua như nút menu; nền #ccc) góc trên trái, cách mép 24, cách trên 72. Tiêu đề lớn "Hey, I'm Hiếu! I design fun apps, websites and brands, and I have loved doing it for 3+ years" (Instrument Sans Medium 72, leading 1, tracking 2%), dòng đầu thụt 260 nên nằm ngang chân ảnh, cách trên 264. Dưới đáy (cách mép và đáy 24): bên trái các hàng nhãn (rộng 260, đen 40%) / nội dung, cách nhau 32: Clients & collaborations ("and more" đen 40%), Experience (công ty · năm), Social media (Linkedin, Instagram, Dribbble — mở tab mới; link trong `socials` ở lib/site.ts), Contact (email → mailto, số điện thoại → tel); bên phải (rộng 500) câu "I start by listening, sketch fast, and keep things simple until they feel just right" (32, leading 1.1) ở trên và Capabilities ở dưới. Mọi chữ Instrument Sans Medium 14, tracking 2%; link hover thì gạch chân vẽ ra từ trái. Chỗ xuống dòng của tiêu đề, Clients và câu "I start by listening…" giữ đúng như Figma; màn hẹp thì chữ tự xuống dòng và mọi phần xếp dọc (cuộn được); màn rộng thì khóa, không cuộn lên xuống. Khi vào trang: ảnh hiện ra kiểu mask reveal của GSAP (khung bo góc đứng yên, nền và ảnh trượt từ dưới lên trong khung, 1,3 s; ảnh thu từ zoom 130%), rồi toàn bộ chữ lật lên từng dòng một từ trên xuống ([components/reveal.tsx](../components/reveal.tsx)). Hover ảnh: phóng 6%, nghiêng (tới 5°) và trôi (tới 9) theo con trỏ như card ở Work, rời chuột thì về chỗ. Sidebar: mặc định |
| Playground | `/playground` | [app/(site)/playground/page.tsx](../app/(site)/playground/page.tsx) | `14:1193` | **Tường shot 3 cột** (components/showreel.tsx): góc bo, khe (4) và padding (tràn sát mép panel) giống hệt thẻ ở All projects. Sidebar: mặc định |

## Cấu trúc code

```
app/layout.tsx              font Instrument Sans + Sixrow, script đánh dấu .js
└── app/template.tsx        <PageTransition/> fade khi vào site
    ├── app/(site)/layout.tsx   khung chung: <BentoIntro> = <Sidebar/> + khung panel (cố định)
    │   └── template.tsx        remount mỗi trang → nội dung panel hiện dần lại
    │       └── */page.tsx      <Panel> + nội dung riêng
    └── app/(site)/page.tsx     "/" chuyển thẳng sang /work
```

## File quan trọng

| File | Vai trò |
|---|---|
| [lib/site.ts](../lib/site.ts) | **Danh sách trang, menu, email** — đổi ở đây |
| [components/sidebar.tsx](../components/sidebar.tsx) | Cột trái dùng chung; tự đổi trạng thái theo URL (chấm cam, nhân vật, kiểu email) |
| [lib/sound.ts](../lib/sound.ts) | Âm thanh tổng hợp bằng Web Audio (không cần file): tiếng tách khi bấm (không có tiếng khi hover), tiếng 8-bit trong game. **Đĩa nhạc là công tắc âm thanh chung của cả site**: tắt đĩa → cả site im lặng; bật → nhạc nền + tiếng bấm + tiếng game |
| [lib/music.ts](../lib/music.ts) | Nhạc nền lo-fi tạo bằng code, chỉ phát khi đang ở trong site, bật thì to dần (1,6 s), tắt thì nhỏ dần (1,4 s) (76 BPM, vòng 4 hợp âm Fmaj7–Em7–Dm7–Cmaj7, keys, bass, chuông có tiếng vọng, trống nhẹ, tiếng rè đĩa than). Mặc định tắt. Khi đang chơi game, nhạc nền im (đĩa vẫn bật, tiếng game vẫn kêu) và trở lại 1,5 s sau game over |
| [components/ui-sounds.tsx](../components/ui-sounds.tsx) | Tiếng bấm cho mọi link và nút, phát khi click thật (không phát khi vuốt, chuột phải, hay hover), đặt ở `app/layout.tsx` |
| [components/pixel-trail.tsx](../components/pixel-trail.tsx) | Vệt pixel theo chuột (concept lưới ô sáng quanh con trỏ): ô ngay sau con trỏ sáng lên kiểu ô brick game (cam, cam nhạt, thỉnh thoảng đen), giữ 0,22 s rồi co lại biến mất trong 0,75 s. Con trỏ mặc định giữ nguyên. Chỉ chuột/bút, tắt khi giảm chuyển động và khi đang chơi game |
| [components/flip-text.tsx](../components/flip-text.tsx) | Chữ cuộn lên khi hover (email, menu); CSS `flip-text` trong globals |
| Hiệu ứng `sheen` (globals.css) | Hover nút nổi: một tia nắng ấm trượt chậm qua (1,8 s) |
| [components/illustrations/home-buddy.tsx](../components/illustrations/home-buddy.tsx) | Mascot Home vẽ lại bằng lưới pixel 46×46 (SVG). Mắt nháy 3 s/lần, 3 chấm hơi cafe bay lên từng ô rồi mờ dần. Tắt motion khi người dùng bật giảm chuyển động. Cũng xuất bitmap 34×20 để làm nhân vật trong game Home |
| [components/games/game-shell.tsx](../components/games/game-shell.tsx) | Khung chung cho các game: canvas, phím/chạm, chuột/kéo và ← → (tuỳ game), vòng lặp GSAP, điểm + điểm cao (localStorage), hình tĩnh lúc chờ, dòng hướng dẫn ("Press space…", "Game over…") đi theo con trỏ chuột và về giữa đáy thẻ khi chuột rời đi. Mỗi game chỉ viết luật chơi và phần vẽ. Nhân vật (`Hero`) thay được, nên cùng một luật chơi chạy với nhân vật khác Đang chơi mà cuộn chỗ khác trên trang (vd. trang chi tiết Work) thì game **tạm dừng**, hiện "Paused · space to resume" (màn cảm ứng: "tap"); Space / ↑ / chạm vào thẻ game để chơi tiếp, các phím khác lúc đó là của trang. |
| [components/games/home-game.tsx](../components/games/home-game.tsx) | Figma 60:2735: mascot ở giữa + nút "▶ Start game" (không nền) cách đáy 32. Bấm Start (hoặc Space / chạm) → chơi ngẫu nhiên 1 trong 3 game (xếp gạch, rắn, phá gạch); mascot là nhân vật trong game phá gạch, lần sau không lặp lại game vừa chơi. Điểm cao lưu riêng từng game. Đang chơi (hoặc vừa thua) có nút reset (mũi tên tròn) ở góc trên phải card, đối xứng với ô khối kế tiếp: bấm là chơi lại đúng game đó từ đầu, hover thì icon chuyển cam và xoay |
| [components/games/blocks.tsx](../components/games/blocks.tsx) | Game 1, và là game duy nhất trên điện thoại/tablet (lưới 11/12 cột; kéo ngang để dời, chạm để xoay, giữ kéo xuống để rơi nhanh, vuốt xuống để thả): xếp gạch rơi kiểu brick game, lưới 15 cột phủ kín thẻ, không viền. ← → hoặc chuột/kéo để dời, Space / ↑ / chạm để xoay, ↓ rơi nhanh. Đủ hàng thì hàng nháy cam rồi biến mất; mỗi 10 hàng lên level, rơi nhanh hơn. Khối kế tiếp hiện nhỏ ở góc trên trái |
| [components/games/snake.tsx](../components/games/snake.tsx) | Game 2 (About): rắn săn mồi kiểu brick game, lưới 15 cột phủ kín thẻ, không viền. Mũi tên / WASD, hoặc chạm về phía muốn rẽ. Ăn ô cam để dài ra và nhanh dần; đâm tường/thân là thua |
| [components/games/brick-cells.ts](../components/games/brick-cells.ts) | Kiểu ô chung của 2 game lưới: khung vuông + lõi đặc như màn hình brick game, ô trống in mờ, màu mực/cam của site |
| [components/games/breakout.tsx](../components/games/breakout.tsx) | Game 3 (Playground): phá gạch. Nhân vật đội thanh đỡ; điều khiển bằng chuột, kéo tay hoặc ← → / A D; Space / chạm để phóng bóng. Gạch hàng trên nhiều điểm hơn, phá hết thì xây tường mới |
| [components/widgets/clock.tsx](../components/widgets/clock.tsx) | Đồng hồ theo Home 24:1602: mặt đĩa là asset Figma (`public/images/home/dial.svg`); 12 vạch giờ (12/3/6/9 đen, còn lại xám), núm cam ở vị trí 9 giờ, kim (giờ 44, phút 65.5, giây 65 trên 200) và ngày/thứ màu đen vẽ bằng code, chạy thật theo giờ Việt Nam (UTC+7). Ngày và thứ cách vạch 9 giờ / 3 giờ cùng một khoảng (12/200). **Hover**: các kim quay nhanh một vòng rồi về đúng giờ (tắt khi giảm chuyển động) |
| [components/widgets/music-disc.tsx](../components/widgets/music-disc.tsx) | Máy hát (Home 24:1602): đĩa kim loại + nút play cam. Là công tắc âm thanh của cả site (nhạc + tiếng bấm + tiếng game); khi bật, đĩa quay, vòng vạch hiện ra và quay ngược chậm, nút đổi sang pause |
| [components/panel.tsx](../components/panel.tsx) | Nội dung panel bên phải của từng trang. Khung panel nằm ở layout nên không bao giờ nhảy/scale khi chuyển trang; chỉ nội dung hiện dần. Desktop: trang không cuộn, chỉ nội dung trong panel cuộn |
| [components/showreel.tsx](../components/showreel.tsx) | Tường shot ở **Playground**: 20 shot Dribbble (ảnh trong `public/images/shots`, danh sách trong [lib/shots.ts](../lib/shots.ts)) xếp **3 cột** tràn sát hai mép panel (không viền nền; khung panel ở Playground không có bóng đổ, ảnh nằm thẳng trên nền trang), khe giữa các card 4, bo góc 16, trôi chậm, cột xen kẽ lên/xuống. Lăn chuột trên showreel chỉ cuộn showreel, trang và nhãn đứng yên ở mọi bề rộng (hoặc vuốt trên màn cảm ứng ở bề rộng desktop) → 3 cột chạy **parallax** (mỗi cột một tốc độ; tắt khi bật giảm chuyển động). Tab bằng bàn phím: cột của card đang focus dừng lại và card được kéo vào khung nhìn. Hover cột → cột dừng dần, card zoom nhẹ (không có tiếng hover ở đây, tránh nhiễu). Mỗi card luôn hiện tag **năm** (năm hiện là ước tính theo mã shot Dribbble, sửa trường `year` trong lib/shots.ts) (không có tiếng). **Click card → mở rộng 2 cột × 2 hàng** (giữ tỉ lệ 4:3); cột của nó dồn xuống, cột bên cạnh tách ra và ẩn 1–2 card bị che. Khi đang mở vẫn scroll được; chỉ đóng khi bấm lại card đó (hoặc Esc), bấm card khác thì chuyển sang card đó. Card không có link. Con trỏ dạng bàn tay. 2 dashboard có bản Light/Dark **trượt** sang theme kia: vòng tròn lan từ con trỏ khi hover, tự chạy mỗi 5,5 s (lan từ góc nút dark mode; chỉ với card đang trong khung nhìn). Tag năm nền trắng 80%, không blur nền (blur trên mọi card đang trôi rất nặng). **4 màn động** (2 dashboard Light/Dark, Vento admin, ví crypto): số liệu đếm tăng dần + biểu đồ vẽ dần từ trái sang, rồi trả về đúng ảnh gốc; chạy mỗi ~7 s khi đang hiển thị, khi đổi theme và khi mở card; các shot khác là ảnh tĩnh. Nhãn "Available for freelance" (chấm cam nhấp nháy) ở góc trên phải |
| [components/bento-intro.tsx](../components/bento-intro.tsx) | Animation lần đầu mở site: các card trồi lên lần lượt |
| [lib/gsap.ts](../lib/gsap.ts) | Đăng ký plugin GSAP, easing mặc định |
| [app/globals.css](../app/globals.css) | Token màu/font, đơn vị scale `--u`, squircle, class `neu` |

## Design tokens (lấy từ Figma)

| Token | Giá trị |
|---|---|
| Nền + card | `#F0F0F0` — card nổi bằng bóng (class `neu`) |
| Bóng card | `-2 -4 4 #FFFFFFCC` + `2 4 4 #0000001F` |
| Chữ đậm | `#313131` (`text-ink`) |
| Chữ mờ | `#868686` (`text-ink-muted`) — mục menu chưa chọn, email (mọi trang) |
| Màu nhấn | `#FA5620` (`accent`) — chấm active, vòng Next project |
| Font | Sidebar (theo Home 19:1332): Instrument Sans — email Medium 14 (`font-ui text-email`), menu Medium 12 in hoa (`font-ui text-nav`). Còn lại: Instrument Sans 13px in hoa (`text-mono`), Instrument Sans 14/20 (`text-ui`) |
| Lưới | padding 8 · cột trái 467 · khe 12 · panel 1425 (Figma 62:3194) |
| Cột trái | ô lớn 630 · email 71 · menu 71 · đồng hồ 256 (khe 12) |
| Frame | 1920 × 1080 (chỉ có desktop) |

## Scale & bo góc

- **`--u` = 1px Figma.** Desktop (từ 1024px khi màn ngang, từ 1280px với mọi hướng; điều kiện ở [lib/screen.ts](../lib/screen.ts)): `min(100vw/1920, 100dvh/1080)` → cả khung co giãn đồng đều. Mobile/tablet: `1px`, các ô xếp dọc.
- Class spacing Tailwind đã quy về `--u`: `p-2` = 8, `h-17.75` = 71, `w-15.25` = 61 (Figma px ÷ 4). Kích thước khác: `h-[calc(289*var(--u))]`. **Không dùng `[..px]` cố định.**
- Chữ có sàn tối thiểu (11px / 10px) để vẫn đọc được trên laptop nhỏ.
- Bo góc **squircle kiểu iOS** (corner smoothing 60%): `corner-shape: squircle` + bán kính 16 × 1.6. Safari/Firefox chưa hỗ trợ → bo tròn 16 thường. Điện thoại và tablet dọc: 8 thay cho 16.

## Điện thoại và tablet (dưới 1024px, và tablet dọc dưới 1280px)

Làm theo đánh giá của hội đồng (art direction, mobile app design, UX): thông tin quan trọng thấy trước, vùng cần tương tác chiếm nhiều chỗ. Desktop (từ 1024px, gồm tablet ngang 1180×820) giữ nguyên.

- **Khung kiểu app** ([components/mobile-chrome.tsx](../components/mobile-chrome.tsx)): cả màn hình là một khung cố định, trang không cuộn; chỉ nội dung trong panel cuộn (một vùng cuộn duy nhất).
  - Thanh trên 56px (thẻ nổi như sidebar): logo (về Work), "● Available for freelance", nút email và ngoài cùng bên phải là nút âm thanh (bật/tắt nhạc, chung công tắc với đĩa nhạc; tắt là đường thẳng, bật thì uốn thành sóng chạy), mỗi nút 44px. Màn nhỏ cầm ngang (từ 640px): 3 tab WORK / ABOUT / PLAYGROUND nằm luôn trong thanh, cao 44px.
  - Điện thoại và tablet dọc: thanh tab dưới cùng, 3 nút 56px, chừa vùng home indicator. Trang đang xem chỉ thêm chấm cam; in chìm là lúc ngón tay đang nhấn. Mọi link và nút đều lún nhẹ khi nhấn (trừ đĩa nhạc) ([components/mobile-press.tsx](../components/mobile-press.tsx)). Mở chi tiết dự án thì thanh tab trượt xuống dưới, chi tiết chiếm luôn chỗ đó.
  - **Chuyển trang**: trang cũ trượt ra một bên, trang mới trượt vào từ bên kia, theo thứ tự menu ([lib/leave.ts](../lib/leave.ts), [components/panel.tsx](../components/panel.tsx)). Màn preload chỉ hiện ở lần tải đầu của mỗi lượt xem hoặc khi tải lại trang.
  - Sidebar desktop không hiển thị; nhãn Available trong panel chuyển lên thanh trên (không có giờ). Ở cuối trang About có 2 thẻ riêng: game, và đồng hồ + đĩa nhạc; cả hai cộng lại cao đúng một màn hình. Dưới 1024px chỉ có trò phá gạch. Chúng chỉ được dựng một lần, đúng chỗ theo bề rộng ([lib/use-desktop.ts](../lib/use-desktop.ts)).
- **Work**: dải ảnh chiếm cả panel, mỗi màn 5 ảnh: 3 ảnh đầy đủ, ảnh trên cùng và dưới cùng chỉ ló khoảng 36px; tự chạy chậm hơn desktop (0,2 dự án/giây). Pill ở chính giữa, trên ảnh đang xem: tên dự án (Sixrow). Dải ô màu của từng dự án nằm ngang, căn giữa ở trên cùng (cách 8px), thu nhỏ 75%, trên nền kính mờ (trắng 10% + blur); chạm một ô để tới dự án đó. Góc dưới trái là bộ đếm "02/05" + năm, góc dưới phải là link "All project" có gạch chân; cả hai cách mép và đáy 16px. Cuộn dải ảnh (mọi cỡ màn, cả desktop): mỗi dự án đi qua giữa có một tiếng "tách" nhẹ (khi đã bật âm thanh; lúc dải tự chạy thì im).
- **All projects**: điện thoại 1 cột, tablet 2 cột, ảnh tỉ lệ 4:3, chú thích 2 dòng luôn hiện (tên + loại; năm + vai trò). Thẻ rộng bằng thanh trên và thanh tab, sát mép trên. Nút close 48px nằm đè lên thẻ, góc trên phải, cách mép 16px.
- **About**: khung đứng yên, cao vừa màn hình giữa hai thanh, chỉ nội dung bên trong cuộn; vuốt tiếp ở cuối thì sang thẻ game. Ảnh rộng 35% trên điện thoại và tablet; dòng đầu của tiêu đề nằm cạnh chân ảnh như desktop; tiêu đề co giãn 32–68px; trên tablet chữ thông tin to dần theo bề rộng (15–20px), chữ chạy liền; thứ tự: câu giới thiệu, Contact, Social media, Experience, Clients, Capabilities; dòng đầu của mỗi mục thẳng hàng với nhãn.
- **Playground**: điện thoại 2 cột, tablet 3 cột; kéo để cuộn ở mọi bề rộng; tường dừng trôi khi ngón tay chạm và 2 s sau khi nhả.
- **Game**: thua xong hiện "Game over" 1,8 giây rồi tự về màn mặc định (nhân vật + Start game); chạm trước đó thì chơi lại ngay.
- **Case study**: chỉ ảnh cover cao hết panel, các ảnh còn lại giữ đúng tỉ lệ gốc (áp dụng mọi cỡ màn hình); nút back 48px; chân trang "Next project" cao 70% panel (desktop 60%), xếp dọc: "Next project" ở trên, vòng tròn ở giữa, tên dự án ở dưới.

## Animation (GSAP)

Theo [gsap-skills](https://github.com/greensock/gsap-skills), cài tại [.claude/skills/](../.claude/skills/).

- **Màn preload** ([components/preloader.tsx](../components/preloader.tsx)): mỗi lần tải trang mới, nền phủ kín với số "00%" → "100%" ở giữa (Instrument Sans Regular 13, cùng cỡ chữ giờ Hà Nội). Số đếm theo tiến độ tải thật (trang, font, ảnh) nhưng không nhanh hơn 1,4 s; quá 8 s thì tự đếm tới 100. Đủ 100% thì số trượt lên khỏi khung, tấm phủ kéo lên như rèm (1 s), và các hiệu ứng vào trang bắt đầu chạy khi rèm đang mở ([lib/preload.ts](../lib/preload.ts): `whenLoaded`). Chỉ có khi bật JS.
- Lần đầu mở: các card sidebar trồi lên lần lượt (`BentoIntro`), sau màn preload.
- **Rời trang** ([lib/leave.ts](../lib/leave.ts), `useLeave`): bấm sang trang khác (menu, logo, "All project", nút close của All projects) thì nội dung panel đi ra trước (0,45 s), mỗi trang một kiểu: Work lùi xa và nhoè; About chữ bay lên và nhoè; Playground / All projects thẻ rơi xuống. Giờ Hà Nội và nhãn Available đứng yên. Ctrl/⌘-click vẫn mở tab mới bình thường.
- **Vào trang**, mỗi trang một kiểu:
  - Work: dải ảnh nhô lên từ trạng thái nhoè và nhỏ hơn (1,4 s), danh sách tên trượt vào từ trái, rồi bộ đếm, giới thiệu, minimap, "Scroll down", "All project" hiện lần lượt.
  - About: ảnh hiện kiểu mask reveal, chữ lật lên từng dòng ([components/reveal.tsx](../components/reveal.tsx)).
  - Playground: thẻ vào như một con sóng, từng cột từ trái sang phải trồi lên từ dưới, thu nhẹ từ 92%.
  - All projects: thẻ fade lên khi vào khung nhìn.
- Chuyển trang: sidebar và khung panel đứng yên, chấm cam bật ra ở mục mới. Desktop: cả site cố định một màn hình, chỉ cuộn trong panel.
- Luôn import từ `@/lib/gsap`; dùng `useGSAP` + `scope`; chỉ animate `x / y / scale / autoAlpha`.
- Mọi hiệu ứng nằm trong `gsap.matchMedia()` và tôn trọng *prefers-reduced-motion*.

## Việc tiếp theo

- [x] Work · About · Playground (Figma section 14:1279); Home đã bỏ, "/" mở Work
- [ ] Nội dung panel Work (danh sách dự án) và Playground
- [ ] Frame mobile


### Màn chờ game (sidebar)

[components/games/start-idle.tsx](../components/games/start-idle.tsx): mascot rộng 220 ở giữa card (thấp hơn tâm 25,5) + nút "▶ Start game" không nền (Sixrow Bold 16, padding 16 · 24 / 28, cách đáy 32; hover chữ và tam giác chuyển cam, tam giác nhích sang phải) theo Figma 60:2735, dùng chung cho Work, About, Playground. Phím chỉ bắt đầu game khi chuột đang trỏ vào card hoặc card đang được focus (để ↑/Space vẫn cuộn trang Work).

**Nhãn "Available for freelance"** ([components/available.tsx](../components/available.tsx), chữ Regular): gắn ở góc trên phải của panel phải trong layout, nên có mặt trên mọi trang và không bao giờ di chuyển. Theo Figma 49:2062: nền trắng, không bóng, cao 32, dạng pill (bo tròn hai đầu), cách mép 8, padding 14/16, chấm cam 6 cách chữ 12, Instrument Sans Medium 14.

## Hiệu năng (đã đo, bản production)

- Đồng hồ: mỗi kim là một lớp riêng xoay bằng CSS transform (chỉ compositor), không vẽ lại trang mỗi frame.
- Work: khung ảnh và ô vuông minimap chỉ đổi transform (`will-change: transform`), không đổi width/height mỗi frame; blur hover bằng CSS.
- Playground: card có `will-change: transform`.
- Không có lớp blur phủ ở mép trên/dưới (đã bỏ: đo trên GPU thật ở Retina, riêng nó chiếm hơn nửa việc của GPU — Work 155 → 68, chi tiết 94 → 27 ms/giây).
- `html, body` khóa scroll ở mọi cỡ màn hình (globals.css); chỉ nội dung trong panel cuộn.
- Ảnh trong `public/images` đều là webp; bản gốc nằm ở `.image-originals/` (không commit).
- Kết quả đo (GPU ms/giây, trước → sau): Home 53 → 7, Work 83 → 27, hover 67 → 23, chi tiết 66 → 5, Playground 116 → 34; số layout/giây giảm khoảng 10 lần.
