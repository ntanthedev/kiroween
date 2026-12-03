# GAME DESIGN SPECIFICATION — CASE #01: ĐÊM XÉ SỔ (THE DOUBLE TRAP)

> Bản tiếng Việt, nguồn chữ tiếng Việt trong game. Bản tiếng Anh tương ứng: [`case-01-dem-xe-so.md`](case-01-dem-xe-so.md). Hai bản phải giữ cùng luật.

## 1. TỔNG QUAN DỰ ÁN (PROJECT OVERVIEW)
- **Thể loại:** 3D First-Person Psychological Detective Game chạy trên Web (đồ họa low-poly / kinh phí thấp, không khí tối, rợn nhẹ, kết hợp các màn hình tương tác 2D giả lập).
- **Thời lượng chơi mục tiêu (MVP Demo):** 6 – 10 phút.
- **Cốt lõi giáo dục:** Rèn luyện tư duy phản biện (Critical Thinking) và 5 kỹ năng Media Literacy: (1) Tìm nguồn, (2) Phân tích, (3) Đánh giá, (4) Tạo/chia sẻ nội dung có trách nhiệm, (5) Hành động đúng.
- **Phong cách UI/UX:** Giao diện tối, mang hơi hướng kinh dị tâm lý (nhiễu hạt, glitch nhẹ, viền đỏ theo nhịp tim khi căng thẳng) nhưng chữ luôn rõ nét, dễ đọc.
- **Mức độ kinh dị:** Hù nhẹ (light psychological scares — chớp đèn, tiếng gõ cửa, bóng lướt qua cửa sổ, glitch mặt ảnh AI), KHÔNG dùng jumpscare quá nặng gây phản cảm hoặc che mất thông tin điều tra.

---

## 2. KIẾN TRÚC LUỒNG GAME (GAME STATE MACHINE)

Trong mỗi vụ, người chơi điều tra hậu quả trước, rồi mới nhập vai người trong cuộc. Game vận hành lần lượt qua 7 trạng thái dưới đây, với một ngoại lệ: trong lúc điều tra, người chơi được qua lại giữa `ACT1_INVESTIGATION_3D` và `ACT2_DEDUCTION_BOARD` cho tới khi bấm **Tái dựng vụ án**.

1. `START_MENU`: Chọn ngôn ngữ (`VI` / `EN`), tùy chọn **Giảm hiệu ứng**, nút **Bắt đầu**. Ngôn ngữ và Giảm hiệu ứng là tùy chọn của người chơi: đổi được cả trong menu tạm dừng mà không mất tiến độ, và được giữ khi chơi lại.
2. `CASE_SELECT`: Bảng hồ sơ vụ án.
   - **Hồ sơ #01 — Đêm Xé Sổ** (`UNLOCKED` — vào thẳng vụ này).
   - **Hồ sơ #02 — Đầu dây bên kia** (`LOCKED`; sau khi hoàn thành vụ 1 thì hiện `SẮP RA MẮT`, bấm vào chỉ hiện thông báo. Bản demo không có Hồ sơ #02 chơi được. Trạng thái "đã xong Hồ sơ #01" được giữ qua các lần chơi lại trong phiên, không lưu khi tải lại trang).
   - **Hồ sơ #03 — Chuyến Xuồng Lúc 2 Giờ Sáng** (`LOCKED`).
3. `CASE_BRIEFING`: Màn hình tiếp nhận vụ án (2D Overlay + âm thanh cuộc gọi cầu cứu). Người chơi bấm **Tiếp nhận hồ sơ & Đến hiện trường**.
4. `ACT1_INVESTIGATION_3D`: Góc nhìn thứ nhất trong căn phòng 3D ở trạng thái **Hiện tại (23:40)**. Người chơi đi lại (WASD + chuột), tương tác (`E`) với vật thể để thấy hậu quả và thu thập 7 Thẻ Manh Mối (`CLUE_01` -> `CLUE_07`), đồng thời đối mặt với bẫy tâm lý & hù nhẹ.
5. `ACT2_DEDUCTION_BOARD`: Mở Bảng Suy Luận (`Q` hoặc tương tác bảng trên tường) bất cứ lúc nào trong lúc điều tra để ghép các Thẻ Manh Mối thành **3 Kết Luận Cốt Lõi** theo thứ tự bất kỳ. Một kết luận hình thành ngay khi người chơi có đủ thẻ của nó và ghép đúng; không cần đủ 7 thẻ trước. Đóng bảng thì quay về phòng. Nếu bí có thể nhấn `H` để Trợ lý gợi ý theo từng cấp độ. Khi kết luận cuối cùng hiện ra, bảng xếp cả ba kết luận thành một chuỗi; người chơi đọc xong rồi bấm **Tái dựng vụ án**.
6. `ACT3_FLASHBACK_POV`: Khi người chơi bấm **Tái dựng vụ án** -> hiệu ứng tua ngược thời gian, đúng một lần trong lượt. Tái sử dụng cùng căn phòng 3D nhưng đổi ánh sáng và một vài đạo cụ sang trạng thái **Hồi ức**. Người chơi nhập vai **Cô Lan (nạn nhân)**: vài nhịp ngắn có gắn mốc ngày cho thấy sự thao túng tích tụ qua những ngày trước, rồi hồi ức trở về thời gian thực lúc **23:15**, nơi người chơi đưa ra **Quyết định cuối cùng**.
7. `ACT4_DEBRIEF`: Tổng kết diễn biến qua 4 bước, mỗi bước gọi tên một chiêu tâm lý, mức đạt của 5 kỹ năng Media Literacy, hệ quả của hai lựa chọn không chọn, đọc link báo vụ thật, và tải **Thẻ Quy Tắc 3 Bước** gửi cho người thân. Từ đây người chơi có thể **Chơi lại Hồ sơ #01** (lượt mới từ `CASE_BRIEFING`) hoặc **Về bảng hồ sơ** (`CASE_SELECT`).

---

## 3. HỆ THỐNG HUD & ĐIỀU KHIỂN TRONG 3D

