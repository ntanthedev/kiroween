# ĐẶC TẢ THIẾT KẾ GAME — HỒ SƠ #02: ĐẦU DÂY BÊN KIA (THE OTHER END) — ĐIỂM DỪNG CỦA BẰNG CHỨNG

> Bản kịch bản mở rộng tiếng Việt của **Hồ sơ #02: Đầu dây bên kia**, biên soạn trực tiếp từ đề cương gốc [`CASE_02_THE_OTHER_END.md`](CASE_02_THE_OTHER_END.md) (được giữ nguyên làm tư liệu gốc) và song hành 1–1 với bản tiếng Anh [`case-02-the-other-end.md`](case-02-the-other-end.md). Hai bản giữ cùng mã định danh, mốc giờ, luật phán quyết và ranh giới kiểm chứng.

## 1. TỔNG QUAN DỰ ÁN (PROJECT OVERVIEW)
- **Thể loại:** Game điều tra góc nhìn thứ nhất 3D trên trình duyệt máy tính, kết hợp căn phòng đọc sách ngoại ô ấm áp với các giao diện hồ sơ số đa ứng dụng 2D.
- **Thời lượng chơi mục tiêu:** 5 – 7 phút trên desktop (bàn phím + chuột, không cần tài khoản, không gọi máy chủ).
- **Lời hứa với người chơi:** Trong vụ của cô Lan (*Đêm Xé Sổ*), bạn học cách nhận ra cái bẫy thứ hai. Trong vụ của bà Margaret (*Đầu dây bên kia*), bạn học cách nói **“đến đây thì bằng chứng dừng lại”**. Người chơi thắng khi chứng minh được nguồn gốc khung cảnh báo trên trình duyệt, xếp đúng thứ tự cuộc gọi đi và phiên điều khiển từ xa, đồng thời giữ danh tính người ở đầu dây bên kia (**“Daniel — Westbridge Support”**) ở trạng thái **chưa xác minh** thay vì suy diễn quá mức từ hai bài báo dẫn chung một thông báo hay một doanh nghiệp trùng tên.
- **Cốt lõi giáo dục:** Kỷ luật nhận thức và kiểm chứng nguồn:
  1. **Soi vật chứa thay vì chỉ đọc lời cảnh báo:** Phân biệt một khung HTML nằm bên trong trang báo mạng (`E1`) với thông báo thật của hệ điều hành (`E2`).
  2. **Neo quan hệ nhân quả vào mốc thời gian:** Kiểm tra cuộc gọi đi (`19:14`, `E3`) diễn ra trước hay sau phiên hỗ trợ từ xa (`19:22`, `E4`).
  3. **Nhận diện tiếng vang một nguồn:** Hiểu rằng hai bài báo cùng dẫn lại cụm **`“Theo thông báo…”`** (`E6`) thực chất chỉ là **một** nguồn tin duy nhất, và cái tên in trên hóa đơn (`E5`) hay kết quả doanh nghiệp trùng tên không tự xác thực ai đã nghe máy.
- **Không khí & Phong cách UI/UX:** Phòng làm việc – đọc sách buổi tối của một giáo viên nghỉ hưu ở ngoại ô bang Ohio: ánh đèn bàn thủy tinh xanh ấm, mưa thu gõ nhẹ bên khung cửa sổ kiểu thuộc địa, than hồng tàn dần trong lò sưởi gạch đỏ và ánh sáng màn hình thu hút sự chú ý lúc cảnh báo bật lên. **Không kinh dị:** không dùng jumpscare, không dùng đèn pin, không có tiếng gõ cửa hay đèn chớp rợn người. Chữ chứng cứ luôn là văn bản DOM sắc nét, tương phản cao.
- **Nguyên tắc nhân văn & không định kiến:** Chi tiết tổng đài quốc tế chỉ xuất hiện như một giả thuyết tra cứu công khai chưa đủ căn cứ (`E6` / `H3`) để rèn kỹ năng truy nguồn gốc. **Tuyệt đối không** dùng giọng nói, ngữ điệu, quốc tịch hay ảnh khuôn mặt làm bằng chứng định danh. Mọi trang nội bộ, nhật ký hệ thống và kết quả tra cứu đều gắn nhãn **`Tư liệu mô phỏng`**. Mọi số điện thoại (`+1 (800) 555-0194`), tên miền `.example`, phiên hỗ trợ và tên `"Westbridge Support"` chỉ tồn tại trong game.

---

## 2. KIẾN TRÚC LUỒNG GAME (GAME STATE MACHINE)

Giống mọi hồ sơ của Kiroween, người chơi điều tra hiện trường hồ sơ đã lưu trước (`20:15`), giải bảng nhận định, rồi mới nhập vai người trong cuộc ở thời khắc trước cuộc gọi (`19:12`–`19:14`). Hồ sơ #02 chạy trên bộ máy trạng thái độc lập (`src/engine/case02/`), hoàn toàn tách biệt khỏi dữ liệu, mã PIN `2009`, bẫy 20 triệu hay thang chấm 5 kỹ năng của Hồ sơ #01.

1. `START_MENU`:
   - Khi mới mở phiên, ngôn ngữ mặc định là **Tiếng Anh (`EN`)**, có nút chuyển trực tiếp **`VI` / `EN`**, công tắc **`Giảm hiệu ứng`** và nút **`Bắt đầu`**.
   - Tùy chọn ngôn ngữ và Giảm hiệu ứng đồng bộ xuyên suốt phiên chơi, đổi ngay lập tức trong menu tạm dừng mà không làm mất tiến độ, và được giữ nguyên khi chơi lại.
2. `CASE_SELECT`: Bảng hồ sơ gồm 3 mục:
   - **Hồ sơ #01 — Đêm Xé Sổ** (`case_01_dem_xe_so`: luôn `UNLOCKED`).
   - **Hồ sơ #02 — Đầu dây bên kia** (`case_02`: luôn `UNLOCKED` ngay từ đầu phiên song song với Hồ sơ #01).
   - **Hồ sơ #03 — Chuyến Xuồng Lúc 2 Giờ Sáng** (`case_03`: `LOCKED` khi mới vào phiên; chuyển sang `COMING_SOON` ngay khi người chơi hoàn thành Hồ sơ #01 hoặc Hồ sơ #02 tới `ACT4`, bấm vào hiện thông báo sắp ra mắt có thể đóng bằng nút hoặc `Esc`).
3. `CASE_BRIEFING`:
   - Hiện thanh chỉ dẫn điều tra mở đầu cùng màn tiếp nhận cuộc gọi từ **bà Margaret Wilson** (67 tuổi, giáo viên tiểu học nghỉ hưu tại Ohio) có con gái **Emily** ở bên cạnh, nền mưa thu êm dịu.
   - Ghi chú đồng thuận nêu rõ hai mẹ con đã báo ngân hàng và cơ quan chức năng, đồng thời đồng ý cho điều tra viên xem bộ hồ sơ đã lưu.
   - Bấm **`Mở hồ sơ & Khám nghiệm phòng`** để bước vào phòng đọc sách 3D (`ACT1`), hoặc quay lại bảng hồ sơ (`CASE_SELECT`).