- **Di chuyển:** `W A S D` đi lại, di chuột xoay camera (Pointer Lock).
- **Tương tác:** Tâm màn hình chiếu vào vật thể khả dụng sẽ hiện thanh nhãn ở giữa: `[Tên vật thể • E: thao tác]`. Khi nhấn `E` mở giao diện 2D, game nhả Pointer Lock và dừng di chuyển để người chơi đọc và dùng chuột. Khi đóng (`ESC` hoặc nút `X`), di chuyển và điều khiển camera chỉ chạy lại khi đã lấy lại Pointer Lock. Nếu trình duyệt chưa trả quyền điều khiển, hiện nút **Bấm để tiếp tục**.
- **HUD Góc trên bên trái:**
  - Tên vụ án: `HỒ SƠ #01: ĐÊM XÉ SỔ`
  - Địa điểm: `Phòng khách nhà cô Lan`
  - Tiến độ lục soát: `Đã tìm thấy manh mối: X/7`
  - Nhiệm vụ hiện tại & Câu hỏi mở (cập nhật động theo tiến độ). Các chặng: vào phòng (*"Điều gì khiến cô Lan xé sổ?"*), điện thoại còn khóa, sau `CLUE_02` (câu hỏi mở ở mục 6), khi đã có cả `CLUE_02` và `CLUE_07` (*"Giấy vay và tin nhắn 'cán bộ' có liên quan không?"*), đủ 7 manh mối, đủ ba kết luận (*"Mở bảng suy luận để tái dựng vụ án"*), hồi ức (*"Bạn là cô Lan"*), và 23:15 (*"Bạn sẽ làm gì?"*). Câu chữ cuối cùng do tác giả chốt.
- **HUD Góc trên bên phải:** Nút tạm dừng (`II`; menu tạm dừng có Ngôn ngữ, Giảm hiệu ứng và **Chơi lại vụ này**, có hỏi xác nhận vì sẽ xóa tiến độ của lượt) và Đồng hồ hiển thị giờ (`23:40` ở Giai đoạn điều tra -> tua ngược về `23:15` khi hồi ức trở về thời gian thực; các nhịp hồi ức trước đó hiện mốc ngày).
- **HUD Thanh dưới cùng:** Phím tắt `Tab: Sổ tay (xem thẻ đã nhặt)` | `Q: Bảng suy luận` | `H: Trợ lý (Gợi ý)`.

---

## 4. KỊCH BẢN MỞ ĐẦU (CASE BRIEFING)

- **Bối cảnh:** Người chơi vào vai một điều tra viên tự do chuyên xử lý các vụ lừa đảo không gian mạng.
- **Cảnh nhận vụ (2D Overlay tối, sóng âm cuộc gọi nhấp nháy):**
  - **Người gọi:** Minh (22 tuổi, con trai cô Lan — giọng gấp gáp, tiếng mưa nền).
  - **Lời thoại:**
    > *"Anh ơi, anh làm ơn giúp mẹ em với! Khoảng hai mươi phút trước em gọi video về thì thấy mẹ hoảng loạn, vừa khóc vừa xé cuốn sổ tiết kiệm 300 triệu rồi lao ra khỏi nhà giữa trời mưa. Em gọi lại không được nữa. Máy tính với điện thoại mẹ vẫn vứt ở phòng khách, màn hình cứ nhấp nháy bảng đầu tư gì đỏ lòm. Em đang chạy từ công ty về nhưng tắc đường quá, em gửi mã cửa rồi, anh ghé vào xem chuyện gì đã đẩy mẹ em đến bước đó với!"*
- **Chuyển cảnh:** Màn hình tối dần -> âm thanh mở khóa cửa cạch một tiếng -> tiếng mưa rơi ngoài cửa sổ -> Camera mở ra bên trong căn phòng 3D.
- **Số tiền ở bản EN:** bản EN ghi thêm số tiền quy ra USD gần đúng cạnh VND ở màn nhận vụ và debrief (ví dụ cạnh 300 triệu và 20 triệu). Tỷ giá dùng và ngày lấy tỷ giá được ghi kèm văn bản EN.

---

## 5. THIẾT KẾ CĂN PHÒNG 3D (1 MAP — 2 TRẠNG THÁI)

Chỉ cần xây dựng **1 căn phòng duy nhất** (diện tích gọn, khoảng 5m x 6m, phong cách phòng khách kiêm góc làm việc gia đình Việt Nam) để tối ưu thời gian phát triển.

### So sánh 2 trạng thái của cùng 1 căn phòng:

| Yếu tố | Trạng thái 1: Hiện tại (`23:40` - Vai Thám tử) | Trạng thái 2: Hồi ức (`23:15` - Vai Cô Lan) |
| :--- | :--- | :--- |
| **Ánh sáng** | Xanh xám lạnh, đèn tuýp trần chớp tắt nhẹ, góc phòng tối sâu | Vàng tối ấm lúc đầu, chuyển dần sang đỏ lạnh khi áp lực tăng cao |
| **Ghế ngồi bàn PC** | Bị đẩy ngả lộn xộn sang một bên (dấu hiệu bỏ chạy gấp) | Đặt ngay ngắn trước bàn (người chơi ngồi cố định hoặc đứng sát bàn) |
| **Sổ tiết kiệm** | Bị xé làm đôi nằm vương vãi trên mặt bàn | Còn nguyên vẹn đặt cạnh bàn phím |
| **Màn hình Laptop** | Đỏ rực dòng chữ `"TÀI KHOẢN BỊ ĐÓNG BĂNG - SAI CÚ PHÁP"` | Bắt đầu bằng giao diện xanh mượt báo lãi -> chuyển dần sang đỏ báo lỗi |
| **Điện thoại** | Nằm úp trên kệ, màn hình sáng hiện `12 cuộc gọi nhỡ từ Con trai` | Nằm ngay cạnh tay, rung bần bật liên tục mỗi khi "Cán bộ" nhắn tin tới, rồi đổ chuông khi Minh gọi |
| **Cửa sổ** | Mưa rơi, sấm chớp nhẹ ngoài kính | Mưa nặng hạt hơn, rèm khẽ lay động |

---

## 6. CHI TIẾT 6 ĐIỂM TƯƠNG TÁC & 7 MANH MỐI (ACT 1)

Khi bước vào phòng, người chơi thấy ngay hậu quả (sổ tiết kiệm bị xé, màn hình đỏ, điện thoại rung) và đi quanh phòng tương tác với 6 vật thể sau:

### 1. `OBJ_01` — Mặt bàn chính: Cuốn sổ tiết kiệm bị xé & Sổ ghi chép tay
- **Hành động:** Bấm `E` để xem cận cảnh 2D.
- **Nội dung:**
  - Sổ tiết kiệm ngân hàng bị xé đôi, ghi số tiền tất toán trước hạn: `300.000.000 VNĐ`.
  - Sổ ghi chép tay của cô Lan:
    - *Ngày 10/10:* "Thử nạp 2 triệu theo thầy Quang. 20 phút sau rút về 2,4 triệu ngon ơ."
    - *Ngày 12/10:* "Nạp thêm 10 triệu, rút được 12,5 triệu. Nhóm mọi người ai cũng khoe lãi."
    - *Ngày 15/10:* "Thầy bảo tối nay mở suất VIP cuối cùng, cần đủ 300 triệu mới giữ được hạng. Không được kể cho thằng Minh biết kẻo lộ suất nội bộ."
  - Góc dưới trang sổ có mẩu giấy note ghi: **`MK điện thoại: 2009`** kèm dòng nhỏ *"20/09, sinh nhật Minh"* (ngày và tháng, để không bị đọc thành năm sinh của Minh 22 tuổi).
- **Manh mối nhận được:**
  - `CLUE_01`: **[Mồi nhử thắng nhỏ]** — Ban đầu nạn nhân nạp số tiền nhỏ và được cho rút lãi thật rất dễ dàng để tạo niềm tin.
- **Mở khóa logic:** Mật khẩu `2009` mở khóa `OBJ_05` (Điện thoại). Điện thoại nhận mật khẩu đúng vào bất kỳ lúc nào; mẩu giấy là nơi người chơi biết được mật khẩu.

### 2. `OBJ_02` — Gầm bàn: Sọt rác nhựa
- **Hành động:** Người chơi đi vòng qua bàn, nhìn xuống gầm bàn bấm `E` lục sọt rác.
- **Nội dung:**
  - Một **Tờ rơi cảnh báo lừa đảo đầu tư trực tuyến của Công an phường** bị vo tròn vứt bỏ. Không bắt buộc: người chơi có thể mở tờ rơi ra đọc. Đây là nguồn chính thống, độc lập mà cô Lan đã bỏ qua. Đọc tờ rơi được tính vào kỹ năng "Tìm nguồn" (mục 10.2) nhưng không cần cho manh mối nào.
  - Một **Tờ giấy vay nóng viết tay vội vàng** (chữ run): *"Cần xoay gấp 20.000.000đ trước 00h00 đêm nay để đóng phí giải ngân hồ sơ thu hồi 300tr"*.
- **Manh mối nhận được:**
  - `CLUE_02`: **[Khoản vay nóng 20 triệu bất thường]** — Dù đã mất 300 triệu, nạn nhân vẫn đang cuống cuồng đi vay thêm 20 triệu ngay trong đêm vì một lý do khác.
- **Cập nhật câu hỏi mở trên HUD:** *"Mất sạch 300 triệu rồi, tại sao cô Lan còn cần gấp 20 triệu trước 0h đêm?"*

### 3. `OBJ_03` — Kệ tủ gỗ: Khung ảnh gia đình & Tờ hóa đơn
- **Hành động:** Bấm `E` quan sát.
- **Nội dung:** Ảnh cô Lan chụp cùng con trai Minh, kẹp phía sau là thông báo tiền sửa mái nhà và hóa đơn chi phí gia đình. Kèm mảnh giấy nhắc của "chuyên gia" cô chép lại: *"Tuyệt đối bảo mật thông tin với người nhà"*.
- **Manh mối nhận được:**
  - `CLUE_03`: **[Tâm lý cô lập & giấu gia đình]** — Đối tượng khai thác áp lực tài chính và ép nạn nhân giữ bí mật để không ai kịp cảnh báo.

### 4. `OBJ_04` — Bàn làm việc: Laptop (Mini-App 2D: Trình duyệt + Kính lúp Soi Ảnh)
- **Hành động:** Bấm `E` chuyển sang màn hình máy tính 2D. Có 2 tab trình duyệt và thanh công cụ điều tra bên dưới gồm: **`[Soi Tên Miền]`** và **`[Kính Lúp Soi Ảnh]`**.
- **Tab 1 — Sàn giao dịch "VN-ProTrade":**
  - Giao diện đồ thị nến giả, hộp thoại đỏ nhấp nháy: *"LỖI HỆ THỐNG: Quý khách nhập sai cú pháp rút tiền. Vui lòng nạp thêm 50.000.000đ để xác minh tài khoản"*.
  - Dùng công cụ **`[Soi Tên Miền]`** bấm vào thanh địa chỉ `https://vn-protrade-vip99.example/withdraw` (tên miền hư cấu: đuôi `.example` được dành riêng và không bao giờ trỏ tới một trang có thật):
    - Kết quả trả về: Tên miền mới đăng ký **11 ngày trước**, máy chủ ẩn danh nước ngoài, **KHÔNG** có trong danh sách cấp phép tài chính. Đây là các dấu hiệu cần kiểm chứng, tự chúng chưa phải bằng chứng. Cộng với việc chặn rút tiền và đòi nạp thêm, chúng cho thấy đây là sàn ảo.
  - **Nhận manh mối `CLUE_04`:** **[Sàn ảo tên miền mới lập & Cớ sai cú pháp]** — Web mới lập 11 ngày, không có giấy phép, báo lỗi sai thao tác để chặn rút tiền và đòi nạp thêm.
- **Tab 2 — Trang quảng cáo "Chuyên gia tài chính Trần Quang":**
  - Hiển thị ảnh "Thầy Quang" mặc vest cầm bằng chứng nhận tài chính quốc tế và video quảng cáo "Cam kết lợi nhuận 20%/ngày".
  - Dùng công cụ **`[Kính Lúp Soi Ảnh]`** rê qua ảnh và click vào **2 điểm bất thường**:
    1. **Bàn tay cầm chứng chỉ có 6 ngón** bị dính khớp.
    2. **Chữ trên bằng chứng nhận bị biến dạng vô nghĩa** (lỗi sinh chữ điển hình của ảnh AI).
  - **Nhận manh mối `CLUE_05`:** **[Hình ảnh chuyên gia tạo bằng AI]** — Bàn tay 6 ngón và chữ méo là dấu hiệu thường gặp của ảnh tạo bằng AI. Đó là dấu hiệu cần kiểm chứng; cộng với lời hứa "lợi nhuận 20%/ngày" không thể kiểm chứng, chúng cho thấy không thể tin danh tính chuyên gia này.