4. `ACT1` (`ACT1_INVESTIGATION_3D`):
   - Khám phá góc nhìn thứ nhất trong **Phòng làm việc – đọc sách ngoại ô Ohio 6,4 m × 7,2 m × 2,85 m** lúc **`20:15`** (hậu quả đã lưu lại).
   - Người chơi đi lại tự do (`WASD` + chuột) và kiểm tra 6 điểm tương tác (`OBJ_01`–`OBJ_06`) theo thứ tự bất kỳ để thu thập **6 Thẻ Chứng Cứ (`E1`–`E6`)**.
5. `ACT2` (`ACT2_HYPOTHESIS_BOARD`):
   - Mở bất kỳ lúc nào từ `ACT1` bằng phím `Q` hoặc tương tác với bảng bần trên tường Tây (`OBJ_06`); đóng bảng (`Esc` hoặc `X`) trả người chơi về `ACT1` đúng góc nhìn trước đó.
   - Xử lý **3 Nhận Định (`H1`, `H2`, `H3`)** bằng hệ **3 Phán Quyết** (`Bác bỏ`, `Có căn cứ`, `Chưa đủ căn cứ`) kèm bước xếp thứ tự thời gian cho `H2` (`19:14` trước `19:22`).
   - Khi giải xong cả 3 nhận định (thứ tự bất kỳ), bảng mở khóa **Dòng thời gian 5 bước** và nút **`Tái dựng`**.
6. `ACT3` (`ACT3_MARGARET_POV`):
   - Bấm **`Tái dựng`** đưa người chơi về góc nhìn ngồi tại bàn gỗ sồi của bà Margaret (`19:12` -> `19:13` -> `19:14`), đúng một lần mỗi lượt.
   - Xấp biên nhận `48.500 USD` rời khỏi tiền cảnh; đồng hồ lùi về trước `19:14`; qua hai nhịp do người chơi chủ động bấm tiếp, màn hình mở ra **3 lựa chọn kiểm chứng lúc `19:14`** (`CALL_POPUP`, `BOOKMARKED_SUPPORT`, `CALL_EMILY`) **không có đếm ngược** cùng dòng lưu ý lịch sử **`48.500 USD`** luôn hiển thị.
   - Chọn một hành động sẽ hiện ngay phản hồi tại chỗ và một câu giải thích ngắn gọn trước khi sang màn tổng kết.
7. `ACT4` (`ACT4_NOTEBOOK_DEBRIEF`):
   - Trở lại trang cuối cuốn sổ lò xo của Margaret bên dưới dòng `"Daniel — Westbridge Support"`, hiện ghi chú của điều tra viên về danh tính chưa xác minh, lời tâm sự của hai mẹ con, 3 dòng tổng kết hồ sơ (*Điều đã xảy ra*, *Chứng cứ quyết định*, *Điều chưa thể kết luận*), khung **“Thử một lựa chọn khác tại cùng thời điểm”** (`19:14`) tách biệt rõ với hồ sơ lịch sử `48.500 USD`, nút tải **Thẻ Quy Tắc PNG khổ dọc `1080×1920`**, và liên kết giáo dục thật tới **Cẩm nang phòng tránh lừa đảo hỗ trợ kỹ thuật của FTC Hoa Kỳ**.
   - Từ `ACT4`, người chơi có thể **`Chơi lại Hồ sơ #02`** (`CASE_BRIEFING`) hoặc **`Về bảng hồ sơ`** (`CASE_SELECT`).

---

## 3. HỆ THỐNG HUD & ĐIỀU KHIỂN TRONG 3D

- **Di chuyển & Quan sát:** `W A S D` đi bộ (2,0 m/s, đi chéo chuẩn hóa tốc độ), rê chuột xoay góc nhìn (`Pointer Lock`, giới hạn ngẩng/cúi ±85°).
- **Ngắm chọn & Màn hình 2D:** Khi tâm ngắm chiếu vào điểm tương tác trong tầm `2,0 m` không bị che khuất, giữa màn hình hiện thanh nhãn `[Tên vật thể • E: thao tác]`. Nhấn `E` sẽ nhả Pointer Lock và mở giao diện hồ sơ 2D để dùng chuột đọc và đối chiếu. Đóng màn hình cuối cùng bằng nút `X` sẽ xin lại Pointer Lock ngay trong cú bấm đó; đóng bằng `Esc` (hoặc `Tab` ở Nhật ký) trả về phòng ở trạng thái hiện nút **`Bấm để tiếp tục`**.
- **HUD Nhiệm vụ & Câu hỏi mở phóng lớn ở góc trên bên trái (`data-testid="hud-top-left"`):**
  - Ở chế độ đi lại trong phòng (`data-compact="false"`), bảng hiển thị đầy đủ, rõ nét:
    - Tên hồ sơ: `Hồ sơ #02 — Đầu dây bên kia`
    - Địa điểm: `Phòng làm việc của Margaret (Ohio)`
    - Bộ đếm: `Chứng cứ thu thập: X/6`
    - Nhãn Nhiệm vụ + Mục tiêu chặng + Câu hỏi mở:
      - *Investigate:* `"Khám nghiệm căn phòng và kiểm tra bộ hồ sơ đã lưu"` — *"Cảnh báo đến từ đâu? Cuộc gọi và phiên hỗ trợ xảy ra theo thứ tự nào? Điều gì vẫn chưa biết?"*
      - *Match Call (đã kiểm tra 1 trong 2 vế của `E3`):* `"Đối chiếu dòng ghi trong sổ với lịch sử cuộc gọi trên điện thoại"` — *"Cuộc gọi gắn với cái tên 'Daniel — Westbridge Support' diễn ra lúc mấy giờ, và ai là người bấm gọi?"*
      - *Deduce (đã đủ 6 chứng cứ):* `"Mở bảng chứng cứ để phán quyết ba nhận định"` — *"Chứng cứ nào bác bỏ, củng cố, hay chưa đủ để kết luận từng nhận định?"*
      - *Reconstruct (đã giải cả 3 nhận định):* `"Xem lại dòng thời gian trên bảng chứng cứ và bấm Tái dựng"` — *"Trước khi bấm gọi lúc 19:14, bà Margaret đã nhìn thấy gì trên màn hình?"*
      - *Flashback (`ACT3` `19:12`–`19:13`):* `"Tái dựng trong vai bà Margaret"` — *"Chuyện gì đã diễn ra trên trang báo trước mốc 19:14?"*
      - *Decision (`ACT3` `19:14` & Hệ quả):* `"Thử lựa chọn của bà Margaret lúc 19:14"` — *"Bạn sẽ làm gì khi khung cảnh báo này xuất hiện?"*
  - Tự động thu gọn sang **`data-compact="true"`** mỗi khi mở màn hình chi tiết `ACT1` hoặc bảng chứng cứ `ACT2`, giữ tiêu đề và bộ đếm `X/6` gọn phía trên mà không che khuất nội dung hồ sơ.