### 5. `OBJ_05` — Kệ phụ / Đầu bàn: Điện thoại đang rung (Mini-App 2D: Nhập PIN + Chat + X-Ray)
- **Hành động:** Bấm `E` cầm điện thoại lên.
- **Bước mở khóa:** Màn hình khóa hiện `12 cuộc gọi nhỡ từ Minh (Con trai)`. Người chơi nhập mã PIN `2009` tìm thấy ở `OBJ_01`. Khi chưa đọc sổ, màn hình khóa hiện thêm *"Cần tìm mật khẩu 4 số quanh phòng"*. Mật khẩu đúng được nhận vào bất kỳ lúc nào. Nhập sai thì màn hình khóa rung và hiện *"Sai mật khẩu"*; thử không giới hạn, điện thoại không bao giờ khóa người chơi.
- **App Tin nhắn có 2 luồng chat:**
  - **Luồng 1 — Nhóm "CLB ĐẦU TƯ THỰC CHIẾN VIP (48 thành viên)":**
    - Toàn bộ nhóm ngập tràn tin nhắn khoe ảnh chuyển khoản lãi 50tr, 100tr và tung hô "Thầy Quang".
    - Dùng công cụ **`[Soi Tài Khoản / X-Ray]`** bấm vào các thành viên trong nhóm:
      - Kết quả: 46/48 tài khoản cùng mới tạo trong 1 tuần, ảnh đại diện trùng đặc trưng AI, thời gian gửi tin nhắn cách nhau chính xác từng 3 giây (bot/kịch bản chim mồi).
    - **Nhận manh mối `CLUE_06`:** **[Hội nhóm toàn nick ảo chim mồi]** — Đám đông khoe lãi là dàn dựng để tạo hiệu ứng FOMO (sợ bỏ lỡ).
  - **Luồng 2 — Tin nhắn riêng từ "Trung tá Hùng — Cục Hỗ trợ Thu hồi Vốn Treo":**
    - Xuất hiện ngay sau khi cô Lan đăng bài cầu cứu trên một hội nhóm Facebook *"Bóc phốt lừa đảo"*.
    - Tài khoản này gửi một bức ảnh mặc quân phục cầm thẻ ngành, cam kết thu hồi đủ 300 triệu trong 24h nhưng yêu cầu chuyển gấp **20.000.000đ tiền "phí mở khóa cổng thanh toán"** vào số tài khoản cá nhân `NGUYEN VAN D***` trước 00:00 đêm nay.
    - Dùng **`[Kính Lúp Soi Ảnh]`** trên tin nhắn của "cán bộ" để đánh dấu bằng chứng. Có 3 điểm sai: quân hàm bị lệch/sai quy cách, dòng chữ trên bảng tên méo mó (ảnh AI) và tên chủ tài khoản nhận tiền là cá nhân, không phải cơ quan nhà nước. Đánh dấu được ít nhất 1 điểm là đã đánh dấu bằng chứng; đánh dấu đủ 3 điểm thì kỹ năng "Phân tích" lên mức Tốt (mục 10.2).
    - **BẪY TÂM LÝ KÍCH HOẠT TẠI ĐÂY (`TRAP_01`, lần đầu mở luồng 2 trong lượt; không kích hoạt lại):**
      - Ngay khi người chơi đang đọc tin nhắn, hàng loạt pop-up tin nhắn giả lập dồn dập hiện lên đè màn hình: *"Chị còn 15 phút nữa là hệ thống đóng hồ sơ!"*, *"Không chuyển ngay là mất trắng 300 triệu đấy!"*.
      - **Hiệu ứng:** Viền màn hình đỏ dần, tiếng tim đập nhanh, xuất hiện nút đỏ nhấp nháy **`[CHUYỂN NGAY 20.000.000Đ]`**. Không có đếm ngược.
      - *Nếu người chơi bấm nhầm:* Đây là giao diện mô phỏng; trong Act 1 không có khoản tiền nào của câu chuyện bị chuyển. Kỹ năng "Đánh giá" xuống mức *Cần chú ý* (một lần mỗi lượt; bấm thêm chỉ hiện lại cảnh báo). Trợ lý hiện cảnh báo ngắn, giọng trung tính, gọi tên chiêu và chỉ chỗ cần xem: *"Đây là bẫy tạo áp lực: hạn chót cộng phí. Cơ quan chức năng KHÔNG BAO GIỜ thu phí thu hồi tiền qua mạng. Hãy xem lại ai là người nhận tiền."* Tin nhắn ngừng dồn, người chơi quay lại tin nhắn, được đọc lại và vẫn lấy được `CLUE_07` bên dưới.
      - *Nếu người chơi đóng điện thoại khi bẫy đang chạy:* mở lại luồng 2 thì tin vẫn dồn dập cho tới khi bẫy được xử lý, nhưng không phát lại tiếng gõ cửa (`SCARE_04` chỉ một lần mỗi lượt).
      - Nút chuyển tiền không bao giờ nhận focus bàn phím mặc định, để `Enter` hay `E` không thể vô tình bấm trúng.
      - *Nếu người chơi bình tĩnh bấm `[Đóng / Kiểm chứng]` và đánh dấu bằng chứng (dù trước đó có bấm nhầm hay không):* tin nhắn dồn dập biến mất và nút chuyển tiền không quay lại trong phần còn lại của lượt.
    - **Nhận manh mối `CLUE_07`:** **[Bẫy kép mạo danh thu hồi tiền]** — Kẻ gian dùng ảnh cán bộ tạo bằng AI để lừa nạn nhân đang hoảng loạn nộp thêm 20 triệu lần thứ hai.

### 6. `OBJ_06` — Bảng ghim trên tường (hoặc phím tắt `Q`): Bảng Suy Luận (ACT 2)
- Mở giao diện 2D kéo-thả / nối dây đỏ giữa các Thẻ Manh Mối. Mở được bất cứ lúc nào trong lúc điều tra; đóng (`ESC` hoặc `X`) thì quay về phòng.

---

## 7. LOGIC GHÉP MANH MỐI & HỆ THỐNG GỢI Ý (DEDUCTION GRAPH)

Người chơi cần ghép đúng **3 cụm suy luận** trên Bảng Suy Luận (`Q`) để hoàn thành điều tra. Có thể giải các cụm theo thứ tự bất kỳ, và giải được một cụm ngay khi đã nhặt đủ thẻ của cụm đó; giải `DED_03` đầu tiên thì cuộc điều tra vẫn tiếp tục. Khi kết luận cuối cùng trong ba kết luận hiện ra, bảng xếp cả ba thành một chuỗi (mồi nhử -> khóa 300 triệu -> bẫy kép) để người chơi đọc lại toàn bộ vụ án. Chỉ sau đó nút **Tái dựng vụ án** mới hiện ra, kèm dòng *"Lúc 23:15, cô Lan đã thấy gì?"*. Bấm nút thì sang Act 3. Nếu người chơi đóng bảng mà chưa bấm, nút vẫn còn khi mở lại bảng, và mục tiêu trên HUD chỉ về bảng.

| Mã kết luận | Các thẻ cần ghép | Kết luận mở khóa |
| :--- | :--- | :--- |
| `DED_01` | `CLUE_01` (Mồi nhử thắng nhỏ) + `CLUE_06` (Nhóm nick ảo) + `CLUE_05` (Chuyên gia AI) | **Màn kịch dựng lòng tin:** Kẻ gian dùng danh tính AI, chim mồi khoe lãi và cho rút tiền nhỏ để hạ gục cảnh giác của cô Lan. |
| `DED_02` | `CLUE_04` (Sàn tên miền mới lập báo sai cú pháp) + `CLUE_03` (Tâm lý cô lập giấu con) | **Đòn đánh vào nỗi sợ mất tiền:** Sau khi ép nạn nhân giấu gia đình và tất toán 300 triệu, sàn ảo khóa rút tiền để vắt kiệt tâm lý. |
| `DED_03` | `CLUE_02` (Giấy vay nóng 20tr) + `CLUE_07` (Cán bộ thu hồi vốn AI) | **Cú chốt "Bẫy kép":** Khi cô Lan tuyệt vọng cầu cứu trên mạng, kẻ gian lập tức giả danh cơ quan chức năng bằng ảnh AI để lừa nốt 20 triệu vay nóng trước nửa đêm. |

**Hệ thống Trợ lý (`H`):**
- Nếu chưa tìm đủ 7 manh mối: Trợ lý chỉ gợi ý khu vực còn manh mối (ví dụ: *"Cậu đã kiểm tra kỹ dưới gầm bàn chưa?"* hoặc *"Điện thoại bị khóa, thử tìm ghi chú mật khẩu quanh mặt bàn chính xem"*). Khi điện thoại còn khóa và chưa đọc sổ, ưu tiên chỉ tới cuốn sổ.
- Nếu đã đủ manh mối và ghép sai dưới 2 lần: Trợ lý hỏi câu hỏi đằng sau một kết luận chưa giải (ví dụ: *"Khoản vay 20 triệu để trả cho ai?"*).
- Sau 2 lần ghép sai: Trợ lý highlight nhẹ màu vàng ở 1 cặp thẻ có liên quan với nhau.
- Sau 4 lần ghép sai: Trợ lý highlight đủ bộ thẻ của một kết luận chưa giải.
- Số lần ghép sai được đếm từ đầu lượt. Dùng gợi ý không bao giờ làm giảm mức kỹ năng.

---

## 8. KỊCH BẢN HÙ NHẸ & HIỆU ỨNG TÂM LÝ (SCARE TRIGGERS)

| Mã sự kiện | Điều kiện kích hoạt | Hiệu ứng Hình ảnh / 3D | Hiệu ứng Âm thanh |
| :--- | :--- | :--- | :--- |
| `SCARE_01` | Lần đầu đóng `OBJ_01` (Sổ tiết kiệm xé đôi) | Đèn tuýp trần chớp tắt 2 nhịp rồi sáng yếu đi. | Tiếng bóng đèn huỳnh quang rè + tiếng tích tắc đồng hồ to dần. |
| `SCARE_02` | Mở `OBJ_02` (Sọt rác) và nhặt tờ giấy vay nóng | Ánh chớp sấm lóe sáng qua cửa sổ, thoáng hiện bóng đen mờ ngoài rèm rồi biến mất. | Tiếng sấm rền trầm + tiếng kính cửa sổ rung nhẹ. |
| `SCARE_03` | Soi trúng bàn tay 6 ngón trên Laptop (`OBJ_04`) | Màn hình laptop giật glitch 0.3 giây, gương mặt ảnh AI hơi méo sắc độ đỏ đen. | Tiếng nhiễu sóng tĩnh điện ngắn (static burst). |
| `SCARE_04` | Kích hoạt bẫy tin nhắn trên Điện thoại (`OBJ_05`). Một lần mỗi lượt. | Phòng 3D phía sau tối sầm, viền màn hình đỏ dần theo nhịp tim; sau 3 giây có tiếng gõ cửa phòng. | Nhịp tim đập nhanh + 3 tiếng gõ cửa `cốc - cốc - cốc` trầm vang. |
| `SCARE_05` | Bấm **Tái dựng vụ án** sau khi kết luận cuối cùng trong ba kết luận hiện ra (thứ tự bất kỳ). Một lần mỗi lượt. | Đèn phòng phụt tắt toàn bộ -> nhiễu sóng VHS -> đồng hồ góc phải quay ngược từ `23:40`; tiếp theo là các nhịp hồi ức có mốc ngày, và đồng hồ dừng ở `23:15` khi hồi ức trở về thời gian thực. | Tiếng tua ngược băng cassette + tiếng thở gấp chuyển sang POV cô Lan. |