- **HUD Góc trên bên phải:** Đồng hồ hiện trường (`20:15` ở `ACT1`/`ACT2`; `19:12` -> `19:13` -> `19:14` ở `ACT3`) và nút Tạm dừng (`II` mở menu dùng chung gồm `VI`/`EN`, `Giảm hiệu ứng`, `Chơi lại vụ này` có xác nhận, và `Tiếp tục`).
- **Gợi ý điều khiển góc dưới bên trái:** `WASD Di chuyển · Chuột Quan sát · E Kiểm tra` (không có đèn pin vì phòng đọc sách có ánh đèn ấm rõ ràng).
- **Thanh phím tắt dưới cùng:** `Tab: Nhật ký` | `Q: Bảng chứng cứ` | `H: Trợ lý`.

---

## 4. KỊCH BẢN MỞ ĐẦU (CASE BRIEFING)

- **Bối cảnh:** Bà Margaret Wilson (67 tuổi), giáo viên tiểu học nghỉ hưu sau 34 năm giảng dạy tại trường Tiểu học Maple Grove (ngoại ô bang Ohio, Mỹ), vừa mất **48.500 USD** vào đầu tối nay sau khi làm theo một khung cảnh báo bật lên trên trình duyệt. Con gái bà là **Emily** đã kịp sang nhà, cùng mẹ trình báo bộ phận chống gian lận của ngân hàng và cơ quan chức năng, đồng thời giữ nguyên các tab trình duyệt, nhật ký máy và giấy tờ trên bàn.
- **Thanh chỉ dẫn trước khi vào phòng:** Tóm tắt 3 bước: kiểm tra hồ sơ đã lưu (`E`), phân định điều đã chứng minh và điểm dừng của bằng chứng trên bảng (`Q`), rồi tái dựng thời điểm `19:14`.
- **Màn hình tiếp nhận cuộc gọi (sóng âm vàng ấm, tiếng mưa thu rả rích ngoài hiên, không lồng tiếng):**
  - **Người gọi:** **Margaret Wilson** *(Giáo viên nghỉ hưu, 67 tuổi, Ohio — có Emily bên cạnh)*.
  - **Lời thoại của bà Margaret:**
    > *"Mẹ lưu lại tất cả. Con xem giúp mẹ chuyện bắt đầu từ đâu được không?"*
  - **Ghi chú bối cảnh & đồng thuận:**
    > *"Margaret và con gái Emily đã báo ngân hàng cùng cơ quan chức năng. Với sự đồng ý của Margaret, điều tra viên được xem bộ hồ sơ đã lưu. Cạnh máy tính là cuốn sổ giáo viên đang mở — trang cuối ghi 'Daniel — Westbridge Support' — đặt ngay bên xấp biên nhận tổng cộng 48.500 USD."*
- **Chuyển cảnh vào `ACT1`:** Bấm **`Mở hồ sơ & Xem căn phòng`** sẽ chuyển mờ êm sang căn phòng cùng tiếng mưa rơi ngoài khung cửa sổ kính và nhịp bước ngắn từ sát cửa gỗ phía Nam (`x = -0,95; z = 3,25`) tới điểm đứng ban đầu (`x = -0,95; z = 2,40; yaw = 180°; pitch = -27°`), hướng thẳng về chiếc bàn gỗ sồi qua tấm thảm tết sắc thu.

---

## 5. THIẾT KẾ PHÒNG 3D: PHÒNG LÀM VIỆC – ĐỌC SÁCH NGOẠI Ô OHIO (1 MAP — 2 TRẠNG THÁI)

Hồ sơ #02 sở hữu **căn phòng 3D riêng biệt hoàn toàn: Phòng làm việc – đọc sách của giáo viên nghỉ hưu tại ngoại ô Ohio (`MargaretStudyRoom`), kích thước 6,4 m × 7,2 m × 2,85 m** — tuyệt đối không dùng lại phòng khách nhà cô Lan hay ánh sáng kinh dị của Hồ sơ #01. Mọi bề mặt dùng chất liệu PBR sinh thủ tục (`THREE.DataTexture`), không vẽ chữ hay con số lên texture 3D.