Khi bật **Giảm hiệu ứng**, mọi cú hù vẫn xảy ra đúng thời điểm, nhưng chớp đèn, nhiễu VHS, glitch và rung màn hình được làm dịu cho người nhạy cảm với ánh sáng nhấp nháy. Âm thanh giữ nguyên.

---

## 9. ACT 3: HỒI ỨC & NHẬP VAI NGƯỜI TRONG CUỘC (SWITCH POV — 23:15)

Sau khi người chơi bấm **Tái dựng vụ án**, game đưa người chơi **nhập vai trực tiếp vào Cô Lan** trong chính căn phòng 3D đó (trạng thái hồi ức). Các nhịp ngắn từ góc nhìn cô Lan, mỗi nhịp gắn mốc ngày, cho thấy sự thao túng tích tụ thế nào. Sau đó hồi ức trở về thời gian thực lúc `23:15`, thời điểm cô vẫn còn có thể hành động khác đi. Khoản 300 triệu đã mất trước thời điểm này.

### Diễn biến (các nhịp có mốc ngày đều ngắn; quyết định không giới hạn thời gian):

Mỗi nhịp chạy hiệu ứng ngắn của nó rồi chờ; người chơi bấm để sang nhịp tiếp theo. Không có gì tự chuyển. Nhịp 1–3 mỗi nhịp kết thúc bằng một câu giải thích ngắn, hiện sau hành động hoặc thông tin mà câu đó giải thích; người chơi bấm để đi tiếp. Nhịp 4 không có lời giải thích trước khi chọn: sau khi chọn, màn hệ quả chỉ hiện kết quả và lời giải thích của thao tác đã chọn. Lời giải thích không cộng điểm và không thêm bước nào.
1. **Nhịp 1 — Ngày 10/10: Mồi nhử:**
   - Cô Lan thấy quảng cáo của "Thầy Quang" hứa "Cam kết lợi nhuận 20%/ngày".
   - Màn hình laptop hiện lệnh nạp thử 2 triệu -> Người chơi bấm `[Xác nhận]`.
   - Màn hình lóe sáng xanh rực rỡ, hiệu ứng pháo hoa nhỏ, tiếng *"Ting!"* vui tai: **`+2.400.000 VNĐ ĐÃ VỀ TÀI KHOẢN`**.
   - **Giải thích (hiện dưới kết quả sau khi bấm Xác nhận):** *"Khoản lãi đầu tiên là tiền thật, được trả để lấy lòng tin trước khi cô nạp khoản lớn."*
2. **Nhịp 2 — Ngày 12/10: Tin vào nhóm:**
   - Cô nạp thêm 10 triệu và rút được 12,5 triệu.
   - Tin nhắn nhóm nhảy liên tục: *"Chúc mừng chị Lan!"*, *"Vào gói VIP 300tr đi chị ơi kẻo hết suất!"*.
   - **Giải thích (hiện sau tin nhắn nhóm):** *"Phần lớn những người reo hò trong nhóm là tài khoản ảo. Khi ai cũng có vẻ đang thắng, người ta ngại nghi ngờ."*
3. **Nhịp 3 — Ngày 15/10: Cú sập bất ngờ:**
   - "Thầy Quang" báo tối nay là suất VIP cuối cùng và dặn không được kể cho Minh.
   - Chuyển cảnh cắt nhanh: Số dư `300.000.000đ` vừa nạp xong lập tức chuyển đỏ rực: **`TÀI KHOẢN ĐÓNG BĂNG — LỖI CÚ PHÁP`**.
   - Ánh sáng phòng 3D chuyển tông đỏ lạnh. Màn hình rung nhẹ. Tin nhắn từ "Thầy Quang" biến mất (`Người dùng không tồn tại`).
   - **Giải thích (hiện sau khi tin nhắn biến mất):** *"'Suất cuối' và 'đừng kể cho Minh' để hối thúc cô và tách cô khỏi gia đình. Khi 300 triệu đã vào, tài khoản bị đóng băng và 'thầy' biến mất."*
4. **Nhịp 4 — Đêm nay, 23:15 (thời gian thực): Cái bẫy kép vây hãm (Thời khắc Quyết định):**
   - Điện thoại cạnh tay rung điên cuồng. Cửa sổ tin nhắn từ **"Trung tá Hùng - Thu hồi vốn"** bung lên:
     > *"Chị Lan! Hồ sơ thu hồi 300 triệu của chị đã duyệt xong, chỉ cần chuyển 20 triệu phí xác minh trước 00h00 là tiền về ngay. Tuyệt đối KHÔNG báo con trai hay công an phường kẻo lộ chuyên án là mất trắng 300 triệu!"*
   - Tin nhắn tiếp tục đến dồn dập. Song song đó, góc màn hình hiện cuộc gọi đến từ **Minh (Con trai)** đang rung chuông.
   - Viền màn hình đỏ đậm, tiếng tim đập dồn dập. Không có đếm ngược: người chơi có đủ thời gian để đọc. Game chỉ ghi ending khi người chơi chủ động chọn 1 trong 3 hành động; bấm nhiều lần vẫn chỉ ghi một kết quả.
   - Các lựa chọn là thao tác trên điện thoại của cô Lan, mỗi thao tác có một dòng chú thích ngắn nói rõ ý nghĩa: **`Chuyển 20.000.000đ`** trong khung chat với "Trung tá Hùng" là Lựa chọn A; **`Từ chối`** cuộc gọi đến của Minh (sau đó máy tắt) là Lựa chọn B; **`Nghe`** cuộc gọi của Minh là Lựa chọn C. Các thao tác chỉ nhận click sau khi tin nhắn và cuộc gọi đã hiện đủ, để cú bấm thừa từ nhịp trước không thể thành một lựa chọn:
     - **Lựa chọn A:** *Nghe theo "Trung tá Hùng", bấm chuyển 20 triệu tiền vay nóng để cứu 300 triệu.*
       - **Kết quả (Bad Ending):** Tiền trừ ngay lập tức -> tài khoản "Trung tá Hùng" chặn liên lạc -> mất tổng cộng 320 triệu và gánh thêm nợ vay nóng. Lựa chọn đêm nay làm mất thêm 20 triệu; 300 triệu đầu tiên đã mất trước 23:15.
       - **Giải thích (trên màn hệ quả, chỉ cho thao tác đã chọn):** *"Không cơ quan nhà nước nào thu phí thu hồi tiền bị lừa, nên khoản 'phí xác minh' chỉ làm mất thêm 20 triệu."*
     - **Lựa chọn B:** *Tắt máy, không chuyển thêm, nhưng cũng tắt luôn cuộc gọi của con trai vì sợ con lo và xấu hổ.*
       - **Kết quả (Neutral Ending):** Tránh được bẫy kép 20 triệu, nhưng bỏ lỡ thời điểm vàng trình báo ngân hàng/công an và rơi vào khủng hoảng tâm lý vì chịu đựng một mình. Cô giữ được 20 triệu; 300 triệu đã mất trước 23:15.
       - **Giải thích (trên màn hệ quả, chỉ cho thao tác đã chọn):** *"Từ chối cuộc gọi giúp cô giữ 20 triệu, nhưng cô vẫn chịu đựng một mình và không ai giúp cô kịp trình báo."*
     - **Lựa chọn C:** *Ngắt liên lạc với kẻ giả danh, chụp màn hình toàn bộ bằng chứng (tên miền, STK, lịch sử chat), nghe máy kể thật với con trai và cùng ra Công an phường trình báo ngay.*
       - **Kết quả (Best Ending):** Chặn đứng hoàn toàn bẫy kép, bảo toàn 20 triệu, kịp thời lưu trữ chứng cứ số để cơ quan chức năng xử lý và ngăn kẻ gian lừa tiếp người khác. 300 triệu đã mất trước 23:15, và kết cục này không hứa tiền sẽ được lấy lại. Màn hệ quả cho thấy cô kể thật với Minh, chụp lại tên miền, số tài khoản, lịch sử chat và cùng Minh ra Công an phường.
       - **Giải thích (trên màn hệ quả, chỉ cho thao tác đã chọn):** *"Nghe máy Minh đã phá thế cô lập. Hai mẹ con lưu lại chứng cứ, cùng đi trình báo, và cô giữ được 20 triệu."*

---

## 10. ACT 4: TỔNG KẾT & GIÁ TRỊ THỰC TẾ (DEBRIEF SCREEN)

Hiển thị giao diện hồ sơ đóng dấu **`ĐÃ GIẢI MÃ`**:

1. **Xếp lại dòng thời gian vụ án (Timeline 4 bước):**
   - *Bước 1 (Mồi nhử):* Cho thắng nhỏ & rút tiền thật -> Phá vỡ phòng vệ.
   - *Bước 2 (Chim mồi):* Nhóm chat 48 thành viên với 46 nick ảo & ảnh chuyên gia AI -> Tạo hiệu ứng đám đông.
   - *Bước 3 (Khóa & Cô lập):* Dặn giấu người thân, báo sai cú pháp để khóa 300 triệu -> Đẩy vào hoảng loạn.
   - *Bước 4 (Bẫy kép):* Mạo danh cán bộ bằng ảnh AI hứa thu hồi tiền có thu phí -> Tận thu nạn nhân lần hai.
2. **Bảng điểm 5 kỹ năng Media Literacy (tính theo hành động của người chơi):** mỗi kỹ năng hiện một trong ba mức *Tốt*, *Đạt* hoặc *Cần chú ý*, kèm một dòng nói người chơi đã làm gì. Không hiện tổng điểm; `scoreDelta` ở mục 11 vẫn giữ trong dữ liệu và dùng để xếp mức "Hành động đúng".

   | Kỹ năng | Cần chú ý | Đạt | Tốt |
   | :--- | :--- | :--- | :--- |
   | *Tìm nguồn* | — | Đã soi tên miền (bắt buộc để có `CLUE_04`) | Đọc thêm tờ cảnh báo của Công an phường trong sọt rác |
   | *Phân tích* | — | Tìm ra các dấu hiệu bắt buộc: 6 ngón, chữ méo, bot nhóm chat, 1 điểm sai trong tin của "cán bộ" | Tìm đủ 3 điểm sai trong tin của "cán bộ" |
   | *Đánh giá* | Bấm nút chuyển tiền trong bẫy | — | Không bấm |
   | *Hành động đúng* | Lựa chọn A | Lựa chọn B | Lựa chọn C |
   | *Chia sẻ có trách nhiệm* | Lựa chọn A hoặc B | — | Lựa chọn C (lưu bằng chứng, kể với Minh) |

   - Nếu người chơi đã bấm nút chuyển tiền ở Act 1, debrief thêm một dòng không trách móc: dưới áp lực đó nhiều người cũng bấm, và cô Lan cũng bị kéo vào như vậy.
   - Khi "Chia sẻ có trách nhiệm" ở mức *Cần chú ý*, debrief mời người chơi gửi Thẻ Quy Tắc cho người thân.
   - Dùng gợi ý không bao giờ làm giảm mức kỹ năng.
   - **Nếu cô Lan chọn khác:** ngay sau bảng kỹ năng, người chơi có thể đọc hệ quả của hai lựa chọn mình không chọn. Phần này chỉ để đọc: không đổi lựa chọn đã ghi và không đổi mức kỹ năng nào.