### Bố cục kiến trúc (`x ∈ [-3,2; 3,2]`, `z ∈ [-3,6; 3,6]`, trần cao `2,85 m`):
- **Sàn & Tường:** Sàn gỗ sồi màu mật ong ghép thanh có vân gỗ, chính giữa trải tấm thảm bầu dục bện sợi màu lá thu (đỏ nâu, vàng đất, xanh xám); tường dán giấy hoa văn Craftsman màu xám xanh nhạt phía trên lambris gỗ sơn trắng kiểu Shaker (`cao 0,95 m`) và phào chỉ trần trắng; cửa ra vào 6 ô kiểu thuộc địa ở tường Nam (`x = -0,95; z = 3,60`).
- **Cửa sổ lồi 6 ô phía Bắc (`-Z`):** Khung cửa sổ kiểu thuộc địa (`x = 0,15`, `z = -3,60`, `1,80 m × 1,25 m`) treo rèm voan kem, bên ngoài là mái hiên gỗ ướt mưa, bóng cây phong mùa thu Ohio, ánh đèn đường vàng ấm và các vệt mưa chảy sau lớp kính (`renderOrder={2}`).
- **Bàn làm việc gỗ sồi phía Bắc (`OBJ_01` & `OBJ_04`):** Bàn giáo viên bằng gỗ sồi đặc (`x ∈ [-1,55; 0,35]`, `z ∈ [-2,25; -1,45]`, cao `0,76 m`) có **đèn bàn chụp thủy tinh xanh chân đồng (banker's lamp)**, bên trái đặt **cuốn sổ kế hoạch lò xo đang mở (`OBJ_01` tại `(-0,95; 0,80; -1,95)`)**, bên phải đặt **máy tính để bàn All-in-One màn hình 24 inch (`OBJ_04` tại `(-0,10; 1,04; -1,95)`)**, phía trước bên phải là ghế gỗ Windsor (`x = -0,35; z = -1,05`).
- **Tủ hồ sơ gỗ gụ góc Tây Bắc (`OBJ_02`):** Tủ thấp bằng gỗ gụ (`x ∈ [-3,05; -1,95]`, `z ∈ [-3,55; -2,95]`, cao `0,82 m`) đặt tập bìa xếp đựng hóa đơn in chữ `"Westbridge Support"` và sao kê ngân hàng đã che số tài khoản (`OBJ_02` tại `(-2,45; 0,88; -3,20)`, `48.500 USD`).
- **Lò sưởi gạch đỏ & Bệ lò sưởi phía Đông (`OBJ_03`):** Lò sưởi xây gạch đỏ (`x ∈ [2,65; 3,20]`, `z ∈ [-1,10; 0,70]`, mặt bệ `y = 1,38 m`) còn đốm than hồng ấm nhẹ sau tấm chắn đồng, trên bệ gỗ đặt **khung ảnh hai mẹ con chụp dưới tán lá thu**, bảng kỷ niệm hưu trí **`"34 Years — Maple Grove Elementary"`** và chiếc đồng hồ gỗ để bàn (`OBJ_03` tại `(2,78; 1,56; -0,20)`).
- **Tủ sách âm tường & Bảng bần rộng phía Tây (`OBJ_06`):** Hai kệ sách gỗ sồi (`x ∈ [-3,20; -2,82]`, `z ∈ [-2,05; -0,95]` và `z ∈ [0,45; 1,55]`) kẹp giữa là **Bảng bần Chứng cứ & Nhận định (`OBJ_06`)** (`z ∈ [-0,85; 0,35]`, `y ∈ [1,05; 1,95]`, tâm neo `(-3,14; 1,50; -0,25)`) vừa tầm mắt.
- **Góc ghế bành đọc sách góc Đông Nam (`OBJ_05`):** Ghế bành bọc nỉ xanh rừng thông (`x ∈ [1,85; 2,75]`, `z ∈ [1,75; 2,65]`), đèn cây chân đồng ấm áp (`x = 2,90; z = 2,90`), bàn trà tròn gỗ óc chó (`x ∈ [1,25; 1,75]`, `z ∈ [1,35; 1,85]`, cao `0,64 m`) đặt **tách trà hoa cúc** và **điện thoại thông minh không khóa đặt trên đế sạc nghiêng (`OBJ_05` tại `(1,50; 0,74; 1,60)`)**.

### So sánh 2 trạng thái của Phòng làm việc nhà bà Margaret:

| Yếu tố | Trạng thái 1: Hiện tại sau vụ việc (`20:15` — Điều tra viên) | Trạng thái 2: Tái dựng (`19:12`–`19:14` — Vai bà Margaret) |
| :--- | :--- | :--- |
| **Camera & Vai trò** | Đi bộ góc nhìn thứ nhất tự do (`WASD` + chuột) từ cửa Nam | Ngồi cố định trên ghế gỗ Windsor trước bàn sồi, đối diện màn hình 24" và sổ tay |
| **Ánh sáng & Tâm trạng** | Buổi tối tĩnh lặng, trầm lắng: đèn bàn chụp xanh + đèn cây + than ấm tương phản dịu với ánh mưa lạnh bên cửa sổ Bắc | Phòng đọc sách đầu tối ấm áp (`19:12`), điểm thêm quầng sáng lạnh-hổ phách từ màn hình khi khung cảnh báo bật lên; dịu ngay về ánh đèn bàn ấm áp khi bà Margaret đóng tab hoặc gọi Emily |
| **Xấp hóa đơn `48.500 USD` (`OBJ_02`)** | Nằm trong hồ sơ đối chiếu lúc `20:15` | Rời khỏi tiền cảnh (`19:12` là trước khi phát sinh giao dịch; thanh lưu ý luôn nhắc hồ sơ gốc vẫn ghi khoản mất `48.500 USD`) |
| **Màn hình All-in-One 24" (`OBJ_04`)** | Quầng sáng giao diện máy tính đa cửa sổ (không chữ 3D) | Hình khối trang báo (`19:12`), bật khung cảnh báo nổi bật (`19:13`–`19:14`), dịu sang sắc xanh trang hỗ trợ nếu đóng tab |
| **Sổ tay giáo viên (`OBJ_01`)** | Mở ở trang cuối có dòng mực `"Daniel — Westbridge Support"` | Mở sẵn cạnh tay trước cuộc gọi `19:14` |
| **Điện thoại thông minh (`OBJ_05`)** | Đặt mở sẵn trên đế sạc (`20:15`) | Trong tầm tay để chọn gọi Emily hoặc số trên cảnh báo |

---

## 6. CHI TIẾT 6 ĐIỂM TƯƠNG TÁC & 6 CHỨNG CỨ (`E1`–`E6`)

Mọi trang trình duyệt nội bộ, trình xem nhật ký và công cụ tra cứu trên `OBJ_04` đều hiển thị rõ huy hiệu **`Tư liệu mô phỏng`**. Các chi tiết đời sống (`OBJ_03` ảnh gia đình & kỷ niệm chương, ứng dụng ghi chú bài giảng/nháp thư trên máy tính, các ứng dụng phụ trên điện thoại) giúp căn phòng chân thực và **không bao giờ** chặn tiến độ mở màn.

### 1. `OBJ_01` — Bàn gỗ sồi phía Bắc (Bên trái): Sổ kế hoạch lò xo của giáo viên
- **Hành động:** Nhấn `E` (`Mở sổ ghi chép`) để xem cận cảnh cuốn sổ lò xo mở phẳng.
- **Nội dung:**
  - Nét chữ giáo viên nắn nót của bà Margaret: phía trên là lịch trực thư viện thiện nguyện và lời nhắc gọi Emily cuối tuần; dưới cùng **trang cuối** là dòng mực viết tối nay:
    - **`Daniel — Westbridge Support`**
    - Ghi chú lề: `+1 (800) 555-0194 — gọi về cảnh báo bảo mật máy tính`
  - **Thao tác nghiệp vụ:** Bấm **`Ghi nhận dòng "Daniel — Westbridge Support"`** (`CHECK_NOTEBOOK_ENTRY` -> đặt `notebookChecked = true`).
- **Luật đối chiếu hai chiều mở khóa `E3`:**
  - Chỉ xem `OBJ_01` sẽ ghi dấu `notebookChecked` và chuyển gợi ý HUD sang *Match Call* để nhắc đối chiếu với điện thoại (`OBJ_05`).
  - Khi người chơi hoàn tất **cả hai** thao tác ở `OBJ_01` (`CHECK_NOTEBOOK_ENTRY`) và `OBJ_05` (`CHECK_OUTGOING_CALL`) — **theo bất kỳ thứ tự nào** — hệ thống mở khóa **`E3`**:
    - **`E3 · Sổ ghi chép và lịch sử điện thoại`:** *Khớp dòng "Daniel" với bản ghi cuộc gọi đi lúc 19:14 cho thấy chính Margaret đã gọi số hiện trên trang. "Daniel" là tên người đó tự xưng.*

### 2. `OBJ_02` — Tủ gỗ gụ góc Tây Bắc: Bìa xếp Hóa đơn & Sao kê đã che thông tin
- **Hành động:** Nhấn `E` (`Đối chiếu giấy tờ`) để mở bìa hồ sơ giấy.
- **Nội dung:**
  - Hai tờ hóa đơn in tiêu đề `"Westbridge Support — Priority Security & Vault Protection"` đặt cạnh **bản sao kê ngân hàng đã che thông tin nhạy cảm** (`****-4819`), ghi nhận tổng thiệt hại **`48.500 USD`**.
  - Nhận xét nghiệp vụ: *Bất kỳ ai tạo file hóa đơn cũng gõ được dòng chữ `"Westbridge Support"`; cái tên in trên giấy không tự xác thực ai lập hóa đơn hay họ ở đâu.*
  - **Thao tác nghiệp vụ:** Bấm **`Đối chiếu thời gian, số tiền và tên đơn vị`** (`INSPECT_INVOICES`).
- **Chứng cứ nhận được:**
  - **`E5 · Hóa đơn và sao kê đã che thông tin`:** *Tổng thiệt hại là 48.500 USD. Tên "Westbridge Support" in trên giấy không tự xác thực người lập hóa đơn.*

### 3. `OBJ_03` — Bệ lò sưởi gạch đỏ phía Đông: Khung ảnh mùa thu, Kỷ niệm chương hưu trí & Đồng hồ bệ
- **Hành động:** Nhấn `E` (`Xem ảnh`) để quan sát góc kỷ niệm trên bệ lò sưởi.
- **Nội dung:**
  - Bức tranh vector ấm áp vẽ hai mẹ con Margaret và Emily dưới hàng phong lá đỏ Ohio, đặt cạnh bảng gỗ đồng **`"34 Years — Maple Grove Elementary"`** và đồng hồ gỗ chỉ `20:15`.
  - Dòng chú thích nói rõ: *Ảnh chụp bà Margaret và con gái Emily tại Ohio. Đây là chi tiết đời sống trong phòng — bạn không cần lục tìm từng vật trang trí để đi tiếp.*
- **Chứng cứ nhận được:** **Không có** (không đổi trạng thái engine; Trợ lý `H` không bao giờ chỉ người chơi tới `OBJ_03`).

### 4. `OBJ_04` — Bàn gỗ sồi phía Bắc (Bên phải): Máy tính để bàn All-in-One 24" (Giao diện kiểu Windows 11)
- **Hành động:** Nhấn `E` (`Xem trình duyệt & nhật ký`) để mở màn hình máy tính đa ứng dụng.
- **Không gian Desktop:** Hình nền mùa thu ngoại ô Ohio, thanh tác vụ căn giữa kiểu Windows 11 hiện giờ `20:15`, **2 ứng dụng ngữ cảnh chỉ đọc** (*Ghi chú bài đọc Maple Grove* và *Thư nháp gửi Emily* — không mang `data-evidence`, không đổi trạng thái engine), cùng **4 ứng dụng/tab hồ sơ nghiệp vụ**, tất cả đều gắn nhãn **`Tư liệu mô phỏng`**:
  1. **Ứng dụng/Tab 1 — Trình duyệt: Trang báo *Ohio Daily Digest* & Trình soi mã nguồn HTML (`E1`):**
     - Thanh địa chỉ: `https://ohio-daily-digest.example/local-news` (`Tư liệu mô phỏng`).
     - Hiện bài tin địa phương buổi tối bị đè lên bởi khung hộp thoại giả dạng cảnh báo hệ thống: *"CẢNH BÁO BẢO MẬT NGHIÊM TRỌNG — Gọi Hỗ trợ ngay: +1 (800) 555-0194"*.
     - **Khung Soi Mã Nguồn HTML (Source Inspector):** Cho thấy cây DOM của trang web (`<article class="digest-story"> -> <div class="ad-slot-popup-frame" data-origin="third-party-embed">`), chứng minh khung "hỗ trợ" và số điện thoại nằm ngay trong nội dung trang web chứ không phải hệ điều hành.
     - Bấm **`Kiểm tra nguồn của khung cảnh báo trên tab`** (`INSPECT_SAVED_ALERT_TAB`) -> thu thập **`E1`**:
       - **`E1 · Tab trang báo đang đọc`:** *Khung "hỗ trợ" nằm bên trong nội dung một trang web; số điện thoại xuất hiện ngay trên khung đó.*
  2. **Ứng dụng/Tab 2 — Nhật ký Bảo mật Hệ thống & Cẩm nang Hỗ trợ Chính thức Mô phỏng (`E2`):**
     - Màn hình đối chiếu song song (`Tư liệu mô phỏng`):
       - **Bên trái (OS Event Viewer, `19:00`–`19:30`):** Không hề có cảnh báo bảo mật hệ thống nào được ghi nhận trong cùng khung giờ. *(Kèm lưu ý chuẩn mực: việc thiếu một dòng log đơn lẻ tự nó chưa chứng minh được tất cả.)*
       - **Bên phải (Trang Hỗ trợ Chính thức Mô phỏng đã đánh dấu, `https://support-docs.system-help.example/alerts`):** Giải thích rõ cảnh báo kỹ thuật thật của hệ điều hành không khóa tab trình duyệt và không yêu cầu gọi số điện thoại hiện trong pop-up.
     - Bấm **`Đối chiếu nhật ký bảo mật với trang hướng dẫn chính thức`** (`COMPARE_SECURITY_AND_GUIDE`) -> thu thập **`E2`**:
       - **`E2 · Nhật ký bảo mật & trang hỗ trợ chính thức mô phỏng`:** *Không có cảnh báo hệ thống tương ứng trong cùng khung giờ; nguồn chính thức giải thích cảnh báo kỹ thuật thật không yêu cầu gọi số trong pop-up này. Việc thiếu log đơn lẻ chưa chứng minh được tất cả.*
  3. **Ứng dụng/Tab 3 (Nhật ký phiên) — Nhật ký Kiểm toán Phiên Hỗ trợ Từ xa (`E4`):**
     - Hiển thị tệp nhật ký phiên truy cập từ xa đã lưu (`Tư liệu mô phỏng`):
       - `Session ID: WB-8841-SIM | Phiên điều khiển từ xa bắt đầu lúc: 19:22:08 (19:22)` *(mốc giờ hư cấu phục vụ gameplay)*.
     - Bấm **`Ghi nhận mốc phiên hỗ trợ lúc 19:22`** (`INSPECT_SESSION_LOG`) -> thu thập **`E4`**:
       - **`E4 · Nhật ký phiên hỗ trợ từ xa`:** *Phiên truy cập từ xa ghi trong hồ sơ bắt đầu lúc 19:22 — sau cuộc gọi đi lúc 19:14.*
  4. **Ứng dụng/Tab 4 — Tra cứu Công khai Mô phỏng: Đối chiếu Nguồn Chung & Hồ sơ Doanh nghiệp (`E6`):**
     - Gồm **hai thao tác kiểm tra bắt buộc** (làm theo **thứ tự nào trước cũng được**; đều gắn nhãn `Tư liệu mô phỏng`):
       - **Thao tác A — Đối chiếu nguồn gốc hai bài báo (`TRACE_PUBLIC_ARTICLES`):** Đặt cạnh nhau *Bài viết 1* và *Bài viết 2* viết về một tổng đài lừa đảo hỗ trợ kỹ thuật tại Ấn Độ. Cả hai bài đều mở đầu bằng cụm **`“Theo thông báo…”`**, cho thấy Bài 2 chỉ dẫn lại đúng một thông cáo duy nhất chứ không phải xác nhận độc lập — và không có chi tiết nào nối tổng đài đó với cuộc gọi `19:14` của Margaret.
       - **Thao tác B — Tra cứu doanh nghiệp trùng tên (`CHECK_SAME_NAME_BUSINESS`):** Kết quả đăng ký kinh doanh có tên `"Westbridge Support"` không trùng số điện thoại, không khớp địa chỉ thanh toán và hoàn toàn thiếu dấu nối với hóa đơn `48.500 USD`.
     - Hoàn tất cả hai thao tác sẽ mở khóa **`E6`**:
       - **`E6 · Kết quả tra cứu công khai mô phỏng`:** *Hai bài viết cùng dẫn lại một thông báo về tổng đài tại Ấn Độ. Kết quả doanh nghiệp trùng tên thiếu dấu nối với hóa đơn. Chưa xác định được người gọi hay vị trí của họ.*

### 5. `OBJ_05` — Đế sạc bàn trà góc Đông Nam: Điện thoại thông minh của Margaret (Giao diện dọc 5 ứng dụng)
- **Hành động:** Nhấn `E` (`Kiểm tra nhật ký cuộc gọi`) để cầm chiếc điện thoại đang mở sẵn (**không khóa mã PIN** — bà Margaret đã đồng ý mở hồ sơ).
- **Khung điện thoại dọc:** Tai thỏ + thanh trạng thái (`20:15`, sóng, pin), màn hình chính & thanh dock gồm **5 ứng dụng**:
  1. **Nhật ký cuộc gọi / Gần đây (Ứng dụng nghiệp vụ):**
     - Nổi bật bản ghi **`19:14` — `Cuộc gọi đi`** tới số **`+1 (800) 555-0194`** (*số hiện trên khung cảnh báo web*), thời lượng **`26m 18s`**, phía trên là cuộc gọi sau đó cho `Emily (Con gái)` (`19:48`) và `Bộ phận chống gian lận Ngân hàng Hạt` (`19:56`).
     - Bấm **`Đối chiếu bản ghi cuộc gọi đi lúc 19:14`** (`CHECK_OUTGOING_CALL` -> `callLogChecked = true`), kết hợp với `OBJ_01` theo thứ tự bất kỳ để mở khóa **`E3`**.
  2. **Danh bạ (Ngữ cảnh chỉ đọc):** `Emily (Con gái — Yêu thích)`, `Ngân hàng Hạt — Báo mất thẻ/lừa đảo`, `Văn phòng Tiểu học Maple Grove`.
  3. **Tin nhắn (Ngữ cảnh chỉ đọc):** Đoạn tin nhắn ấm áp của Emily (*"Mẹ đừng bấm thêm gì trên máy nhé, con đang lái xe qua ngay, hai mẹ con mình cùng gọi ngân hàng."*).
  4. **Ảnh (Ngữ cảnh chỉ đọc):** Bức ảnh vector mùa thu Ohio của hai mẹ con đồng bộ với khung ảnh trên lò sưởi.
  5. **Ghi chú (Ngữ cảnh chỉ đọc):** Ghi chú câu lạc bộ đọc sách và lịch mượn sách thiếu nhi — không giấu mật khẩu hay bẫy đánh lạc hướng.

### 6. `OBJ_06` — Tường kệ sách phía Tây (hoặc phím tắt `Q`): Bảng bần Chứng cứ & Nhận định (`ACT2`)
- **Hành động:** Nhấn `E` (`Mở bảng chứng cứ`) hoặc phím `Q` bất kỳ lúc nào trong `ACT1` để đánh giá `H1`–`H3`.

---

## 7. LOGIC BẢNG NHẬN ĐỊNH 3 PHÁN QUYẾT, THỨ TỰ THỜI GIAN & TRỢ LÝ (`ACT2`)

Khác với cách ghép cụm thẻ của Hồ sơ #01, Hồ sơ #02 sử dụng **Bảng bần 3 Phán Quyết** với sợi len SVG nối giữa các thẻ chứng cứ (`E1`–`E6`) và ba nhận định (`H1`–`H3`). Ở mỗi nhận định, người chơi chọn các thẻ chứng cứ liên quan, chọn một trong ba phán quyết (**`Bác bỏ`**, **`Có căn cứ`**, hoặc **`Chưa đủ căn cứ`**), và riêng với `H2` thì xếp hai mốc giờ theo thứ tự **`Trước (19:14)` -> `Sau (19:22)`**.

| Mã nhận định | Nội dung trên bảng | Phán quyết đúng | Thao tác cần làm & Tóm tắt mở khóa |
| :--- | :--- | :--- | :--- |
| **`H1`** | *“Đây là cảnh báo chính thức do hệ thống bảo mật gửi.”* | **`Bác bỏ`** (`REFUTED`) | Nối **`E1` + `E2`**. *Tóm tắt:* Khung cảnh báo nằm trong nội dung trang báo web (`E1`), trong khi nhật ký hệ thống không ghi nhận cảnh báo và trang hướng dẫn chính thức xác nhận cảnh báo thật không yêu cầu gọi số trong pop-up (`E2`). |
| **`H2`** | *“Phiên hỗ trợ ghi trong hồ sơ bắt đầu sau cuộc gọi của Margaret.”* | **`Có căn cứ`** (`SUPPORTED`) | Nối **`E3` + `E4`** VÀ xếp thứ tự **`E3` (cuộc gọi `19:14`) -> `E4` (phiên hỗ trợ `19:22`)**. *(Xếp ngược `E4 -> E3` không giải được `H2` và báo phản hồi `'WRONG_ORDER'`.)* *Tóm tắt:* Bản ghi cuộc gọi đi lúc `19:14` (`E3`) diễn ra trước mốc bắt đầu phiên hỗ trợ từ xa lúc `19:22` (`E4`). |
| **`H3`** | *“Daniel chính là người thuộc tổng đài nêu trong bài báo và đang ở Ấn Độ.”* | **`Chưa đủ căn cứ`** (`INSUFFICIENT`) | Nối **`E5` + `E6`**. *Tóm tắt:* Hai bài báo thực chất dẫn chung một thông báo (`E6`) và cái tên `"Westbridge Support"` trên hóa đơn (`E5`) chưa xác thực danh tính hay vị trí của người gọi. |

### Hộp nhắc nhầm lẫn “Hai bài báo = Hai nguồn” (`H3` + `SUPPORTED`):
- **Điều kiện kích hoạt:** Nếu người chơi chấm **`H3`** là **`Có căn cứ`** (`SUPPORTED` — đếm hai bài dẫn lại cùng thông cáo như hai xác nhận độc lập), hệ thống **không bao giờ làm mất chứng cứ đã nhặt hay nhận định đã giải**.
- **Phản hồi:** Hiện hộp cảnh báo làm nổi bật cụm **`“Theo thông báo…”`**, giải thích việc hai tờ báo cùng trích lại một thông cáo gốc chỉ tính là một nguồn tin chưa nối được với hóa đơn — kèm hai nút **`Quay lại hồ sơ`** (trở về `ACT1`) và **`Đóng` / Chọn lại phán quyết** ngay trên bảng.

### Dòng thời gian 5 bước & Mở khóa Tái dựng:
- Ba nhận định giải được theo **mọi thứ tự hoán vị**.
- Khi cả `H1`, `H2`, `H3` đều đã giải xong, bảng giữ nguyên ở `ACT2`, mở ra **Dòng thời gian 5 bước**:
  1. *Cảnh báo web:* Khung cảnh báo giả xuất hiện ngay trong bài báo đang đọc.
  2. *Margaret gọi (`19:14`):* Cuộc gọi đi tới số điện thoại ghi trên khung cảnh báo.
  3. *Phiên hỗ trợ (`19:22`):* Phiên điều khiển từ xa bắt đầu sau cuộc gọi.
  4. *Các giao dịch:* Phát sinh các khoản chuyển tiền kèm hóa đơn ghi `"Westbridge Support"`.
  5. *Phát hiện thiệt hại:* Tổng số tiền thiệt hại ghi nhận là `48.500 USD`.
- Ngay bên dưới, nút **`Tái dựng`** sáng lên cùng lời dẫn: *"Ba nhận định đã được đối chiếu đầy đủ. Hãy quay lại thời điểm trước 19:14 để tái dựng lựa chọn của bà Margaret."*

### Hệ thống Trợ lý tất định (`H`):
- Khi chưa thu thập đủ 6 chứng cứ: chỉ hướng tới vật thể đầu tiên theo thứ tự `OBJ_01`, `OBJ_02`, `OBJ_04`, `OBJ_05` còn thao tác chưa hoàn tất (không bao giờ chỉ `OBJ_03`).
- Khi đã đủ 6 chứng cứ và còn nhận định chưa giải:
  - Dưới 2 lần thử sai: đặt câu hỏi gợi mở cho nhận định chưa giải đầu tiên (`H1` -> `H2` -> `H3`).
  - Từ 2 lần thử sai trở lên: tô sáng bộ thẻ chứng cứ tương ứng (`E1+E2`, `E3+E4`, hoặc `E5+E6`) kèm gợi ý phán quyết/thứ tự cần đối chiếu.
- Khi đã giải đủ 3 nhận định và chưa tái dựng: tô sáng nút **`Tái dựng`**. Dùng gợi ý không bị trừ bất kỳ quyền lợi nào.

---

## 8. TÍN HIỆU CHÚ Ý TINH TẾ & TÙY CHỌN GIẢM HIỆU ỨNG (KHÔNG KINH DỊ)

Hồ sơ #02 chủ đích loại bỏ hoàn toàn yếu tố hù dọa để giữ sự tôn trọng với nhân vật người cao tuổi và sự tỉnh táo khi phân tích chứng cứ.

| Thời điểm | Hiệu ứng Hình ảnh / Phòng 3D | Hiệu ứng Âm thanh | Khi bật `Giảm hiệu ứng: BẬT` |
| :--- | :--- | :--- | :--- |
| **Vào phòng `CASE_BRIEFING -> ACT1`** | Mờ dần êm ái; bước camera ngắn từ cửa Nam (`x = -0,95; z = 3,25`) tới điểm đứng (`x = -0,95; z = 2,40`); đèn bàn xanh ấm và đốm than hồng dịu | Tiếng mưa thu gõ nhẹ ngoài cửa sổ lồi phía Bắc | Độ sáng ổn định ngay lập tức; tắt nhịp nhấp nháy của huy hiệu thông báo |
| **Mở `OBJ_04` / `OBJ_05` (`ACT1`)** | Quầng sáng màn hình nhẹ trên mặt bàn gỗ sồi; cửa sổ 2D sắc nét gắn huy hiệu `Tư liệu mô phỏng` | Âm nền phòng đọc sách yên tĩnh | Huy hiệu tĩnh (`data-pulse="off"`), bỏ chuyển động thừa |
| **Bấm `Tái dựng` (`ACT2 -> ACT3`, `19:12`)** | Xấp biên nhận `48.500 USD` biến khỏi tiền cảnh; camera ngồi vào ghế trước bàn; đồng hồ lùi `20:15 -> 19:12`; viền chú ý lạnh-hổ phách nhẹ quanh khung cảnh báo (`attentionActive = true`) | Tiếng chuông đồng hồ khẽ lắng + tiếng mưa thu | Chuyển sắc mượt không giật (`>= 0,5 s` hoặc sắc thái tĩnh), hoàn toàn không chớp nháy |
| **Rời khỏi tab cảnh báo (`BOOKMARKED_SUPPORT` hoặc `CALL_EMILY` lúc `19:14`)** | `attentionActive` chuyển ngay về `false`: viền cảnh báo và ánh gắt từ màn hình 3D dịu xuống, trả lại quầng đèn bàn ấm áp | Tắt âm căng nhẹ của cảnh báo, chỉ còn tiếng phòng êm dịu | Viền tĩnh dịu ngay lập tức, ánh sáng phòng ấm ổn định |

---

## 9. ACT 3: TÁI DỰNG TRONG VAI BÀ MARGARET (`19:12`–`19:14`)

Bấm **`Tái dựng`** đưa người chơi ngồi vào chiếc ghế gỗ Windsor trước bàn làm việc của bà Margaret ngay trước cuộc gọi `19:14`. Xuyên suốt `ACT3`, màn hình luôn gắn thanh lưu ý lịch sử:
> *“Bạn đang thử một lựa chọn khác tại cùng thời điểm. Hồ sơ gốc vẫn ghi khoản mất 48.500 USD.”*

### Diễn biến do người chơi chủ động bấm tiếp (Không đếm ngược, Không tự chạy):
1. **`BEAT_1` (`19:12`):**
   - Biên nhận `48.500 USD` rời khỏi tiền cảnh. Bà Margaret đang đọc trang báo buổi tối trên *Ohio Daily Digest* thì khung cảnh báo bảo mật bất ngờ hiện lên ngay trong trang, thúc giục gọi hỗ trợ.
   - Người chơi bấm **`Tiếp tục`** (`ADVANCE_CASE02_ACT3`).
2. **`BEAT_2` (`19:13`):**
   - Trước mặt Margaret hiện ra ba hướng kiểm tra: số điện thoại ngay trên khung cảnh báo (`+1 (800) 555-0194`), trang hỗ trợ chính thức bà vẫn đánh dấu sẵn trên trình duyệt, và danh bạ của con gái Emily trong điện thoại.
   - Người chơi bấm **`Tiếp tục`** (`ADVANCE_CASE02_ACT3`).
3. **`DECISION` (`19:14` — Không có đồng hồ đếm ngược):**
   - Câu hỏi: *“19:14 — Margaret sẽ làm gì tiếp theo?”*
   - Game đứng chờ cho tới khi người chơi chủ động chọn **1 trong 3 hành động kiểm chứng** (`CHOOSE_CASE02_POV`). Mỗi nhánh **chỉ mô phỏng bước kiểm chứng kế tiếp**, không phán đoán một cú bấm chắc chắn làm mất hay lấy lại được tiền, và dừng lại trước khi chia sẻ quyền điều khiển máy:

| Mã lựa chọn | Hành động lúc `19:14` | Phản hồi tại chỗ (`OUTCOME`) | Một câu giải thích & Trạng thái chú ý |
| :--- | :--- | :--- | :--- |
| **`CALL_POPUP`** | **Bấm gọi theo số trên cảnh báo** | Hiện cuộc gọi mô phỏng, tên hiển thị `"Daniel"`. Cảnh dừng ở thời điểm trước khi chia sẻ quyền truy cập. | *“Người trả lời biết nội dung cảnh báo. Cả số điện thoại lẫn lời giới thiệu đều đến từ cùng một nguồn.”* (`attentionActive` giữ `true`) |
| **`BOOKMARKED_SUPPORT`** | **Đóng tab rồi tự mở trang hỗ trợ đã đánh dấu** | Cảnh báo biến mất cùng tab trình duyệt; mở được trang hỗ trợ chính thức mô phỏng để đối chiếu. | *“Margaret đã đổi nguồn kiểm tra. Một trang web có thể vẽ khung cảnh báo giống hệt giao diện máy tính.”* (`attentionActive` dịu về `false`) |
| **`CALL_EMILY`** | **Tạm dừng và gọi Emily qua danh bạ** | Emily hỏi: *“Mẹ thấy số này ở đâu? Mình cùng mở trang hỗ trợ mẹ vẫn dùng nhé.”* | *“Cuộc gọi này cho Margaret thời gian và một cách kiểm tra khác. Việc có người nghe máy chưa tự xác thực lời cảnh báo.”* (`attentionActive` dịu về `false`) |

- Bấm **`Mở sổ tổng kết (The Notebook)`** (`PROCEED_TO_CASE02_DEBRIEF`) chuyển từ `OUTCOME` sang `ACT4` và ghi nhận `case02Finished = true` cho phiên hiện tại.

---

## 10. ACT 4: TỔNG KẾT *THE NOTEBOOK* & GIÁ TRỊ THỰC TẾ

`ACT4` mở ra trang cuối **Cuốn sổ lò xo của bà Margaret**:

1. **Dòng ghi chú danh tính chưa xác minh:**
   - Ngay bên dưới dòng chữ tay **`Daniel — Westbridge Support`**, điều tra viên viết thêm:
     > **`Tên được cung cấp trong cuộc gọi. Danh tính chưa xác minh.`**
2. **Lời thoại hai mẹ con (Không đổ lỗi):**
   - **Margaret:** *“Mẹ tưởng mình phải tự xử lý được.”*
   - **Emily:** *“Mẹ gọi con là được rồi. Mình xem từng việc một nhé.”*
3. **Ba dòng tổng kết chuẩn xác từ hồ sơ:**
   - **Điều đã xảy ra:** Một khung cảnh báo giả trong trang báo đã dẫn tới cuộc gọi đi lúc `19:14` của Margaret, kéo theo phiên truy cập từ xa lúc `19:22` và khoản thiệt hại `48.500 USD` trong hồ sơ gốc.
   - **Chứng cứ quyết định:** Đối chiếu tab web với nhật ký bảo mật và hướng dẫn chính thức giúp bác bỏ cảnh báo (`E1`, `E2`); nhật ký cuộc gọi `19:14` đứng trước phiên hỗ trợ `19:22` xác lập trình tự thời gian (`E3`, `E4`).
   - **Điều chưa thể kết luận:** Hai bài báo dẫn lại cùng một thông báo và một doanh nghiệp trùng tên không đủ xác thực danh tính hay vị trí của người tự xưng `"Daniel"` (`E5`, `E6`).
4. **Khung thử nghiệm *“Thử một lựa chọn khác tại cùng thời điểm”* (`19:14`):**
   - Cho phép người chơi bấm xem thử bước kiểm chứng kế tiếp của hai lựa chọn còn lại (`PREVIEW_CASE02_DEBRIEF_CHOICE`), không làm thay đổi lựa chọn chính `primaryPovChoice` đã ghi nhận, kèm dòng phân định rõ ràng:
     > *“Xem thử lựa chọn khác chỉ mô phỏng bước kiểm chứng kế tiếp tại thời điểm 19:14; hồ sơ gốc vẫn ghi khoản mất 48.500 USD và màn tổng kết không hứa hẹn thu hồi tiền.”*
5. **Nút tải Thẻ Quy Tắc PNG khổ dọc `1080×1920`:**
   - Thông điệp mang về: **`“Đóng cảnh báo. Tự tìm kênh hỗ trợ. Kiểm tra nguồn gốc trước khi tin hai lời kể.”`**
   - Xuất ảnh PNG trực tiếp trên trình duyệt (`family-rule-card-vi.png` / `family-rule-card-en.png`) gồm 3 quy tắc:
     1. *Đóng cảnh báo.*
     2. *Tự tìm kênh hỗ trợ.*
     3. *Kiểm tra nguồn gốc trước khi tin hai lời kể.*
6. **Nguồn giáo dục chính thống thực tế (Tách bạch hoàn toàn khỏi hồ sơ hư cấu Westbridge):**
   - [FTC — How To Spot, Avoid, and Report Tech Support Scams (Cách nhận biết, phòng tránh và báo cáo lừa đảo hỗ trợ kỹ thuật)](https://consumer.ftc.gov/articles/how-spot-avoid-and-report-tech-support-scams) (`target="_blank" rel="noopener noreferrer"`).
   - Kèm ghi chú hư cấu nêu rõ mọi nhân vật, cái tên `"Westbridge Support"`, số điện thoại `+1 (800) 555-0194`, các trang `.example` và mốc giờ đều là hư cấu; riêng liên kết hướng dẫn của Ủy ban Thương mại Liên bang Hoa Kỳ (FTC) là tài liệu giáo dục thật.

---

## 11. DATA SCHEMA CẤU TRÚC MẪU (JSON SKELETON CHO AGENTS)

Toàn bộ câu chữ hiển thị cho người chơi nằm trong `src/locales/case02.vi.ts` (từ bản tiếng Việt này) và `src/locales/case02.en.ts` (từ `case-02-the-other-end.md`). File `src/cases/case-02.ts` chỉ lưu các trường cấu trúc:

```json
{
  "caseId": "case_02",
  "devTitle": "Case #02: The Other End",
  "lossAmountUsd": 48500,
  "outgoingCallTime": "19:14",
  "remoteSessionTime": "19:22",
  "evidences": [
    { "id": "E1", "sourceObjects": ["OBJ_04"] },
    { "id": "E2", "sourceObjects": ["OBJ_04"] },
    { "id": "E3", "sourceObjects": ["OBJ_01", "OBJ_05"] },
    { "id": "E4", "sourceObjects": ["OBJ_04"] },
    { "id": "E5", "sourceObjects": ["OBJ_02"] },
    { "id": "E6", "sourceObjects": ["OBJ_04"] }
  ],
  "hypotheses": [
    {
      "id": "H1",
      "expectedVerdict": "REFUTED",
      "requiredEvidence": ["E1", "E2"],
      "requiresChronology": false
    },
    {
      "id": "H2",
      "expectedVerdict": "SUPPORTED",
      "requiredEvidence": ["E3", "E4"],
      "requiresChronology": true,
      "expectedChronology": ["E3", "E4"]
    },
    {
      "id": "H3",
      "expectedVerdict": "INSUFFICIENT",
      "requiredEvidence": ["E5", "E6"],
      "requiresChronology": false
    }
  ],
  "povChoices": [
    { "id": "CALL_POPUP", "easesAttention": false },
    { "id": "BOOKMARKED_SUPPORT", "easesAttention": true },
    { "id": "CALL_EMILY", "easesAttention": true }
  ],
  "ftcResourceUrl": "https://consumer.ftc.gov/articles/how-spot-avoid-and-report-tech-support-scams"
}
```