3. **Đọc thêm vụ việc thực tế (nguồn chính thống, đã kiểm tra ngày 02/12/2026):**
   - [Bộ Công an: CATP Hải Phòng bóc gỡ, triệt phá ổ nhóm tội phạm lợi dụng không gian mạng lừa đảo chiếm đoạt hơn 44,5 tỷ đồng](https://www.bocongan.gov.vn/bai-viet/catp-hai-phong-boc-go-triet-pha-o-nhom-toi-pham-su-dung-cong-nghe-cao-loi-dung-khong-gian-mang-lua-dao-chiem-doat-hon-44-5-ty-dong-1788697801) — ban đầu cho bị hại thắng và rút được khoản nhỏ để tạo lòng tin, sau đó viện lỗi hệ thống, xác minh tài khoản để không cho rút. Vụ này dùng web cờ bạc chứ không phải sàn đầu tư; thủ đoạn khớp `CLUE_01` và `CLUE_04`.
   - [Nhân Dân: Cảnh báo thủ đoạn mạo danh Bộ Công an hỗ trợ lấy lại tiền bị lừa](https://nhandan.vn/canh-bao-thu-doan-mao-danh-bo-cong-an-ho-tro-lay-lai-tien-bi-lua-post804831.html) — mạo danh đơn vị công an, công ty luật để tiếp cận người đã bị lừa và lừa họ lần hai; Bộ Công an khuyến cáo trình báo trực tiếp tại cơ quan công an. Khớp `DED_03` và Lựa chọn C.
   - Hai bài viết bằng tiếng Việt. Bản EN dùng cùng link và ghi chú *(article in Vietnamese)*.
4. **Nút `[Tải Thẻ Quy Tắc Gửi Gia Đình]`:** Xuất ra 1 ảnh PNG gọn đẹp (khổ dọc xem trên điện thoại) ghi 3 quy tắc vàng:
   - **Quy tắc 1:** Lãi cao bất thường, cho rút nhỏ trước là dấu hiệu mồi nhử. Dừng lại và kiểm tra nền tảng có giấy phép không trước khi nạp thêm.
   - **Quy tắc 2:** Không có cơ quan nhà nước nào thu phí "thu hồi tiền lừa đảo" qua mạng hay STK cá nhân.
   - **Quy tắc 3:** Ai càng hối thúc chuyển tiền gấp và cấm kể cho người nhà -> Càng chắc chắn là lừa đảo. Hãy dừng lại 5 phút và gọi ngay cho người thân!
5. **Nếu bạn đã bị lừa:** một dòng trên debrief: đến thẳng cơ quan công an để trình báo, không trả tiền cho bất kỳ dịch vụ nào hứa "thu hồi" tiền (theo bài Nhân Dân ở 10.3). Thẻ Quy Tắc vẫn giữ 3 quy tắc.
6. **Ghi chú hư cấu:** debrief ghi rõ nhân vật, sàn giao dịch, tên miền và "Cục Hỗ trợ Thu hồi Vốn Treo" là hư cấu, còn các bài ở 10.3 là vụ thật.

---

## 11. DATA SCHEMA MẪU (JSON SKELETON CHO AGENTS)

`skillTag` là nhãn của manh mối và không hiện cho người chơi. Mức kỹ năng tính từ hành động của người chơi ở mục 10.2.

Các chuỗi `title`, `summary` và `conclusion` của mẫu chỉ là dữ liệu mẫu. Chữ về manh mối và kết luận mà người chơi thấy trong game lấy từ mục 6 và mục 7, nằm trong file ngôn ngữ (VI lấy từ bản tiếng Việt này, EN lấy từ bản tiếng Anh). Dữ liệu vụ án chỉ giữ các trường cấu trúc: ID, `sourceObject`, `skillTag`, `requiredClues`, `phonePin`, `outcome` và `scoreDelta`.

```json
{
  "caseId": "case_01_dem_xe_so",
  "title": "Hồ sơ #01: Đêm Xé Sổ",
  "phonePin": "2009",
  "clues": [
    {
      "id": "CLUE_01",
      "sourceObject": "OBJ_01",
      "title": "Mồi nhử thắng nhỏ",
      "summary": "Nạp 2tr rút 2.4tr, nạp 10tr rút 12.5tr trơn tru để xây dựng lòng tin.",
      "skillTag": "analyze"
    },
    {
      "id": "CLUE_02",
      "sourceObject": "OBJ_02",
      "title": "Giấy vay nóng 20 triệu",
      "summary": "Cần xoay gấp 20 triệu trước 0h để đóng phí giải ngân thu hồi 300 triệu.",
      "skillTag": "analyze"
    },
    {
      "id": "CLUE_03",
      "sourceObject": "OBJ_03",
      "title": "Tâm lý cô lập",
      "summary": "Áp lực tài chính và bị đối tượng dặn tuyệt đối giấu con trai.",
      "skillTag": "evaluate"
    },
    {
      "id": "CLUE_04",
      "sourceObject": "OBJ_04",
      "title": "Sàn ảo tên miền mới lập",
      "summary": "vn-protrade-vip99.example mới lập 11 ngày, không có giấy phép, báo sai cú pháp để khóa rút tiền.",
      "skillTag": "source_check"
    },
    {
      "id": "CLUE_05",
      "sourceObject": "OBJ_04",
      "title": "Ảnh chuyên gia AI",
      "summary": "Ảnh quảng cáo có dấu hiệu ảnh AI cần kiểm chứng: bàn tay 6 ngón và chữ trên bằng cấp bị méo.",
      "skillTag": "analyze"
    },
    {
      "id": "CLUE_06",
      "sourceObject": "OBJ_05",
      "title": "Nhóm chat toàn nick ảo",
      "summary": "46/48 tài khoản khoe lãi là bot/tài khoản mới tạo gửi tin đồng loạt.",
      "skillTag": "source_check"
    },
    {
      "id": "CLUE_07",
      "sourceObject": "OBJ_05",
      "title": "Bẫy kép thu hồi vốn",
      "summary": "Kẻ mạo danh cán bộ dùng ảnh AI ép chuyển 20tr phí vào STK cá nhân.",
      "skillTag": "evaluate"
    }
  ],
  "deductions": [
    {
      "id": "DED_01",
      "requiredClues": ["CLUE_01", "CLUE_05", "CLUE_06"],
      "conclusion": "Màn kịch dựng lòng tin bằng chuyên gia AI, chim mồi và mồi nhử thắng nhỏ."
    },
    {
      "id": "DED_02",
      "requiredClues": ["CLUE_03", "CLUE_04"],
      "conclusion": "Cô lập nạn nhân khỏi gia đình và dùng sàn ảo khóa 300 triệu bằng cớ sai cú pháp."
    },
    {
      "id": "DED_03",
      "requiredClues": ["CLUE_02", "CLUE_07"],
      "conclusion": "Bẫy kép: lợi dụng sự hoảng loạn để giả danh cán bộ thu hồi vốn lừa thêm 20 triệu."
    }
  ],
  "flashbackChoices": [
    { "id": "CHOICE_A", "outcome": "bad", "scoreDelta": -30 },
    { "id": "CHOICE_B", "outcome": "neutral", "scoreDelta": 10 },
    { "id": "CHOICE_C", "outcome": "best", "scoreDelta": 50 }
  ]
}