# ĐẶC TẢ THIẾT KẾ GAME — HỒ SƠ #02: ĐẦU DÂY BÊN KIA (THE OTHER END) — ĐIỂM DỪNG CỦA BẰNG CHỨNG

> Bản kịch bản thiết kế tổng thể tiếng Việt của **Hồ sơ #02: Đầu dây bên kia** (`caseId: "case_02"`), nguồn câu chữ tiếng Việt chính thức trong game. Biên soạn trực tiếp từ đề cương gốc đã duyệt [`CASE_02_THE_OTHER_END.md`](CASE_02_THE_OTHER_END.md) (được giữ nguyên vẹn làm hồ sơ gốc) và song hành đối xứng 1–1 về cấu trúc, nhịp cảm xúc lẫn mã kỹ thuật với bản tiếng Anh [`case-02-the-other-end.md`](case-02-the-other-end.md).
>
> **Bộ Đặc tả Kỹ thuật Kiro Đồng hành:**
> - [`.kiro/specs/case-02-the-other-end/`](../../.kiro/specs/case-02-the-other-end/) — Bộ máy trạng thái TypeScript thuần, bộ xử lý bảng 3 phán quyết, dấu kiểm tra con (`Inspection_Marks`), bộ phát sự kiện rợn tâm lý, Đánh giá Nhận thức 4 Trụ cột, schema & đa ngôn ngữ.
> - [`.kiro/specs/case-02-investigation-study/`](../../.kiro/specs/case-02-investigation-study/) — Phòng đọc sách – tiếp khách kiến trúc Craftsman 3 phân khu `7,6 m × 8,4 m × 3,05 m`, Đèn bút đồng của Điều tra viên (`F`), 5 công cụ giám định số tương tác, giao diện 2D & sự kiện `C2_SCARE_01`–`C2_SCARE_05`.
> - [`.kiro/specs/case-02-rewind-and-notebook/`](../../.kiro/specs/case-02-rewind-and-notebook/) — Cú cắt điện tua ngược băng từ `C2_SCARE_06` (`20:45 -> 19:12`), POV 4 nhịp không đếm ngược của bà Margaret (`ACT3`), bộ tổng hợp âm thanh WebAudio thủ tục, và màn tổng kết *The Notebook* (`ACT4`) kèm Thẻ Quy Tắc lưu trữ.
> - [`.kiro/specs/case-02-environment-art/`](../../.kiro/specs/case-02-environment-art/) — Thư viện 18 chất liệu PBR thủ tục, đạo cụ 3D tham số hóa, 5 tranh minh họa vector SVG gốc và ngân sách hiệu năng WebGL 20 góc máy.

---

## 1. TỔNG QUAN DỰ ÁN & TRIẾT LÝ KINH DỊ TÂM LÝ XÂM NHẬP TỪ XA

- **Thể loại:** Game trinh thám góc nhìn thứ nhất 3D kết hợp **Kinh dị Tâm lý Xâm nhập Tổ ấm qua Điều khiển Từ xa** (*Remote-Access Home-Invasion Psychological Detective*) chạy trực tiếp trên trình duyệt máy tính, lồng ghép một căn phòng đọc sách Craftsman thập niên 1920 giàu chiều sâu không khí với 5 công cụ giám định hồ sơ số đa cửa sổ 2D.
- **Thời lượng chơi mục tiêu:** 5 – 7 phút trên desktop (`WASD` + chuột + phím tắt; không cần tài khoản, không có máy chủ phụ trợ, không gọi mạng lúc chơi trừ thao tác mở cẩm nang chính thức của FTC sang tab mới).
- **Lời hứa với người chơi:**
  - Trong vụ của cô Lan (*Hồ sơ #01: Đêm Xé Sổ*), bạn học cách nhận ra **cái bẫy thứ hai**.
  - Trong vụ của bà Margaret (*Hồ sơ #02: Đầu dây bên kia*), bạn học cách — và học đúng thời điểm — để nói **“đến đây thì bằng chứng dừng lại”** (*"this is where the evidence stops"*).
  - Người chơi chiến thắng khi chứng minh được nguồn gốc thực sự của khung cảnh báo giả (`E1`, `E2`), dựng lại chính xác trình tự nhân quả giữa cuộc gọi đi của bà Margaret (`19:14`) và phiên điều khiển máy từ xa (`19:22`, `E3`, `E4`), đồng thời chủ động giữ danh tính thật và vị trí của **“Daniel — Westbridge Support”** ở trạng thái **chưa xác minh (`Chưa đủ căn cứ`)** (`E5`, `E6`) thay vì suy diễn quá đà từ một thông cáo được đăng lại hay một doanh nghiệp trùng tên không có dấu nối.
- **Nhánh kinh dị tâm lý — *Xâm phạm chốn bình yên* nhưng tuyệt đối giữ trọn phẩm giá con người:**
  - Nỗi lạnh gáy của *Đầu dây bên kia* không đến từ quái vật hay máu me rẻ tiền, mà đến từ **cảm giác ngôi nhà bị xâm nhập vô hình ngay trước mắt chủ nhân**. Kẻ lạ mặt không hề cạy khóa cửa gỗ; hắn bước thẳng vào phòng đọc sách yên tĩnh của một cựu giáo viên qua một thẻ HTML `<div>` nhúng trong trang báo, một cái tên lịch sự trên đường dây miễn cước, và **Tấm Màn Che Riêng Tư** (*Privacy Curtain* — `[YOUR SCREEN IS TEMPORARILY HIDDEN FOR MAINTENANCE]`) biến chính màn hình trước mặt bà Margaret thành một tấm gương đen kịt trong lúc tệp lương hưu `Retirement_403b.pdf` bị lục mở và **48.500 USD** tiết kiệm cả đời bị chuyển đi ngay dưới tay bà.
  - Giữa đêm gió lốc tháng Mười Một gây sụt áp chập chờn trong **Phòng làm việc – tiếp khách Craftsman thập niên 1920 (Hiện trường `20:45`)**, từng chi tiết thị giác và thính giác đều khắc họa dư chấn xâm nhập ấy: cành phong trụi lá cào lên mái hiên ướt phía Bắc; trạm biến áp đầu đường phóng hồ quang xanh trắng lóe qua khung kính lồi kiểu thuộc địa (`C2_SCARE_04`); chiếc đèn bàn chụp thủy tinh xanh lục bảo sụt sáng theo nhịp yếu điện (`C2_SCARE_02`); chiếc **Đồng hồ Quả lắc gỗ óc chó thập niên 1920** tích tắc nặng nề nơi Tiền sảnh Tây Nam; những hạt bụi lơ lửng trôi trong luồng sáng tungsten ấm của **Đèn bút đồng Điều tra viên (`F`)**; và trên màn hình máy tính All-in-One 24 inch, **đèn LED xanh của webcam** chợt nháy đúp lạnh lẽo khi bóng con trỏ điều khiển từ xa giật nhẹ ngang mặt kính (`C2_SCARE_01`).
  - **Quy tắc bất di bất dịch về sự tôn trọng và nhân phẩm:** Sức ép tâm lý chỉ nhắm vào *hành vi xâm nhập số* và *bẫy nhận thức*, **không bao giờ** giễu cợt, hạ thấp hay hù dọa thô bạo một người lớn tuổi. Bà Margaret Wilson (67 tuổi, nghỉ hưu sau 34 năm dạy đọc hiểu tại trường Tiểu học Maple Grove) là người điềm đạm, ngăn nắp và có phương pháp: ngay khi phát hiện dấu hiệu bất thường, bà giữ nguyên mọi tab trình duyệt, nhật ký phiên máy, hóa đơn và dòng ghi tay để sự thật có thể được kiểm chứng. Những điểm tựa đời sống ấm áp — khung ảnh chụp cùng con gái Emily dưới tán phong thu, bảng kỷ niệm 34 năm đứng lớp, tách trà hoa cúc sứ trắng và cuốn sổ kế hoạch bài giảng lò xo — luôn vẹn nguyên sự trân trọng và **không bao giờ** bị biến thành chỗ giấu mật khẩu hay vật cản mở màn.
- **Cốt lõi Nhận thức 4 Trụ cột (`Case02PillarReview`):**
  1. **Kiểm chứng nguồn gốc cảnh báo (`originVerification`):** Soi lớp vỏ kỹ thuật chứa thông điệp thay vì tin vào giao diện bắt chước — phân biệt một hộp thoại HTML vẽ trong trang báo (`E1`) với nhật ký bảo mật hệ điều hành và tài liệu hướng dẫn chính thức (`E2`).
  2. **Tái lập trình tự nhân quả (`sequenceReconstruction`):** Neo chặt chuỗi nhân quả vào các mốc giờ độc lập — chứng minh cuộc gọi đi lúc `19:14` của Margaret (`E3`) diễn ra trước phiên truy cập từ xa lúc `19:22:08` (`E4`).
  3. **Độc lập nguồn tin (`sourceIndependence`):** Nhận diện hiệu ứng buồng vang một nguồn — thấy rõ hai bài báo cùng mở đầu nguyên văn bằng cụm **`“Theo thông báo…”`** (`E6`) thực chất chỉ dẫn lại **một** thông cáo duy nhất, và dòng chữ gõ trên hóa đơn PDF (`E5`) hay một công ty TNHH trùng tên đã giải thể không chứng minh được mối liên hệ nào với người gọi.
  4. **Điểm dừng của bằng chứng (`epistemicRestraint` — *“Đến đây thì bằng chứng dừng lại”*):** Kìm lại phản xạ muốn “chỉ mặt đặt tên” vượt quá hồ sơ của dòng game trinh thám; chấm `H3` là **`Chưa đủ căn cứ`** và biết dừng lại kiểm chứng độc lập ở thời khắc `19:14`.
- **Hàng rào Đạo đức, Không Định kiến & Tách bạch Hư cấu (`R12.5`):**
  - Chi tiết về tổng đài quốc tế chỉ xuất hiện như một giả thuyết tra cứu công khai mô phỏng (`E6` / `H3`) nhằm kiểm tra khả năng truy nguyên nguồn tin của người chơi.
  - **Tuyệt đối không** dùng băng ghi âm giọng nói, ngữ điệu vùng miền, quốc tịch hay ảnh chân dung làm bằng chứng định danh hoặc kết tội (`C2_SCARE_03` chỉ phát tạp âm đường dây chờ tĩnh lặng và 3 tiếng bíp ngắt kết nối chuẩn viễn thông Bắc Mỹ — hoàn toàn không có giọng người).
  - Mọi trang web nội bộ, trình xem nhật ký, bản phát lại gói tin và kết quả tra cứu đều gắn huy hiệu rõ nét **`Tư liệu mô phỏng`**. Mọi số điện thoại (`+1 (800) 555-0194`), tên miền `.example`, mã phiên (`WB-8841-SIM`) và hồ sơ `"Westbridge Support"` đều là chi tiết hư cấu chỉ tồn tại trong game.

---

## 2. KIẾN TRÚC LUỒNG GAME (MÁY TRẠNG THÁI 7 BƯỚC ĐỘC LẬP)

Trong mọi hồ sơ của Kiroween, người chơi luôn khám nghiệm hiện trường hậu quả đã lưu giữ trước (`20:45`), giải quyết bảng lập luận chứng cứ, rồi mới bước vào vị trí của người trong cuộc ở những phút tĩnh lặng ngay trước quyết định then chốt (`19:12`–`19:14`). Hồ sơ #02 vận hành trên bộ máy trạng thái TypeScript thuần hoàn toàn riêng biệt (`src/engine/case02/`) để trạng thái, manh mối, mã PIN `2009`, bẫy kép 20 triệu đồng hay công thức chấm 5 kỹ năng `scoreDelta` của Hồ sơ #01 không bao giờ rò rỉ sang Hồ sơ #02.

```text
[START_MENU] ──► [CASE_SELECT] ──► [CASE_BRIEFING (Tiếp nhận 20:45)]
                       ▲                         │
                       │                         ▼
                       │          ┌──► [ACT1_INVESTIGATION_3D (20:45)] ◄──┐
                       │          │              │  ▲                     │
                       │          │         Q / OBJ_06 / Esc              │
                       │          │              ▼  │                     │
                       │          │    [ACT2_HYPOTHESIS_BOARD (3 Phán quyết)]
                       │          │              │
                       │          │     Bấm "Tái dựng" (C2_SCARE_06: 20:45 -> 19:12)
                       │          │              ▼
                       │          │    [ACT3_MARGARET_POV (19:12 -> 19:13 -> 19:14 -> Hệ quả)]
                       │          │              │
                       │          │     Bấm "Mở sổ tổng kết (The Notebook)"
                       │          │              ▼
                       └──────────┴─── [ACT4_NOTEBOOK_DEBRIEF (Dòng ghi bút máy + 4 Trụ cột + FTC)]
```

1. **`START_MENU`:**
   - Khi khởi tạo phiên mới, ngôn ngữ mặc định là **Tiếng Anh (`EN`)**, kèm nút chuyển tức thời **`VI` / `EN`**, công tắc trợ năng **`Giảm hiệu ứng`** (`reduceEffects: false` mặc định) và nút **`Bắt đầu`**.
   - Cả hai tùy chọn `language` và `reduceEffects` đều có hiệu lực ngay lập tức trên toàn bộ lớp 3D lẫn 2D — kể cả khi bật giữa chừng trong Menu Tạm dừng — mà không làm mất tiến độ điều tra, đồng thời được giữ nguyên qua các lượt chơi lại trong phiên.
2. **`CASE_SELECT` (Bảng Danh mục Hồ sơ):**
   - **Hồ sơ #01 — Đêm Xé Sổ** (`case_01_dem_xe_so`: `UNLOCKED`).
   - **Hồ sơ #02 — Đầu dây bên kia** (`case_02`: `UNLOCKED` ngay từ đầu phiên trên nhánh Hồ sơ #02 để người chơi và giám khảo mở thẳng hồ sơ của bà Margaret).
   - **Hồ sơ #03 — Chuyến Xuồng Lúc 2 Giờ Sáng** (`case_03`: `LOCKED` lúc đầu; chuyển sang `COMING_SOON` ngay khi Hồ sơ #01 hoặc Hồ sơ #02 chạm tới `ACT4` trong phiên hiện tại, bấm vào hiện phiếu thông báo sắp ra mắt có thể đóng lại).
3. **`CASE_BRIEFING` (Màn Tiếp nhận Hồ sơ & Đồng thuận lúc `20:45`):**
   - Hiển thị thanh định hướng nghiệp vụ 3 bước, sơ đồ mặt bằng kiến trúc Craftsman **`OhioHouseMapArt`**, cùng thẻ sóng âm cuộc gọi tiếp nhận từ **bà Margaret Wilson (67 tuổi)** và con gái **Emily** trên nền tiếng mưa gió tháng Mười Một.
   - Xác nhận rõ bộ phận chống gian lận của Ngân hàng Hạt (County Bank) và cảnh sát địa phương đã tiếp nhận trình báo, đồng thời bà Margaret đồng ý để điều tra viên kiểm tra căn phòng và toàn bộ tệp hồ sơ giữ nguyên hiện trạng.
   - Bấm **`Mở hồ sơ & Bước vào phòng`** chuyển sang `ACT1`; bấm Quay lại trả về `CASE_SELECT`.
4. **`ACT1` (`ACT1_INVESTIGATION_3D` — Hiện trường Hậu quả lúc `20:45`):**
   - Góc nhìn thứ nhất tự do (`WASD` + xoay chuột + `F` Đèn bút đồng Điều tra viên) bên trong **Phòng làm việc – tiếp khách Craftsman 3 phân khu thập niên 1920 rộng `7,6 m × 8,4 m × 3,05 m`** lúc **`20:45`**.
   - Người chơi khảo sát 6 điểm tương tác vật lý (`OBJ_01`–`OBJ_06`) theo thứ tự bất kỳ, vận hành 5 công cụ giám định chuyên biệt trên bàn làm việc, tủ gỗ gụ, máy tính và điện thoại để thu thập **6 Thẻ Chứng Cứ (`E1`–`E6`)**, đồng thời trải qua 4 sự kiện rợn tâm lý xâm nhập số ngay trong phòng và trên màn hình (`C2_SCARE_01`–`C2_SCARE_04`).
5. **`ACT2` (`ACT2_HYPOTHESIS_BOARD` — Bảng Bần 3 Phán Quyết):**
   - Mở mượt mà bất cứ lúc nào từ `ACT1` qua phím `Q` hoặc tương tác (`E`) với bảng bần trên tường Tây (`OBJ_06`); đóng bảng (`Esc` hoặc `X`) trả người chơi về `ACT1` đúng tọa độ đứng và góc nhìn trước đó.
   - Người chơi đánh giá **3 Nhận Định (`H1`, `H2`, `H3`)** theo thứ tự bất kỳ bằng hệ **3 Phán Quyết Nhận Thức** (**`Bác bỏ`**, **`Có căn cứ`**, **`Chưa đủ căn cứ`**), xếp thứ tự hai mốc giờ ở `H2` (`19:14` trước `19:22`), và vượt qua bẫy tâm lý buồng vang một nguồn không phạt tiến độ ở `H3` (`C2_SCARE_05`).
   - Giải xong cả ba nhận định sẽ mở khóa **Dòng thời gian Tái lập 5 Bước** ngay trên bảng bần và làm sáng nút **`Tái dựng`**.
6. **`ACT3` (`ACT3_MARGARET_POV` — Tái dựng Ngồi tại Bàn, `19:12`–`19:14`):**
   - Bấm **`Tái dựng`** kích hoạt **`C2_SCARE_06`** (*Cắt điện & Tua ngược Băng từ*, đúng một lần mỗi lượt): đèn phòng phụt tắt ở mốc `20:45`, tiếng đầu đọc băng từ / ổ cứng tua ngược hòa cùng dư âm chuông báo bận quay ngược quả lắc Đồng hồ Quả lắc lẫn đồng hồ bàn về **`19:12`**, xấp biên nhận chuyển tiền `48.500 USD` tan khỏi tiền cảnh trong bóng tối, và camera lướt êm vào ghế ngồi trước bàn của bà Margaret (`SEATED_EYE_HEIGHT = 1,18 m`) mà **không hề khởi tạo lại WebGL Canvas**.
   - Diễn tiến qua **4 nhịp do người chơi chủ động bấm tiếp** (`BEAT_1` lúc `19:12`, `BEAT_2` lúc `19:13`, `BEAT_3 / DECISION` lúc `19:14`, và `BEAT_4 / OUTCOME`) **hoàn toàn không có đồng hồ đếm ngược**, có khóa chống bấm trượt từ nhịp trước (`Case02ChoiceGate`), và luôn ghim **thanh lưu ý hồ sơ lịch sử `48.500 USD`** xuyên suốt cả 4 nhịp.
7. **`ACT4` (`ACT4_NOTEBOOK_DEBRIEF` — *The Notebook*):**
   - Mở ra trang cuối cuốn sổ lò xo của bà Margaret ngay bên dưới dòng `"Daniel — Westbridge Support"`, nơi ngòi bút máy khắc dòng kết luận lưu trữ: **`“Tên được cung cấp trong cuộc gọi. Danh tính chưa xác minh.”`**
   - Hiển thị cuộc trò chuyện khép lại ấm áp của hai mẹ con, 3 dòng tổng kết nghiệp vụ, **Đánh giá Nhận thức 4 Trụ cột**, khung mô phỏng chỉ đọc **“Thử một lựa chọn khác tại thời điểm 19:14”**, liên kết chính thống đã xác minh của **Ủy ban Thương mại Liên bang Hoa Kỳ (FTC)**, và nút tải **Thẻ Quy Tắc PNG khổ dọc `1080×1920` phong cách Gỗ Óc Chó & Đồng Lưu Trữ**, cùng hai nút **`Chơi lại Hồ sơ #02`** (`CASE_BRIEFING`) và **`Về bảng hồ sơ`** (`CASE_SELECT`).

---

## 3. HỆ THỐNG HUD, ĐIỀU KHIỂN & ĐÈN BÚT ĐỒNG ĐIỀU TRA VIÊN (`F`) TRONG 3D

- **Di chuyển & Góc nhìn (`Case02PlayerRig`):**
  - `W A S D` di chuyển trên mặt phẳng ngang với vận tốc `2,0 m/s` (chuẩn hóa vector khi đi chéo), giới hạn va chạm bằng bán kính `PLAYER_RADIUS = 0,30 m` trước tường phòng và 10 khối AABB nội thất tách rời với hành lang đi lại rộng `>= 1,25 m`.
  - Xoay chuột qua cơ chế `Pointer Lock` của trình duyệt (`yawDeg = 180°` nhìn thẳng hướng Bắc `-Z`; giới hạn góc ngẩng/cúi `[-85°, +85°]`; tầm mắt đứng `EYE_HEIGHT = 1,60 m` trong `ACT1`, hạ mượt xuống tầm mắt ngồi `SEATED_EYE_HEIGHT = 1,18 m` trong `ACT3`).
- **Ngắm chọn Vật thể & Vòng đời Pointer Lock (`Case02Targeting`):**
  - Khi tâm ngắm hướng vào điểm tương tác trong bán kính tầm với `INTERACTION_RANGE = 2,0 m` (`INTERACTION_RADIUS = 0,40 m`) và không bị vật cản `CASE02_OCCLUDERS` che khuất, giữa màn hình hiện thanh nhãn sắc nét: `[Tên vật thể • E: Thao tác]`.
  - Nhấn `E` nhả Pointer Lock, dừng hẳn vận tốc nhân vật và mở giao diện giám định 2D tương ứng.
  - Đóng cửa sổ 2D cuối cùng bằng nút `X` trên màn hình sẽ xin lại Pointer Lock ngay trong cùng thao tác click chuột của người chơi; đóng bằng phím `Esc` (hoặc bấm `Tab` đóng Nhật ký) sẽ trở về Chế độ Phòng mà không cưỡng ép khóa chuột hệ điều hành, hiển thị nút **`Bấm để tiếp tục`** ở chính giữa cho tới khi người chơi chủ động bấm vào.
- **Đèn Bút Đồng của Điều tra viên (Phím `F` — `InvestigatorPenlightRig`):**
  - Nhấn phím `F` trong `ACT1` sẽ bật/tắt chiếc **Đèn bút đồng ánh vàng tungsten ấm** mang theo bên người (`case02PenlightState`, tách biệt hoàn toàn với `flashlightState` của Hồ sơ #01).
  - Giữa đêm sụt áp tháng Mười Một — khi căn phòng Craftsman chỉ được soi bằng từng quầng sáng cục bộ từ chiếc đèn bàn chụp xanh lục bảo, than hồng tàn dần nơi lò sưởi, đèn cây chao xếp ly và ánh mưa lạnh hắt qua khung kính lồi — luồng sáng bút đồng `F` giúp điều tra viên rọi rõ từng thớ gỗ óc chó sẫm, làm lộ ra `64` hạt bụi lơ lửng (`DustMotesInstanced`) trong không khí lạnh, và bắt ánh kim lấp lánh trên gáy lò xo sổ tay, quả tạ đồng hồ hay sợi len chùng trên bảng bần.
  - Khi bật `Giảm hiệu ứng: BẬT` hoặc đang mở menu tạm dừng (`pauseOpen: true`), các hạt bụi lơ lửng đứng yên hoàn toàn và đèn bút chuyển trạng thái êm tức thì, tuyệt đối không nhấp nháy.
- **HUD Nhiệm vụ & Câu hỏi mở Thích ứng ở Góc trên bên trái (`data-testid="hud-top-left"`):**
  - Ở Chế độ Đi lại trong Phòng 3D (`data-compact="false"`), hiển thị bảng tiêu đề hồ sơ mở rộng, sắc nét:
    - **Tiêu đề vụ án:** `HỒ SƠ #02: ĐẦU DÂY BÊN KIA`
    - **Địa điểm:** `Phòng làm việc Craftsman của bà Margaret — Maple Grove, Ohio`
    - **Bộ đếm chứng cứ:** `Chứng cứ thu thập: X/6`
    - **Chặng Nhiệm vụ & Câu hỏi mở Cập nhật Động:**
      - *Chặng 1 — Mới vào hiện trường (`Investigate`):* `"Khám nghiệm căn phòng và kiểm tra bộ hồ sơ đã lưu"` — *"Cảnh báo đến từ đâu? Cuộc gọi và phiên hỗ trợ xảy ra theo thứ tự nào? Điều gì vẫn chưa biết?"*
      - *Chặng 2 — Đã kiểm tra một nửa cặp gọi đi (`Match Call`, mới xong `OBJ_01` hoặc `OBJ_05`):* `"Đối chiếu dòng ghi trong sổ kế hoạch với lịch sử cuộc gọi trên điện thoại"` — *"Ai đã bấm gọi số gắn với 'Daniel — Westbridge Support' lúc 19:14, và cuộc gọi kéo dài bao lâu?"*
      - *Chặng 3 — Đang kiểm tra dở công cụ máy tính (mới xong 1/2 bước con của `E1`, `E2` hoặc `E6`):* `"Hoàn tất bước đối chiếu kép trên máy tính của bà Margaret"` — *"Nguồn độc lập hoặc dấu hiệu kỹ thuật thứ hai có xác nhận điều vừa phát hiện không?"*
      - *Chặng 4 — Đã thu thập đủ hồ sơ (`Deduce`, `6/6` Thẻ Chứng Cứ):* `"Mở bảng bần trên tường Tây (Q) để phán quyết cả ba nhận định"` — *"Nhận định nào bị bác bỏ, nhận định nào có căn cứ thời gian, và bằng chứng dừng lại ở đâu?"*
      - *Chặng 5 — Đã giải xong bảng (`Reconstruct`, xong `H1`–`H3`):* `"Đọc lại chuỗi nhân quả 5 bước trên bảng bần và bấm Tái dựng"` — *"Lúc 19:12, ngay trước khi bấm gọi số máy đó, bà Margaret đã nhìn thấy gì?"*
      - *Chặng 6 — Hồi ức trước cuộc gọi (`Flashback`, `ACT3` `19:12`–`19:13`):* `"Ngồi tại ghế của bà Margaret trước cuộc gọi 19:14"` — *"Bên cạnh khung cảnh báo chói gắt trên trình duyệt, những kênh kiểm chứng tĩnh lặng nào đang ở ngay tầm tay?"*
      - *Chặng 7 — Thời khắc kiểm chứng (`Decision`, `ACT3` `19:14` & `Outcome`):* `"Thử một bước kiểm chứng lúc 19:14"` — *"Bà Margaret sẽ kiểm tra qua nguồn nào tiếp theo?"*
  - Bất cứ khi nào mở giao diện 2D trong `ACT1` hoặc mở bảng bần `ACT2`, HUD góc trái tự động thu gọn về **`data-compact="true"`**, chỉ giữ thanh tiêu đề mảnh và bộ đếm `X/6` để không bao giờ che khuất tài liệu giám định.
- **HUD Đồng hồ & Tạm dừng Góc trên bên phải:**
  - Hiển thị đồng hồ hiện trường (**`20:45`** suốt `ACT1`/`ACT2`; tua ngược nhanh trong `C2_SCARE_06` về **`19:12`** -> **`19:13`** -> **`19:14`** ở `ACT3`) cạnh nút Tạm dừng (`II`), nơi mở Menu Tạm dừng (`VI` / `EN`, `Giảm hiệu ứng`, `Chơi lại vụ này` có hộp thoại xác nhận xóa tiến độ lượt, và `Tiếp tục`).
- **Thanh HUD Phía dưới:**
  - **Góc dưới bên trái (Chỉ dẫn điều khiển):** `WASD Di chuyển · Chuột Quan sát · E Kiểm tra · F Đèn bút: BẬT/TẮT` (ẩn đi khi ngồi cố định ở `ACT3`).
  - **Chính giữa bên dưới (Phím tắt hồ sơ):** `Tab: Nhật ký Hồ sơ (E1–E6)` | `Q: Bảng bần (H1–H3)` | `H: Trợ lý`.

---

## 4. KỊCH BẢN MỞ ĐẦU (CASE BRIEFING — TIẾP NHẬN HỒ SƠ ĐÊM GIÓ LỐC `20:45`)

- **Bối cảnh câu chuyện (`20:45`):**
  - Bên ngoài thị trấn ngoại ô Maple Grove, bang Ohio, cơn gió lốc cuối tháng Mười Một quất mưa lạnh ngang qua những vòm phong đường trụi lá, khiến lưới điện khu dân cư thỉnh thoảng sụt áp chập chờn.
  - Chín mươi phút trước, **bà Margaret Wilson (67 tuổi)** — cựu giáo viên dạy đọc bậc tiểu học sống một mình trong ngôi nhà gỗ cổ điển ấm cúng — đang đọc tin tức cộng đồng buổi tối thì một màn hình khóa bảo mật đỏ thẫm bung lên giữa trình duyệt. Tới `19:40`, sau cuộc điện thoại dài **`26m 18s`** và phiên điều khiển từ xa lúc **`19:22:08`** bị che kín dưới màn hình bảo trì đen đặc, **48.500 USD** tiền tiết kiệm hưu trí của bà đã bị chuyển đi qua hai lệnh liên tiếp (`24.000 USD` lúc `19:31` và `24.500 USD` lúc `19:39`).
  - Đúng `19:52`, tin nhắn SMS cảnh báo giao dịch bất thường tự động của Ngân hàng Hạt (County Bank) gửi tới điện thoại giúp bà Margaret bừng tỉnh. Bà lập tức gọi con gái **Emily** lúc `19:58`. Hai mẹ con đã gọi bàn trực chống gian lận của Ngân hàng Hạt (`20:04`) cùng cảnh sát địa phương để phong tỏa các tài khoản còn lại, đồng thời giữ nguyên hiện trường bàn làm việc để điều tra viên số độc lập làm rõ đầu đuôi.
- **Màn hình Tiếp nhận Cuộc gọi (`Case02Briefing` — Giao diện Gỗ Óc Chó Tối & Sóng âm Hổ phách):**
  - Hiển thị sơ đồ mặt bằng lưu trữ **`OhioHouseMapArt`** của căn phòng 3 phân khu, âm nền mưa thu và gió rít trầm ngoài hiên, cùng cuộc trao đổi tiếp nhận điềm tĩnh, tự trọng:
  - **Thông tin đầu dây:** **Margaret Wilson (67 tuổi, Giáo viên nghỉ hưu — Maple Grove, Ohio)** · *Con gái Emily Wilson cùng tham gia cuộc gọi*.
  - **Lời thoại tiếp nhận:**
    > **Margaret:** *“Mẹ lưu lại tất cả. Con xem giúp mẹ chuyện bắt đầu từ đâu được không?”*
    >
    > **Emily:** *“Hai mẹ con tôi đã trình báo bộ phận chống gian lận của Ngân hàng Hạt và cảnh sát địa phương rồi. Mẹ tôi chưa đóng bất kỳ tab trình duyệt nào, cũng không xóa một dòng nhật ký nào trên máy. Ngay cạnh máy tính là cuốn sổ kế hoạch giáo viên mở sẵn — ở trang cuối mẹ có ghi dòng chữ ‘Daniel — Westbridge Support’, đặt sát bên chứng từ chuyển khoản tổng cộng 48.500 USD. Với sự đồng ý của mẹ, mời anh/chị vào xem toàn bộ hồ sơ đã lưu.”*
  - **Thanh Ghi nhận Đồng thuận & Ba Câu hỏi Trọng tâm:**
    > *“Đã ghi nhận sự đồng ý của chủ nhà — Mã hồ sơ `case_02`. Ba câu hỏi cần làm sáng tỏ: Cảnh báo đến từ đâu? Cuộc gọi và phiên hỗ trợ xảy ra theo thứ tự nào? Và đến đâu thì bằng chứng kiểm chứng được dừng lại?”*
- **Chuyển cảnh vào Hiện trường (`CASE_BRIEFING -> ACT1`):**
  - Bấm **`Mở hồ sơ & Bước vào phòng`** làm màn hình tối dần; tiếng chốt khóa đồng mở cạch nơi Tiền sảnh Tây Nam, tiếng mưa tháng Mười Một quất lên ô kính lồi phía Bắc, nhịp tích tắc trầm của chiếc Đồng hồ Quả lắc 1920 vang lên trong bóng tối dìu dịu, và góc nhìn điều tra viên bước nhẹ từ ngưỡng cửa (`x = -1,10; z = 3,75; pitch = -18°`) tới `CASE02_SPAWN_POINT` (`x = -1,10; y = 1,60; z = 2,75; yaw = 180°; pitch = -22°`), hướng thẳng qua tấm thảm dệt Kashan về phía quầng sáng xanh lục bảo trên bàn gỗ sồi và màn hình 24 inch đang sáng lạnh.

---

## 5. THIẾT KẾ PHÒNG 3D: PHÒNG ĐỌC SÁCH – TIẾP KHÁCH CRAFTSMAN THẬP NIÊN 1920 (`7,6 m × 8,4 m × 3,05 m`)

Hồ sơ #02 kiến tạo mới hoàn toàn **Phòng làm việc – tiếp khách Craftsman 3 phân khu thập niên 1920 tại ngoại ô Ohio (`MargaretStudyRoom`)** có kích thước **`7,6 m × 8,4 m × 3,05 m`** (`x ∈ [-3,80; 3,80]`, `z ∈ [-4,20; 4,20]`, trần cao `3,05 m`), phủ 18 bản đồ chất liệu PBR `THREE.DataTexture` sinh thủ tục tất định (không dùng `CanvasTexture`, không in chữ hay chữ số lên bề mặt 3D, giới hạn nghiêm ngặt `<= 4` `PointLight` + `1` `AmbientLight` + đèn bút được kiểm soát ngân sách shader).

### 5.1 Sơ đồ Không gian & Ba Phân khu Khí quyển

```text
                        BẮC (z = -4,20; yaw = 180°)
        ┌───────────────────┬───────────────────┬───────────────────┐
        │ Tủ gỗ gụ Tây Bắc  │  Hốc Cửa Sổ Lồi   │  Góc giấy dán tường│
        │ [OBJ_02: Bàn soi  │  Bão Bắc 3 Ô Kính │  ẩm vệt mưa Đông  │
        │  48.500 USD]      │  (Cây phong trụi +│  Bắc              │
        │ (-3,05; -3,60)    │   Hồ quang biến áp)                   │
        │                   └─────────┬─────────┘                   │
        │   ┌─────────────────────────┴───────────┐                 │
  TÂY   │   │ Bàn giáo viên gỗ sồi phía Bắc       │                 │  ĐÔNG
(x=-3,8)├───┤ [OBJ_01 Sổ lò xo]  [OBJ_04 PC 24"]  │                 ├───┐ (x=+3,8)
        │Kệ │ (-1,10; -2,05)     (-0,15; -2,10)   │                 │   │
        │sách         [Ghế gỗ bị đẩy lệch]        │                 │   │
        ├───┘                                     │  Lò sưởi gạch đỏ│   │
        │ [OBJ_06: Bảng bần dây len chùng 3D]     │  Ohio xây thủ công  │
        │ (-3,72; 1,52; -0,50)                    │  [OBJ_03 Khung  │   │
        ├───┐      Thảm dệt Kashan Đỏ thẫm – Vàng │   ảnh + Bảng    │   │
        │Kệ │      trải giữa phòng                │   34 năm dạy học]   │
        │sách      (Lối đi thông thoáng >= 1,25 m)│  (3,18; -0,30)  ├───┘
        ├───┘                                     │                 │
        │ Tiền sảnh Tây Nam (SW Foyer)            │ Góc đọc Đông Nam│
        │ • Đồng hồ Quả lắc [-3,48; 0; 1,90]      │ • Ghế bành tai  │
        │ • Cây treo áo & Cửa chính (x = -1,10)   │ • Trà hoa cúc   │
        │ • Điểm đứng (-1,10; 1,60; 2,75)         │ • [OBJ_05 Phone]│
        │                                         │   (1,78; 1,82)  │
        └─────────────────────────────────────────┴─────────────────┘
                        NAM (z = +4,20; yaw = 0°)
```

1. **Phân khu 1 — Ngưỡng Tiền sảnh Tây Nam (`SW Foyer Threshold`):**
   - Được bao bọc bởi lambris gỗ sơn kem ấm kiểu Shaker, hệ dầm trần ô cờ gỗ óc chó xẻ xuyên tâm sẫm màu, cửa gỗ 6 ô kiểu thuộc địa (`x = -1,10; z = 4,20`), giá treo mũ áo gỗ sồi chạm khắc và chiếc **Đồng hồ Quả lắc gỗ óc chó thập niên 1920 cao 2,28 m** (`[-3,48; 0; 1,90]`). Phía sau cánh kính vát cạnh trong suốt là đôi quả tạ đồng và con lắc đồng đung đưa đều đặn (`pendulumTheta(t)`), giữ nhịp thời gian trầm mặc cho cả căn phòng.
2. **Phân khu 2 — Hốc Cửa Sổ Lồi Bão Bắc 3 Ô Kính & Bàn Làm Việc Giáo Viên (`Bắc` / `Tây Bắc`):**
   - **Hốc Cửa sổ lồi Bão Bắc (`x = 0,00; z = -4,20`):** Ba mặt cửa kính khung gỗ vát góc treo rèm voan kem hé mở khẽ lay theo gió lùa, mảng giấy dán tường hoa lá William Morris xanh xám lộ vệt ẩm bong nhẹ sát mép cửa trên, cùng lớp kính đọng vệt nước mưa và lá phong ướt (`renderOrder={2}`). Bên ngoài là mái hiên gỗ sẫm ướt đẫm, bóng ba cây phong đường trụi lá nghiêng ngả, ngọn đèn đường ngoại ô vàng hổ phách chập chờn, `110` vệt mưa chéo xối xả và bóng trạm biến áp trên cột điện xa phóng tia hồ quang xanh trắng trong `C2_SCARE_04`.
   - **Bàn làm việc gỗ sồi phía Bắc & Tủ hồ sơ gỗ gụ Tây Bắc:** Ngay dưới hốc cửa lồi là chiếc bàn giáo viên gỗ sồi đặc soi dưới quầng **Đèn bàn chụp thủy tinh xanh lục bảo chân đồng** (`BankersLamp3D`), bên trái đặt **Cuốn sổ kế hoạch lò xo & Kính lão hai tròng gọng đồi mồi (`OBJ_01`)**, bên phải đặt **Máy tính để bàn All-in-One 24 inch vỏ nhôm xước (`OBJ_04`, có cụm đèn LED xanh của webcam trên viền trên)**; chiếc ghế gỗ trước bàn bị đẩy xô lệch sang bên như dấu vết bà Margaret đứng bật dậy lúc nhận tin nhắn báo động của ngân hàng lúc `19:52`. Ở góc Tây Bắc là **Tủ hồ sơ gỗ gụ đỏ ánh satin (`OBJ_02`)** bày cặp hồ sơ xếp, phong bì ngân hàng niêm phong và mặt bàn đèn soi chứng từ.
3. **Phân khu 3 — Gian Giữa Thảm Kashan, Lò Sưởi Gạch Đỏ, Góc Đọc Đông Nam & Bảng Bần Tường Tây (`Giữa` / `Đông` / `Đông Nam` / `Tây`):**
   - **Lò sưởi gạch đỏ Ohio phía Đông (`OBJ_03`):** Lớp than củi âm ỉ thở nhịp đỏ cam sau tấm chắn lửa bằng lưới đồng; trên mặt bệ gỗ sồi chạm con sơn đặt khung ảnh mùa thu của hai mẹ con Margaret và Emily, tấm bảng gỗ óc chó gắn đồng vinh danh 34 năm giảng dạy tại Tiểu học Maple Grove và chiếc đồng hồ gỗ tích tắc.
   - **Góc ghế bành đọc sách Đông Nam (`OBJ_05`):** Ghế bành lưng cao bọc nỉ xanh rừng thông chần nút cổ điển (`WingbackChair3D`), đèn cây chân đồng chao vải xếp ly, cùng bàn trà tròn gỗ óc chó đặt **tách trà hoa cúc sứ trắng** (còn làn hơi mỏng bốc nhẹ) ngay cạnh **chiếc điện thoại thông minh không khóa nằm trên đế sạc gỗ nghiêng (`OBJ_05`)**.
   - **Hai kệ sách gỗ sồi âm tường & Bảng bần dây len chùng 3D phía Tây (`OBJ_06`):** Cặp tủ sách gỗ sồi kẹp ở giữa chiếc bảng bần khung sồi (`(-3,72; 1,52; -0,50)`) gắn 6 thẻ hồ sơ, đinh ghim đồng và những sợi dây len 3D uốn võng tự nhiên (`TubeGeometry` catenary) màu đỏ, hổ phách và xanh cổ vịt.

### 5.2 Bảng Đối sánh Hai Trạng thái của Cùng Căn phòng 3D

| Thành phần Kiến trúc / Đạo cụ | Trạng thái 1: Hiện trường Hậu quả (`20:45` — Vai Điều tra viên) | Trạng thái 2: Tái dựng Trước Cuộc gọi (`19:12`–`19:14` — POV Bà Margaret) |
| :--- | :--- | :--- |
| **Camera & Tư thế** | Đi bộ góc nhìn thứ nhất tự do (`EYE_HEIGHT = 1,60 m`, `WASD` + chuột + Đèn bút `F`) | Ngồi êm vào ghế làm việc của bà Margaret (`SEATED_EYE_HEIGHT = 1,18 m`, giữ nguyên Canvas) đối diện `OBJ_04` & `OBJ_01` |
| **Ánh sáng & Bầu không khí** | Đêm sụt áp trầm mặc: quầng đèn bàn xanh lục bảo, đèn cây dịu, than hồng yếu, ánh bão xanh xám lạnh nơi cửa lồi Bắc, tia Đèn bút `F` soi rõ 64 hạt bụi | Chập tối ấm áp (`19:12`) bị nhuốm sắc đỏ thẫm căng thẳng từ màn hình cảnh báo hắt lên mặt bàn sồi (`attentionActive = true`); dịu dần một chiều về ánh đèn bàn ấm & sắc xanh ngọc êm ả nếu đóng tab hoặc gọi Emily |
| **Ghế ngồi bàn máy tính** | Bị đẩy lùi và xoay lệch cạnh hốc bàn phải (dấu vết đứng dậy gấp khi đọc tin nhắn ngân hàng lúc `19:52`) | Kê ngay ngắn dưới bàn gỗ sồi nơi bà Margaret đang ngồi đọc báo |
| **Máy All-in-One 24" (`OBJ_04`) & Đèn LED Webcam** | Quầng sáng màn hình hồ sơ đa cửa sổ (`desktop2045`); đèn LED xanh của webcam nháy đúp ở `C2_SCARE_01`; sập màn đen Privacy Curtain ở `C2_SCARE_02` | Mở trang báo *Ohio Daily Digest* bị khóa cứng bởi khối cảnh báo đỏ thẫm (`popupAlert1912`), chuyển sang bố cục trang hướng dẫn dịu mắt (`calmGuide1914`) khi rời tab bẫy |
| **Sổ kế hoạch lò xo (`OBJ_01`)** | Mở sẵn ở trang cuối in hằn nét mực tối nay: `"Daniel — Westbridge Support"` + `+1 (800) 555-0194` | Mở sẵn bên tay trái bà Margaret với phần cuối trang còn trắng tinh trước cuộc gọi `19:14` |
| **Chứng từ chuyển khoản `48.500 USD` (`OBJ_02`)** | Trải trên bàn soi gỗ gụ góc Tây Bắc (`19:31` `24.000 USD` + `19:39` `24.500 USD` = `48.500 USD`) | Rời khỏi tiền cảnh (`19:12` là trước khi phát sinh giao dịch; thanh lưu ý trên màn hình luôn nhắc hồ sơ gốc vẫn ghi khoản mất `48.500 USD`) |
| **Đồng hồ Quả lắc (`SW Foyer`)** | Kim và HUD chỉ **`20:45`**; quả lắc đung đưa đều; điểm một tiếng chuông trầm `F2`/`C2` ở `C2_SCARE_04` | Quay ngược vùn vụt cùng tiếng tua băng từ trong `C2_SCARE_06`, dừng lại ở **`19:12` -> `19:13` -> `19:14`** |
| **Điện thoại trên đế sạc (`OBJ_05`)** | Đặt mở khóa trên đế gỗ Đông Nam (`20:45`, đã lưu SMS báo động `19:52` & cuộc gọi Emily `19:58`) | Nằm ngay tầm tay bà Margaret cạnh tách trà để chọn gọi Emily (`CALL_EMILY`) hoặc bấm số trên pop-up (`CALL_POPUP`) |

---

## 6. CHI TIẾT 6 ĐIỂM TƯƠNG TÁC, 5 CÔNG CỤ GIÁM ĐỊNH SỐ & 6 CHỨNG CỨ (`E1`–`E6`)

Mọi trang web mô phỏng, trình xem nhật ký hệ thống, bản phát lại phiên điều khiển và sổ đăng ký công khai trên `OBJ_04` đều hiển thị rõ huy hiệu **`Tư liệu mô phỏng`**. Các vật dụng đời thường (`OBJ_03` kỷ vật trên bệ lò sưởi, tệp danh mục sách dạy đọc, thư nháp gửi con gái, ghi chú câu lạc bộ sách) bồi đắp chiều sâu nhân văn cho bà Margaret và **không bao giờ** cản tiến độ hay gài phạt người chơi.

### 6.1 Ma trận Tổng hợp Chứng cứ & Dấu Kiểm tra Con (`Inspection_Marks`)

| Mã Chứng cứ | Tên Chứng cứ | Điểm Tương tác Nguồn | Công cụ Giám định Sử dụng | Điều kiện Dấu Kiểm tra Con Bắt buộc (`Inspection_Marks`) |
| :--- | :--- | :--- | :--- | :--- |
| **`E1`** | Tab trang báo đang đọc | `OBJ_04` | `BrowserDevToolsInspector` (`F12`) | `e1AlertTabOpened` + gắn cờ đủ **cả 2** điểm bất thường DOM (`NEWS_ARTICLE_ORIGIN`, `MODAL_ONMOUSELEAVE_TRAP`; `e1DomFlags.length === 2`) |
| **`E2`** | Nhật ký bảo mật & trang hỗ trợ chính thức mô phỏng | `OBJ_04` | `TimelineSyncComparator` (Kênh A) | `e2SecurityCompared` (`19:00–19:30`: `0` mối đe dọa) **VÀ** `e2GuideChecked` (Trang Hỗ trợ Hệ điều hành đã đánh dấu) |
| **`E3`** | Sổ ghi chép và lịch sử điện thoại | `OBJ_01` + `OBJ_05` | `CrossMatchWidget` (Hai chiều) | `notebookChecked` (`OBJ_01` `"Daniel"`) **VÀ** `callLogChecked` (`OBJ_05` cuộc gọi đi `19:14` dài `26m 18s`), thứ tự bất kỳ |
| **`E4`** | Nhật ký phiên hỗ trợ từ xa | `OBJ_04` | `TimelineSyncComparator` (Kênh B) | `e4SessionInspected` (phiên truy cập đến `19:22:08` + bản phát lại mở tệp dưới màn đen Privacy Curtain) |
| **`E5`** | Hóa đơn và sao kê đã che thông tin | `OBJ_02` | `DocumentForensicsLighttable` | `e5InvoicesMatched` (`19:31` `24.000 USD` + `19:39` `24.500 USD` = **`48.500 USD`** đối chiếu với hóa đơn `"Westbridge Support"` chưa xác thực) |
| **`E6`** | Kết quả tra cứu công khai mô phỏng | `OBJ_04` | `SourceDiffTracer` | `articleSourceTraced` (`“Theo thông báo…”`) **VÀ** `sameNameChecked` (`"Westbridge Support LLC"` đã giải thể), thứ tự bất kỳ |

---

### 6.2 Chi tiết Từng Điểm Tương tác trong Phòng

#### 1. `OBJ_01` — Bàn Gỗ Sồi Phía Bắc (Bên trái): Sổ Kế hoạch Lò xo của Giáo viên & Kính Lão Hai Tròng
- **Tọa độ 3D & Điểm đứng Khảo sát:** Tâm vật thể `(-1,10; 0,80; -2,05)` (gáy lò xo kim loại xoắn ốc, bút bi vỏ đồng, kính lão hai tròng gọng đồi mồi gấp gọn); điểm đứng khảo sát `(-1,10; 1,60; -1,35)` đi thẳng hướng Bắc từ vị trí xuất phát.
- **Nhãn ngắm & Giao diện:** `[Sổ kế hoạch giáo viên • E: Mở sổ ghi chép]` -> mở `NotebookCloseup`.
- **Nội dung Giám định:**
  - Phần trên trang giấy là nét chữ viết tay hiền hòa, ngay ngắn của bà Margaret ghi lịch đọc sách thiếu nhi chiều thứ Ba tại Thư viện Maple Grove và lời nhắc nấu bữa tối Chủ nhật cùng Emily.
  - Ở sát cuối trang cuối cùng, nét bút tối nay ấn mạnh hơn hẳn trên mặt giấy:
    - **`Daniel — Westbridge Support`**
    - *Ghi chú lề:* `+1 (800) 555-0194 — cảnh báo bảo mật máy tính`
  - Bấm **`Ghi nhận dòng chữ tay “Daniel — Westbridge Support”`** gửi hành động `CHECK_NOTEBOOK_ENTRY` (`notebookChecked = true`).
- **Quy tắc Khớp Hai Chiều Mở khóa `E3`:**
  - Nếu bản ghi cuộc gọi `19:14` trên `OBJ_05` chưa được đối chiếu, HUD chuyển sang trạng thái *Match Call*: *“Đối chiếu dòng ghi trong sổ kế hoạch với lịch sử cuộc gọi trên điện thoại.”*
  - Ngay khi **cả hai** cờ `notebookChecked` và `callLogChecked` (`OBJ_05`) đều hoàn tất — bất kể người chơi kiểm tra vật nào trước — công cụ `CrossMatchWidget` khóa khớp cặp chứng cứ, trao thẻ **`E3`** và phát sự kiện **`C2_SCARE_03`** (*Tiếng vọng Đường dây Chờ `26m 18s`*) đúng một lần mỗi lượt:
    - **`E3 · Sổ ghi chép và lịch sử điện thoại`:** *Khớp dòng ghi tay “Daniel — Westbridge Support” với bản ghi cuộc gọi đi lúc 19:14 (26m 18s) chứng minh chính bà Margaret đã bấm gọi số hiện trên trang web; “Daniel” chỉ là cái tên người ở đầu dây bên kia tự xưng.*

#### 2. `OBJ_02` — Tủ Hồ Sơ Gỗ Gụ Góc Tây Bắc: Công cụ Giám định #1 — `DocumentForensicsLighttable` (Bàn Soi Chứng Từ)
- **Tọa độ 3D & Điểm đứng Khảo sát:** Tâm vật thể `(-3,05; 0,88; -3,60)` (bìa hồ sơ xếp nếp, phong bì Ngân hàng Hạt niêm phong, đèn bàn đồng ấm); điểm đứng khảo sát `(-3,05; 1,60; -2,85)`.
- **Nhãn ngắm & Giao diện:** `[Hóa đơn & Chứng từ chuyển khoản • E: Đưa lên bàn soi]` -> mở `InvoicesOverlay` tích hợp **`DocumentForensicsLighttable`**.
- **Nội dung & Cơ chế Giám định:**
  - Bật đèn nền xuyên sáng của bàn soi làm lộ rõ thớ giấy in thường, sự vắng mặt hoàn toàn của phôi bảo an, cùng mối tương quan giờ giấc giữa **ba tờ tài liệu vật lý**:
    1. **Hóa đơn in giấy (`"Westbridge Support — Priority Security & Vault Protection"`):** Mẫu văn bản đại trà ghi tổng thu **`48.500,00 USD`**, không có chữ ký số, không có mã định danh đơn vị thụ hưởng hợp lệ và không có địa chỉ trụ sở kiểm chứng được — cho thấy bất kỳ ai xuất tệp PDF cũng có thể tự gõ tiêu đề `"Westbridge Support"`.
    2. **Giấy Xác nhận Điện chuyển tiền Ngân hàng Hạt #1 (`19:31`, đã che số tài khoản):** Lệnh chuyển tiền đi trị giá **`24.000,00 USD`** từ tài khoản tiết kiệm hưu trí liên kết của bà Margaret (`Tài khoản ****-4819`) khớp lệnh lúc **`19:31`** — đúng 9 phút sau khi phiên điều khiển từ xa bắt đầu và trong lúc màn hình của bà đang bị phủ đen bởi Tấm Màn Che Riêng Tư.
    3. **Giấy Xác nhận Điện chuyển tiền Ngân hàng Hạt #2 (`19:39`, đã che số tài khoản):** Lệnh chuyển tiền đi thứ hai trị giá **`24.500,00 USD`** từ `Tài khoản ****-4819` khớp lệnh 8 phút sau đó lúc **`19:39`**, nâng tổng thiệt hại ghi nhận lên đúng **`48.500 USD`**.
  - Bấm **`Đối chiếu hai mốc chuyển tiền 48.500 USD (19:31 & 19:39) với tờ hóa đơn chưa xác thực`** gửi hành động `INSPECT_INVOICES` (`e5InvoicesMatched = true`).
- **Chứng cứ & Sự kiện Rợn Kích hoạt:**
  - Mở khóa **`E5`** và lập tức kích hoạt **`C2_SCARE_04`** (*Hồ quang Biến áp & Bóng Ghế Trống Phản chiếu*) đúng một lần mỗi lượt:
    - **`E5 · Hóa đơn và sao kê đã che thông tin`:** *Sao kê đã che thông tin của Ngân hàng Hạt xác nhận hai lệnh chuyển khoản thực hiện dưới màn hình bị ẩn (24.000 USD lúc 19:31 và 24.500 USD lúc 19:39), tổng thiệt hại 48.500 USD. Cái tên “Westbridge Support” in trên giấy không tự xác thực người lập hóa đơn.*

#### 3. `OBJ_03` — Bệ Lò Sưởi Gạch Đỏ Phía Đông: Khung Ảnh Hai Mẹ Con, Bảng Vinh danh 34 Năm & Đồng Hồ Bệ
- **Tọa độ 3D & Điểm đứng Khảo sát:** Tâm vật thể `(3,18; 1,56; -0,30)`; điểm đứng khảo sát `(2,40; 1,60; -0,30)`.
- **Nhãn ngắm & Giao diện:** `[Bệ lò sưởi • E: Xem kỷ vật gia đình]` -> mở `MantelKeepsakeOverlay`.
- **Điểm tựa Đời sống & Phẩm giá (Tuyệt đối Không Khóa Giải Đố):**
  - Hiển thị tranh minh họa **`MargaretEmilyPortraitArt`** (bà Margaret và Emily mỉm cười trên hiên nhà phủ lá phong vàng mùa thu Ohio), **`RetirementPlaqueArt`** (*“Tri ân 34 Năm Tận tụy Giảng dạy — Trường Tiểu học Maple Grove — Margaret Wilson”*), đốm than hồng dịu và chiếc đồng hồ gỗ chỉ `20:45`.
  - Chú thích rõ ràng: *“Ảnh chụp bà Margaret và con gái Emily tại Maple Grove cạnh kỷ niệm chương 34 năm đứng lớp. Đây là chi tiết đời sống ấm áp trong ngôi nhà — bạn không bao giờ phải lục lọi kỷ vật riêng tư để mở khóa cuộc điều tra.”*
  - **Chứng cứ nhận được:** **Không có** (không làm thay đổi trạng thái engine; Trợ lý `H` không bao giờ chỉ người chơi tới `OBJ_03`).

#### 4. `OBJ_04` — Bàn Gỗ Sồi Phía Bắc (Bên phải): Máy Tính All-in-One 24" (`MargaretComputer`)
- **Tọa độ 3D & Điểm đứng Khảo sát:** Tâm vật thể `(-0,15; 1,05; -2,10)` (chân đế nhôm xước uốn cong, viền mỏng, **cụm đèn LED xanh của webcam** ở chính giữa cạnh trên); điểm đứng khảo sát `(-0,15; 1,60; -1,35)`.
- **Nhãn ngắm & Giao diện:** `[Máy tính để bàn 24" • E: Kiểm tra không gian làm việc đã lưu]` -> mở `MargaretComputer`, giao diện màn hình rộng lấy cảm hứng từ Windows 11 (đồng hồ khay hệ thống `20:45`, hình nền mùa thu Maple Grove, gắn huy hiệu **`Tư liệu mô phỏng`** trên mọi cửa sổ nghiệp vụ).
- **Hai Cửa sổ Ngữ cảnh Đời sống Chỉ Đọc (Không gắn `data-evidence`, Không đổi trạng thái engine):**
  - *Danh mục sách kèm đọc thiện nguyện Maple Grove.txt* (danh sách truyện luyện đánh vần lớp Ba) và *Thư nháp gửi Emily* (hỏi con gái muốn nướng bánh gì cho lễ Tạ ơn).
- **Ba Công cụ Giám định Tương tác trên Máy tính:**

  1. **Công cụ Giám định #2 — `BrowserDevToolsInspector` (Bật/tắt `F12` trên Tab báo *Ohio Daily Digest* -> `E1`):**
     - Tab trình duyệt lưu sẵn tại địa chỉ `https://ohio-daily-digest.example/local-news` (`Tư liệu mô phỏng`), hiển thị bài báo địa phương kèm ảnh **`OhioDigestPhotoArt`** bị đè kín bởi một khung cảnh báo đỏ thẫm giả dạng lỗi hệ điều hành khẩn cấp:
       > *“KHÓA BẢO MẬT HỆ THỐNG NGHIÊM TRỌNG — Mã Đe dọa Defender 0x80072EE7 — Ổ cứng & Thông tin Ngân hàng Đang Gặp Nguy hiểm Tức thời. Gọi Hỗ trợ Kỹ thuật Miễn cước Ngay: +1 (800) 555-0194. TUYỆT ĐỐI KHÔNG đóng cửa sổ này.”*
     - Bấm **`[Soi Mã nguồn Trang / F12]`** mở ngăn **`BrowserDevToolsInspector`**, phơi bày cây DOM HTML trực tiếp cùng lớp thuộc tính CSS để người chơi click gắn cờ **2 điểm bất thường kỹ thuật** (`e1DomFlags`):
       - **Điểm bất thường DOM 1 — Nguồn gốc Vật chứa Web Bên thứ ba (`NEWS_ARTICLE_ORIGIN`):** Tên miền gốc trên thanh địa chỉ là trang tin thường `https://ohio-daily-digest.example` chạy bên trong một tab trình duyệt (`e1AlertTabOpened = true`) — hoàn toàn không phải hộp thoại nhân hệ điều hành. *(Ngay khi người chơi gắn cờ điểm bất thường đầu tiên (`e1DomFlags.length === 1`), hệ thống phát **`C2_SCARE_01` — Bóng Con trỏ Ma & Đèn LED Webcam Nháy đúp** đúng một lần mỗi lượt!)*
       - **Điểm bất thường DOM 2 — Khung Hộp thoại Giả & Đoạn mã Bẫy Nhúng Trực tiếp (`MODAL_ONMOUSELEAVE_TRAP`):** `<div id="fake-os-shield" class="ad-slot-popup-frame" onmouseleave="playSirenLoop(); requestFullscreenTrap()" data-phone="+1 (800) 555-0194">` — chứng minh cả khung báo động lẫn số điện thoại đều chỉ là thẻ HTML nhúng trong nội dung trang web.
     - Khi đã xem tab cảnh báo và gắn cờ **đủ cả 2** điểm bất thường DOM (`e1DomFlags.length === 2`), hệ thống trao thẻ **`E1`**:
       - **`E1 · Tab trang báo đang đọc`:** *Trình soi mã nguồn trình duyệt (`F12`) chứng minh khung “hỗ trợ bảo mật” và số `+1 (800) 555-0194` nằm gọn trong một thẻ HTML `<div>` thuộc nội dung trang báo web — không phải hệ điều hành.*

  2. **Công cụ Giám định #3 — `TimelineSyncComparator` (Bộ Đồng bộ Đối chiếu Nhật ký Hai Kênh -> `E2` & `E4`):**
     - **Kênh A — Nhật ký Bảo mật Hệ điều hành (`19:00–19:30`) đối chiếu Trang Hỗ trợ Chính thức đã Đánh dấu (`E2`):**
       - *Ngăn trái (`OS Event Viewer`, `19:00–19:30`, `Tư liệu mô phỏng`):* Hiển thị luồng nhật ký hệ thống xuyên suốt khung giờ `19:00`–`19:30` với kết quả **`0` mối đe dọa bảo mật, `0` lỗi nhân hệ thống và `0` cảnh báo tường lửa** (`e2SecurityCompared = true`). Đính kèm lưu ý nhận thức chuẩn xác: *Việc thiếu một bản ghi nhật ký cục bộ đơn lẻ tự nó chưa chứng minh được tất cả — cần đối chiếu thêm với kênh hướng dẫn chính thức độc lập.*
       - *Ngăn phải (`Trang Hỗ trợ Hệ điều hành Chính thức Mô phỏng đã đánh dấu`, `https://support-docs.system-help.example/alerts`, `Tư liệu mô phỏng`):* Trang tài liệu chính bà Margaret đã lưu dấu trang giải thích rõ cảnh báo bảo mật thật của hệ điều hành không bao giờ khóa cứng tab trình duyệt, không phát còi hú web và không bao giờ yêu cầu người dùng gọi số điện thoại hiện trong pop-up (`e2GuideChecked = true`).
       - Hoàn tất cả hai bước kiểm tra Kênh A sẽ mở khóa **`E2`**:
         - **`E2 · Nhật ký bảo mật & trang hỗ trợ chính thức mô phỏng`:** *Không có bất kỳ cảnh báo hệ thống nào trong khung 19:00–19:30, đồng thời trang hướng dẫn chính thức đã lưu xác nhận cảnh báo kỹ thuật thật không bao giờ yêu cầu gọi số điện thoại trong pop-up. Thiếu một log đơn lẻ chưa chứng minh được tất cả, nên việc khớp cả hai kênh mới tạo thành căn cứ bác bỏ vững chắc.*
     - **Kênh B — Nhật ký Phiên Hỗ trợ Từ xa `19:22:08` & Bản Phát lại Gói tin Màn Che Riêng Tư (`E4`):**
       - Mở tệp kiểm toán cục bộ `WB-8841-SIM.log` (`Tư liệu mô phỏng`) đặt cạnh sơ đồ **`RemotePrivacyDiagramArt`** (bản vẽ giải phẫu lạnh người minh họa cách chế độ “màn hình bảo trì” làm tối đen màn hình vật lý của chủ nhà trong khi kẻ điều khiển từ xa toàn quyền lục soát máy ở hậu cảnh):
         - `19:22:08 (19:22)` — Thiết lập phiên điều khiển máy từ xa chiều đến `WB-8841-SIM` *(8 phút sau cuộc gọi đi lúc `19:14` của bà Margaret)*.
         - `19:24:15` — Đầu dây điều khiển bật **`PRIVACY_CURTAIN_MODE = ENABLED`**, phủ dòng chữ `[YOUR SCREEN IS TEMPORARILY HIDDEN FOR MAINTENANCE]` lên màn hình 24" của bà Margaret trong lúc các gói tin truy cập tệp âm thầm mở `C:\Users\MWilson\Documents\Retirement_403b.pdf` và `C:\Users\MWilson\Downloads\CountyBank_Wire.pdf` ngay trước hai lệnh chuyển tiền lúc `19:31` và `19:39`.
       - Bấm **`Ghi nhận mốc phiên từ xa 19:22:08 & bản phát lại mở tệp dưới màn che`** (`INSPECT_SESSION_LOG`, `e4SessionInspected = true`) trao thẻ **`E4`** và lập tức phát **`C2_SCARE_02`** (*Màn Đen Privacy Curtain & Đèn Bàn Sụt Áp*) đúng một lần mỗi lượt:
         - **`E4 · Nhật ký phiên hỗ trợ từ xa`:** *Nhật ký kiểm toán phiên điều khiển từ xa (`WB-8841-SIM`) bắt đầu lúc 19:22:08 — sau cuộc gọi đi 19:14 của Margaret — và đã kích hoạt Màn Che Riêng Tư tối đen trong lúc mở `Retirement_403b.pdf` cùng `CountyBank_Wire.pdf`.*

  3. **Công cụ Giám định #4 — `SourceDiffTracer` (Bộ Truy nguyên Văn bản Chung Nguồn & Tra cứu Đăng ký Kinh doanh -> `E6`):**
     - Được thiết kế chuyên biệt để kiểm tra xem điều tra viên có phân biệt được **hiện tượng sao chép vòng tròn từ một nguồn duy nhất** với sự xác nhận độc lập hay không (`Tư liệu mô phỏng`):
     - **Bước kiểm tra A — So sánh Nguồn gốc Hai Bài báo (`TRACE_PUBLIC_ARTICLES`, `articleSourceTraced = true`):**
       - Đặt song song hai bài tin công nghệ mạng (*Midwest Cyber Watch* và *Tri-State Tech Bulletin*) cùng viết về vụ triệt phá một tổng đài lừa đảo hỗ trợ kỹ thuật tại Ấn Độ.
       - Chạy **`SourceDiffTracer`** làm sáng rực cụm dẫn nguồn trùng khớp từng chữ ở mở đầu cả hai bài: **`“Theo thông báo…”`**, chứng minh bài thứ hai chỉ đăng lại đúng một thông cáo báo chí duy nhất giống hệt bài thứ nhất — tức chỉ tính là **một** nguồn thông báo và hoàn toàn không có tình tiết nào nối cơ sở đó với cuộc gọi `19:14` của bà Margaret.
     - **Bước kiểm tra B — Tra cứu Hồ sơ Doanh nghiệp Trùng tên (`CHECK_SAME_NAME_BUSINESS`, `sameNameChecked = true`):**
       - Tra cụm `"Westbridge Support"` trên cổng đăng ký doanh nghiệp công khai mô phỏng trả về **`"Westbridge Support LLC"`**, một nhà thầu CNTT nhỏ trong vùng **đã giải thể hành chính từ hai năm trước**, không trùng số điện thoại, không khớp tài khoản thụ hưởng và hoàn toàn thiếu dấu nối với tờ hóa đơn `48.500 USD` của bà Margaret.
     - Hoàn tất cả Bước A và Bước B (theo thứ tự nào trước cũng được) mở khóa **`E6`**:
       - **`E6 · Kết quả tra cứu công khai mô phỏng`:** *`SourceDiffTracer` chứng minh cả hai bài báo cùng dẫn lại một thông báo duy nhất (“Theo thông báo…”) về một tổng đài tại Ấn Độ, còn pháp nhân trùng tên “Westbridge Support LLC” đã giải thể và thiếu mọi dấu nối với hóa đơn. Chưa xác định được danh tính thật hay vị trí của người gọi.*

#### 5. `OBJ_05` — Đế Sạc Bàn Trà Góc Đông Nam: Điện Thoại Thông Minh Mở Khóa 5 Ứng Dụng Dọc (`MargaretPhone`) & Công cụ Giám định #5 — `CrossMatchWidget`
- **Tọa độ 3D & Điểm đứng Khảo sát:** Tâm vật thể `(1,78; 0,74; 1,82)` (đế sạc gỗ óc chó nghiêng phát viền sáng dịu cạnh tách trà hoa cúc); điểm đứng khảo sát `(1,10; 1,60; 1,82)`.
- **Nhãn ngắm & Giao diện:** `[Điện thoại của Margaret • E: Kiểm tra nhật ký cuộc gọi & tin nhắn]` -> mở `MargaretPhone`.
- **Không Khóa Màn Hình:** Đã mở sẵn theo sự đồng thuận của bà Margaret (thanh trạng thái chỉ `20:45`, không có bàn phím nhập mã PIN, tuyệt đối không dùng lại mã `2009` của Hồ sơ #01).
- **Năm Ứng dụng Điện thoại Khổ Dọc:**
  1. **`Gần đây / Nhật ký cuộc gọi` (`Recents` + Công cụ Giám định #5: `CrossMatchWidget`):**
     - Liệt kê các cuộc gọi tối nay theo thứ tự từ mới tới cũ:
       - `20:04` — `Bộ phận Chống gian lận Ngân hàng Hạt` *(Cuộc gọi đi, 14m 05s)*
       - `19:58` — `Emily (Con gái)` *(Cuộc gọi đi, 5m 12s)*
       - **`19:14` — `+1 (800) 555-0194` (`Cuộc gọi đi` · Thời lượng: `26m 18s`)**
     - Kích hoạt **`CrossMatchWidget`** trên bản ghi cuộc gọi đi lúc `19:14` gửi hành động `CHECK_OUTGOING_CALL` (`callLogChecked = true`), khớp hai chiều với `OBJ_01` (`"Daniel — Westbridge Support"`) để mở khóa **`E3`** và kích hoạt **`C2_SCARE_03`** đúng một lần mỗi lượt.
  2. **`Hộp thư thoại` (`Voicemail` — Ngữ cảnh Chỉ Đọc, Tuân thủ Nguyên tắc Không Định kiến):**
     - Chỉ lưu thông báo tự động nhắc nhận sách giữ chỗ của Thư viện Maple Grove buổi chiều (`15:20`) và tin xác nhận mã hồ sơ tra soát tự động của Ngân hàng Hạt (`20:19`). **Tuyệt đối không** có bất kỳ đoạn ghi âm giọng nói hay ngữ điệu nào của `"Daniel"` trong toàn bộ trò chơi.
  3. **`Tin nhắn` (`Messages` — Mốc Neo Thời gian Phát hiện Thiệt hại):**
     - **Luồng 1 — `Cảnh báo Bảo mật Ngân hàng Hạt` (`19:52`):** Tin nhắn SMS tự động báo phát sinh hai lệnh chuyển khoản giá trị lớn (`24.000,00 USD` lúc `19:31` và `24.500,00 USD` lúc `19:39`, tổng cộng `48.500,00 USD`) — giải thích rõ cách bà Margaret phát hiện vụ chiếm đoạt 12 phút sau khi cuộc gọi dài `26m 18s` ngắt máy lúc `19:40`.
     - **Luồng 2 — `Emily` (`19:59`):** *“Mẹ bình tĩnh hít sâu nhé — đừng chạm vào chuột hay đóng bất kỳ cửa sổ nào trên màn hình. Con còn cách nhà hai dãy phố thôi. Vừa vào nhà là hai mẹ con mình gọi ngay cho bàn chống gian lận của Ngân hàng Hạt.”*
  4. **`Danh bạ` (`Contacts` — Ngữ cảnh Chỉ Đọc):** `Emily (Con gái — ★ Yêu thích)`, `Ngân hàng Hạt — Báo gian lận`, `Văn phòng Trường Tiểu học Maple Grove`.
  5. **`Ảnh` (`Photos` — Ngữ cảnh Chỉ Đọc):** Bức tranh hiên nhà mùa thu `MargaretEmilyPortraitArt` chụp hai mẹ con và tấm ảnh giỏ sách kỷ niệm ngày nghỉ hưu của lớp Ba.

#### 6. `OBJ_06` — Tường Tây: Bảng Bần Dây Len Chùng 3D (`ACT2` `Case02Board`)
- **Tọa độ 3D & Điểm đứng Khảo sát:** Tâm vật thể `(-3,72; 1,52; -0,50)` nằm giữa hai kệ sách gỗ sồi âm tường phía Tây; điểm đứng khảo sát `(-2,85; 1,60; -0,50)`.
- **Nhãn ngắm & Thao tác:** `[Bảng bần Nhận định • E: Đối chiếu chứng cứ (Q)]` -> mở `ACT2` (`Case02Board`).

---

## 7. BẢNG NHẬN ĐỊNH 3 PHÁN QUYẾT, THỨ TỰ THỜI GIAN & TRỢ LÝ 4 CẤP ĐỘ (`ACT2`)

Thay vì cơ chế gom cụm thẻ đơn thuần của Hồ sơ #01, bảng bần trên tường Tây của Hồ sơ #02 (`Case02Board`) rèn luyện kỷ luật lập luận điều tra chuẩn mực. Các Thẻ Chứng Cứ đã ghim (`E1`–`E6`) nối bằng **đường dây len chùng catenary** sang **3 Thẻ Nhận Định (`H1`, `H2`, `H3`)**. Để giải quyết từng nhận định, người chơi nối đúng cặp chứng cứ quyết định, chọn một trong **3 Phán Quyết Nhận Thức** (**`Bác bỏ`**, **`Có căn cứ`**, hoặc **`Chưa đủ căn cứ`**), và riêng ở `H2` thì đặt hai mốc sự kiện vào đúng ô thứ tự **`Trước` -> `Sau`**.

### 7.1 Bảng Quy chuẩn Giải quyết Ba Nhận định

| Mã | Nội dung Nhận định trên Bảng bần | Phán quyết Đúng | Chứng cứ & Thứ tự Thời gian Bắt buộc | Kết luận Hồ sơ Mở khóa |
| :--- | :--- | :--- | :--- | :--- |
| **`H1`** | *“Đây là cảnh báo chính thức do hệ thống bảo mật gửi.”* | **`Bác bỏ`** (`REFUTED`) | Nối **`E1` + `E2`** *(không cần ô thứ tự giờ)* | **Giả mạo Giao diện Trong Trình duyệt:** DevTools (`E1`) chứng minh khung cảnh báo và số điện thoại nằm trong thẻ `<div>` của trang báo web, trong khi Event Viewer (`0` mối đe dọa) và cẩm nang chính thức (`E2`) xác nhận hệ điều hành không hề phát cảnh báo này. |
| **`H2`** | *“Phiên hỗ trợ ghi trong hồ sơ bắt đầu sau cuộc gọi của Margaret.”* | **`Có căn cứ`** (`SUPPORTED`) | Nối **`E3` + `E4`** **VÀ** xếp thứ tự **`E3` (cuộc gọi đi `19:14`) -> `E4` (phiên từ xa `19:22`)** | **Xâm nhập Khởi phát Sau Cuộc gọi Đi:** Chính Margaret đã gọi số `+1 (800) 555-0194` lúc `19:14` (`E3`), sớm hơn 8 phút *trước khi* phiên điều khiển từ xa `WB-8841-SIM` kết nối lúc `19:22:08` (`E4`). *(Xếp ngược `E4 -> E3` trả về `'WRONG_ORDER'` và chưa mở khóa `H2`.)* |
| **`H3`** | *“Daniel chính là người thuộc tổng đài nêu trong bài báo và đang ở Ấn Độ.”* | **`Chưa đủ căn cứ`** (`INSUFFICIENT`) | Nối **`E5` + `E6`** *(không cần ô thứ tự giờ)* | **Điểm Dừng của Bằng chứng:** Cả hai bài báo đều dẫn lại cùng một thông cáo (`“Theo thông báo…”`, `E6`), và cả tờ hóa đơn in chữ `"Westbridge Support"` (`E5`) lẫn công ty TNHH trùng tên đã giải thể đều không xác thực được ai đã nghe máy hay người đó đang ở đâu. |

### 7.2 Hộp Chiếu sáng Nhầm lẫn “Hai Bài Báo = Hai Nguồn” Không Phạt Tiến độ (`H3` Chấm là `SUPPORTED`)
- **Điều kiện kích hoạt:** Bất cứ khi nào người chơi gửi phán quyết **`H3`** là **`Có căn cứ`** (`SUPPORTED`) — rơi vào cái bẫy buồng vang kinh điển khi đếm hai bài đăng lại cùng một thông cáo thành hai nguồn xác nhận độc lập — bộ máy trạng thái **tuyệt đối không** xóa bất kỳ Thẻ Chứng Cứ nào đã thu thập (`E1`–`E6`), **không** xóa trạng thái đã giải của `H1`/`H2`, và **không** khóa đường đi tiếp.
- **Phản hồi Nghiệp vụ & Cảm giác:**
  1. Phát sự kiện **`C2_SCARE_05`** (*Đứt Dây Len Buồng Vang*, một lần mỗi lượt): sợi len đỏ cố kéo căng để buộc cái tên `"Daniel"` vào bản tin tổng đài nước ngoài bật đứt dứt khoát trên bảng bần.
  2. Mở **Hộp Chiếu sáng Nguồn Chung** mang giọng điệu trung tính, tô sáng nguyên văn cụm **`“Theo thông báo…”`** nằm song song ở cả hai bài báo:
     > *“Hai bài viết cùng trích lại một thông báo thực chất vẫn chỉ là một nguồn tin duy nhất — và không có chi tiết nào nối thông báo đó hay pháp nhân ‘Westbridge Support LLC’ đã giải thể với cuộc gọi 19:14 của bà Margaret. Hãy kiểm tra lại E5 và E6: hồ sơ đã thực sự xác minh được danh tính của Daniel, hay đến đây thì bằng chứng dừng lại?”*
  3. Cung cấp hai nút hành động tức thì: **`Quay về Hồ sơ (ACT1)`** (để mở lại `SourceDiffTracer` nếu muốn xem kỹ) hoặc **`Chọn lại Phán quyết ngay trên Bảng`**.

### 7.3 Dòng thời gian Tái lập 5 Bước & Mở khóa Nút `Tái dựng`
- Ba nhận định `H1`, `H2`, `H3` có thể được giải quyết theo **bất kỳ thứ tự nào trong 6 hoán vị**.
- Ngay khi nhận định cuối cùng được giải đúng, bảng bần trải mở **Chuỗi Nhân quả 5 Bước** dọc thanh dưới cùng:
  1. **`19:12` — Bẫy Cảnh báo Web:** Hộp thoại HTML nhúng trong trang *Ohio Daily Digest* giả dạng màn khóa hệ điều hành kèm số `+1 (800) 555-0194`.
  2. **`19:14` — Cuộc gọi Đi (`26m 18s`):** Bà Margaret chủ động bấm gọi số trên khung cảnh báo; người nghe máy tự xưng cái tên chưa xác minh `"Daniel — Westbridge Support"`.
  3. **`19:22:08` — Phiên Điều khiển Từ xa & Màn Che Riêng Tư:** Phiên `WB-8841-SIM` kết nối sau cuộc gọi và phủ đen màn hình của bà Margaret (`[YOUR SCREEN IS TEMPORARILY HIDDEN FOR MAINTENANCE]`) trong lúc mở các tệp PDF hưu trí và ngân hàng.
  4. **`19:31` & `19:39` — Hai Lệnh Chuyển khoản Ẩn:** Hai khoản điện chuyển tiền (`24.000 USD` + `24.500 USD`) được thực thi phía sau màn hình tối đen, để lại tờ hóa đơn PDF ghi `"Westbridge Support"`.
  5. **`19:52` — Phát hiện Thiệt hại `48.500 USD`:** Tin nhắn SMS cảnh báo gian lận của Ngân hàng Hạt báo về sau khi cuộc gọi ngắt máy; bà Margaret gọi Emily (`19:58`) và giữ nguyên toàn bộ hiện trường hồ sơ (`20:45`).
- Phía dưới chuỗi thời gian, nút **`Tái dựng`** sáng lên cùng lời dẫn: *“Cả ba nhận định đã được phân định rõ — kể cả điểm dừng của bằng chứng. Hãy tua ngược về 19:12 và ngồi vào chiếc ghế của bà Margaret.”*

### 7.4 Hệ thống Trợ lý Tất định 4 Cấp độ (Phím `H` — Không Bao giờ Trừ Mức Đánh giá)
- Sử dụng phím `H` **không bao giờ** làm hạ mức đánh giá của bất kỳ trụ cột nào trong phần Đánh giá Nhận thức 4 Trụ cột ở `ACT4`:
  - **Cấp 1 — Hồ sơ Chưa Đủ (`< 6` Thẻ Chứng Cứ):** Chỉ hướng tất định tới trạm đầu tiên theo thứ tự `OBJ_01 -> OBJ_02 -> OBJ_04 -> OBJ_05` còn bước kiểm tra chưa hoàn tất (ví dụ nhắc ghép nốt `OBJ_01` với `OBJ_05` qua `CrossMatchWidget` để lấy `E3`, hoặc gắn cờ nốt điểm bất thường DOM thứ hai trong `F12` để lấy `E1`). Tuyệt đối không bao giờ chỉ tới `OBJ_03`.
  - **Cấp 2 — Câu hỏi Gợi mở Socratic (`6/6` chứng cứ, `0–1` lần chấm sai trên bảng):** Đặt câu hỏi trọng tâm cho nhận định đầu tiên chưa giải (`H1 -> H2 -> H3`), ví dụ: *“Một cái tên gõ trên hóa đơn và hai bài báo chép chung một thông cáo có chứng minh được ai đang cầm máy không?”*
  - **Cấp 3 — Tô sáng Cặp Chứng cứ Liên quan (`2–3` lần chấm sai trên bảng):** Phủ quầng sáng hổ phách dịu lên đúng hai Thẻ Chứng Cứ cần dùng cho nhận định chưa giải (`E1+E2`, `E3+E4`, hoặc `E5+E6`).
  - **Cấp 4 — Chỉ dẫn Cấu trúc Đầy đủ (`>= 4` lần chấm sai trên bảng, hoặc khi đã giải đủ cả 3):** Tô sáng cả cặp Thẻ Chứng Cứ lẫn hướng phán quyết / thứ tự mốc giờ cần kiểm tra (hoặc tô sáng nút **`Tái dựng`** khi cả `H1`–`H3` đã hoàn tất).

---

## 8. SÁU SỰ KIỆN RỢN TÂM LÝ XÂM NHẬP SỐ (`C2_SCARE_01`–`C2_SCARE_06`) & CHẾ ĐỘ `GIẢM HIỆU ỨNG`

Mọi sự kiện rợn trong Hồ sơ #02 đều là **sự kiện tất định phát đúng một lần mỗi lượt từ bộ máy trạng thái** (`playedScares` trong `Case02ActiveState`, tự đặt lại sạch sẽ khi `newRun`), bắt rễ hoàn toàn từ **nỗi bất an bị điều khiển máy từ xa, cảm giác bị theo dõi qua ống kính trong chính ngôi nhà mình và sức căng nhận thức** — tuyệt đối không dùng hình ảnh quái dị nhảy xổ, không che chữ chứng cứ và không bao giờ xúc phạm nạn nhân.

| Mã Sự kiện | Điều kiện Kích hoạt Chính xác (1 Lần/Lượt) | Hiệu ứng Thị giác Phòng 3D & Giao diện 2D | Âm thanh Tổng hợp Thủ tục (`case02Sound.ts`) | Hành vi Khi Bật `Giảm hiệu ứng: BẬT` |
| :--- | :--- | :--- | :--- | :--- |
| **`C2_SCARE_01`**<br>*Bóng Con trỏ Ma & Đèn LED Webcam Nháy đúp* | Gắn cờ **điểm bất thường DOM thứ 1** trong `OBJ_04` `BrowserDevToolsInspector` (`e1DomFlags.length === 1`) | Một bóng con trỏ phiên điều khiển từ xa đã lưu bất chợt lướt vụt ngang `MargaretComputer` về phía nút đóng cửa sổ, cùng lúc cụm **đèn LED xanh của webcam** trên màn hình 3D `AllInOneMonitor3D` nháy đúp lạnh lẽo giữa phòng tối. | Tiếng tách rơ-le vi mạch sắc gọn + tiếng rít cảm biến tần số cao rất khẽ (`0,35 s`). | `0` nhịp chớp; đèn LED webcam chuyển êm sang sáng tĩnh (`>= 0,5 s`); bóng con trỏ hiện dưới dạng dấu vết lưu trữ tĩnh, không phóng giật. |
| **`C2_SCARE_02`**<br>*Màn Đen Privacy Curtain & Đèn Bàn Sụt Áp* | Phân tích **nhật ký phiên `19:22:08`** (`E4`, `INSPECT_SESSION_LOG`) trong `TimelineSyncComparator` | Màn hình `OBJ_04` sập tối thành tấm màn đen bảo trì **`[YOUR SCREEN IS TEMPORARILY HIDDEN FOR MAINTENANCE]`** trong khi đường dẫn `Retirement_403b.pdf` & `CountyBank_Wire.pdf` trôi qua ngầm; đồng thời **đèn bàn thủy tinh xanh 3D** sụt sáng `1,2 s` theo cơn yếu điện. | Chuỗi tiếng gõ phím cơ ma dồn dập + tiếng đầu đọc ổ cứng lạch cạch (`1,2 s`) + tiếng ù sụt áp lưới điện 60 Hz trầm. | `0` nhịp chớp/sụt đèn; màn hình chuyển mờ mượt (`0,6 s`) sang thẻ xem trước tĩnh của thông điệp Privacy Curtain; âm thanh giữ rõ nét. |
| **`C2_SCARE_03`**<br>*Tiếng vọng Đường dây Chờ `26m 18s` & Âm Ngắt Máy* | Hoàn tất **đối chiếu cặp `E3`** (`OBJ_01` `"Daniel"` + `OBJ_05` cuộc gọi `19:14` dài `26m 18s`, thứ tự bất kỳ) | Viền xám đá lạnh thở nhẹ quanh khung điện thoại/sổ tay trong lúc rèm voan cửa sổ lồi phía Bắc khẽ rung lên trước gió mưa. **Tuyệt đối không có giọng nói, không ngữ điệu, không gương mặt.** | `1,5 s` tạp âm tĩnh lặng rỗng lạnh trên đường dây chờ, khép lại bằng **3 tiếng bíp ngắt kết nối viễn thông Bắc Mỹ** + tiếng khung gỗ cửa sổ rung khẽ. | Tắt hoàn toàn nhịp co giãn viền (`0` dao động), rèm voan đứng yên; tạp âm chờ và 3 tiếng bíp ngắt máy phát êm ở âm lượng dễ chịu. |
| **`C2_SCARE_04`**<br>*Hồ quang Biến áp & Bóng Ghế Trống Phản chiếu* | Xác minh **hai lệnh chuyển `48.500 USD` & hóa đơn (`E5`)** trên bàn soi `OBJ_02` | Ngoài ô kính lồi 3 mặt phía Bắc, trạm biến áp trên cột điện xa phóng hồ quang xanh trắng qua màn mưa, hắt bóng chiếc ghế làm việc trống không của bà Margaret đổ dài thoáng qua tấm thảm Kashan. | Tiếng nổ ù trầm của biến áp từ xa + tiếng sấm rền tháng Mười Một + **một tiếng chuông đồng trầm `F2`/`C2`** ngân lên từ Đồng hồ Quả lắc 1920. | Triệt tiêu hoàn toàn chớp sáng xanh trắng (`0` lần chớp/giây); thay bằng sắc ánh trăng lạnh dịu ổn định nơi cửa lồi, giữ nguyên tiếng sấm và tiếng chuông đồng hồ. |
| **`C2_SCARE_05`**<br>*Đứt Dây Len Buồng Vang* | Gửi phán quyết **`H3` là `SUPPORTED`** trên bảng `OBJ_06` (`Case02Board`) | Sợi dây len đỏ bị kéo quá căng khi cố buộc `"Daniel"` vào thông cáo báo chí nước ngoài bật đứt gọn trên cả giao diện 2D lẫn bảng 3D `CorkPinboard3D`, đồng thời cụm `“Theo thông báo…”` sáng màu hổ phách. *(Không mất manh mối.)* | Tiếng bật đứt sợi gai mộc sắc gọn + tiếng giấy hồ sơ sột soạt (`0,4 s`). | Dây tách êm tức thì không giật rung; hộp chiếu sáng màu hổ phách hiện mờ mượt mà (`0,5 s`). |
| **`C2_SCARE_06`**<br>*Cắt Điện & Tua Ngược Băng Từ (`20:45 -> 19:12`)* | Bấm **`Tái dựng`** trên `Case02Board` (`ACT2 -> ACT3`) | Chuỗi chuyển cảnh 6 bước định thời (`cut` -> `power_hum` -> `dial_rewind` -> `receipt_vanish` -> `flashback_seat` -> `done`): đèn phòng phụt tắt lúc `20:45`, quả lắc Đồng hồ Quả lắc & đồng hồ bàn quay ngược `20:45 -> 19:12`, biên nhận `48.500 USD` biến mất trong bóng tối, camera lướt êm vào ghế ngồi của Margaret (`SEATED_EYE_HEIGHT = 1,18 m`, giữ nguyên Canvas). | Tiếng băng từ / ổ cứng tua ngược + tiếng vọng chuông báo bận lắng dần vào tiếng mưa êm lúc `19:12`. | Thay toàn bộ cắt chớp tối & quay vùn vụt bằng pha chuyển mờ lưu trữ êm ả dài `0,8 s` từ bảng bần `20:45` sang góc ngồi bàn `19:12` (`0` chớp nháy, không rung camera). |

---

## 9. ACT 3: TÁI DỰNG NGỒI TRONG VAI BÀ MARGARET (`19:12`–`19:14`)

Sau khi `C2_SCARE_06` lắng lại ở mốc **`19:12`**, người chơi ngồi trực tiếp trên chiếc ghế gỗ trước bàn của bà Margaret (`SEATED_EYE_HEIGHT = 1,18 m`), đối diện màn hình All-in-One 24 inch (`OBJ_04` tại `(-0,15; 1,05; -2,10)`) và cuốn sổ kế hoạch lò xo mở sẵn còn trắng phần cuối trang (`OBJ_01` tại `(-1,10; 0,80; -2,05)`).

- **Thanh Lưu ý Hồ sơ Lịch sử Hiển thị Xuyên suốt Cả 4 Nhịp:**
  > *“Bạn đang thử một lựa chọn khác tại cùng thời điểm. Hồ sơ gốc vẫn ghi khoản mất 48.500 USD.”*
- **Quy tắc Không Đếm ngược & Chống Bấm trượt Qua Nhịp:**
  - Không có nhịp nào tự động nhảy, và **tuyệt đối không có đồng hồ đếm ngược** thúc ép hay chọn thay người chơi.
  - Bộ cổng `Case02ChoiceGate` khóa nhận thao tác chọn cho tới khi `BEAT_3` (`19:14`) hiển thị trọn vẹn và ổn định, đảm bảo cú click còn dư từ `BEAT_2` không thể vô tình kích hoạt lựa chọn, đồng thời chỉ ghi nhận duy nhất một lựa chọn chính (`primaryPovChoice`).

### Bốn Nhịp Tái dựng Do Người chơi Chủ động Tiến bước:

1. **`BEAT_1` (`19:12` — *Tab Báo Buổi tối Bị Chiếm quyền*):**
   - Xấp chứng từ chuyển khoản `48.500 USD` chưa hề tồn tại trên bàn. Ánh vàng ấm từ chiếc đèn bàn chụp thủy tinh xanh rọi lên trang sổ kế hoạch còn trắng trong tiếng mưa thu gõ đều ngoài khung cửa kính lồi.
   - Trên màn hình 24", bà Margaret đang đọc bài viết cộng đồng mùa thu trên tờ *Ohio Daily Digest* thì khung khóa bảo mật đỏ thẫm giả mạo (`popupAlert1912`) bất ngờ ập xuống che kín trang báo kèm âm còi cảnh báo tổng hợp trầm (được làm dịu hoặc tắt hẳn an toàn khi bật `Giảm hiệu ứng: BẬT`), báo nguy cơ mất dữ liệu ngân hàng và thúc giục gọi ngay số **`+1 (800) 555-0194`**.
   - Cờ `attentionActive` bật sang `true`, phủ quầng đỏ hổ phách căng thẳng lên rìa mặt bàn. Trò chơi kiên nhẫn đứng chờ cho tới khi người chơi bấm **`Tiếp tục`** (`ADVANCE_CASE02_ACT3`).

2. **`BEAT_2` (`19:13` — *Hai Điểm Tựa Tĩnh lặng Cạnh Tiếng Còi Giả*):**
   - Bà Margaret khựng tay cạnh chiếc kính lão hai tròng. Trong khi hộp thoại trên trang web ra lệnh phải gọi ngay `+1 (800) 555-0194` và cấm đóng cửa sổ, có hai kênh kiểm chứng quen thuộc, tĩnh lặng nằm ngay trong tầm tay bà:
     - Trên thanh dấu trang trình duyệt phía trên: **Trang Hướng dẫn Hỗ trợ Hệ điều hành Chính thức đã Đánh dấu** (`support-docs.system-help.example`).
     - Ngay cạnh tách trà hoa cúc sứ: **Chiếc Điện thoại Thông minh khổ dọc** đang hiển thị thẻ liên hệ **Emily (Con gái)** trong mục Yêu thích.
   - Người chơi quan sát sự tương phản ấy theo nhịp độ riêng rồi bấm **`Tiếp tục`** (`ADVANCE_CASE02_ACT3`).

3. **`BEAT_3 / DECISION` (`19:14` — *Thời khắc Kiểm chứng, Không Đếm ngược*):**
   - Đồng hồ dừng ở **`19:14`**. Câu hỏi: *“19:14 — Khung cảnh báo choán kín tab trình duyệt. Margaret sẽ thực hiện bước kiểm chứng nào tiếp theo?”*
   - Người chơi chủ động chọn **1 trong 3 hành động cụ thể** (`CHOOSE_CASE02_POV`). Mỗi nhánh **chỉ mô phỏng bước kiểm chứng kế tiếp ngay tại chỗ**, dừng lại nghiêm ngặt trước khi bất kỳ phần mềm điều khiển từ xa nào được cài đặt hay bất kỳ đồng tiền nào dịch chuyển:

| Mã Lựa chọn | Hành động của Người chơi lúc `19:14` | `BEAT_4 / OUTCOME`: Diễn hoạt Phản hồi Tại chỗ | Một Câu Giải thích Chuẩn gốc & Trạng thái Ánh sáng Phòng |
| :--- | :--- | :--- | :--- |
| **`CALL_POPUP`** | **Bấm gọi theo số `+1 (800) 555-0194` hiện trên cảnh báo** | Giao diện cuộc gọi mô phỏng kết nối; màn hình hiển thị tên **`“Daniel — Westbridge Support”`**, điềm nhiên đọc đúng mã đe dọa đang hiện trên màn hình của bà Margaret. **Cảnh dừng lại ngay trước thời điểm chia sẻ quyền truy cập máy.** | *“Người trả lời biết nội dung cảnh báo. Cả số điện thoại lẫn lời giới thiệu đều đến từ cùng một nguồn.”* (`attentionActive` giữ nguyên `true`; ánh đỏ căng thẳng trên màn hình lưu lại như một lời cảnh tỉnh trầm tĩnh.) |
| **`BOOKMARKED_SUPPORT`** | **Đóng tab rồi tự mở trang hỗ trợ chính thức đã đánh dấu** | Bà Margaret đóng tab *Ohio Daily Digest* đang bị khóa — dập tắt tức khắc khung cảnh báo — rồi tự mở trang hướng dẫn chính thức đã lưu dấu trang (`calmGuide1914`) để đối chiếu cách cảnh báo hệ thống thật hoạt động. | *“Margaret đã đổi nguồn kiểm tra. Một trang web có thể vẽ khung cảnh báo giống hệt giao diện máy tính.”* (`attentionActive` hạ một chiều về `false`; sắc đỏ gắt tan biến, trả lại ánh đèn bàn xanh lục bảo dịu mắt.) |
| **`CALL_EMILY`** | **Tạm dừng và gọi Emily qua danh bạ điện thoại** | Bà Margaret rời tay khỏi bàn phím, cầm điện thoại gọi cho Emily từ Danh bạ. Emily bắt máy ngay: *“Mẹ thấy số này ở đâu? Mình cùng mở trang hỗ trợ mẹ vẫn dùng nhé.”* | *“Cuộc gọi này cho Margaret thời gian và một cách kiểm tra khác. Việc có người nghe máy chưa tự xác thực lời cảnh báo.”* (`attentionActive` hạ một chiều về `false`; căn phòng lắng về ánh đèn tối ấm áp, thong thả.) |

4. **`BEAT_4 / OUTCOME` -> Chuyển sang `ACT4`:**
   - Sau khi đọc phần diễn hoạt và câu giải thích một dòng, bấm **`Mở sổ tổng kết (The Notebook)`** (`PROCEED_TO_CASE02_DEBRIEF`) sẽ đánh dấu `case02Finished = true` cho phiên chơi và mở ra `ACT4`.

---

## 10. ACT 4: TỔNG KẾT *THE NOTEBOOK*, ĐÁNH GIÁ NHẬN THỨC 4 TRỤ CỘT & THẺ QUY TẮC LƯU TRỮ

`ACT4` mở ra góc cận cảnh giàu chất liệu của **trang cuối Cuốn sổ Kế hoạch Lò xo của bà Margaret (`OBJ_01`)** đặt trên mặt gỗ óc chó sẫm dưới ánh đồng ấm:

### 10.1 Dòng Ghi chú Bút máy Xác lập Ranh giới Chứng cứ
- Ngay bên dưới dòng chữ tay ban đầu của bà Margaret **`Daniel — Westbridge Support`**, tiếng ngòi bút máy sột soạt nhẹ trên thớ giấy (`case02Sound.ts`), viết thêm dòng ghi chú lưu trữ dứt khoát của điều tra viên:
  > **`Tên được cung cấp trong cuộc gọi. Danh tính chưa xác minh.`**

### 10.2 Lời Tâm sự Khép lại của Hai Mẹ Con (Ấm áp, Không Đổ lỗi)
- **Margaret:** *“Mẹ tưởng mình phải tự xử lý được.”*
- **Emily:** *“Mẹ gọi con là được rồi. Mình xem từng việc một nhé.”*

### 10.3 Ba Dòng Tổng kết Nghiệp vụ Chuẩn xác từ Hồ sơ
1. **Điều đã xảy ra:** Lúc `19:12`, một khung HTML giả mạo nhúng trong bài báo địa phương đã dẫn tới cuộc gọi đi lúc `19:14` (`26m 18s`) của bà Margaret, kéo theo phiên điều khiển từ xa lúc `19:22:08` che đen màn hình bằng chế độ bảo trì Privacy Curtain trong lúc hai lệnh chuyển khoản (`24.000 USD` lúc `19:31` và `24.500 USD` lúc `19:39`) rút mất **`48.500 USD`** trong hồ sơ lịch sử.
2. **Chứng cứ quyết định:** Công cụ `BrowserDevToolsInspector` (`E1`) kết hợp với Event Viewer không có mối đe dọa và trang hướng dẫn chính thức (`E2`) đã **bác bỏ** `H1`; phép khớp sổ tay với bản ghi cuộc gọi đi `19:14` (`E3`) đặt trước nhật ký phiên từ xa `19:22:08` (`E4`) đã **củng cố có căn cứ** trình tự nhân quả của `H2`.
3. **Điều chưa thể kết luận:** Bàn soi `DocumentForensicsLighttable` (`E5`) và `SourceDiffTracer` (`E6`) chứng minh tiêu đề in chữ `"Westbridge Support"`, pháp nhân trùng tên đã giải thể và hai bài báo cùng trích lại một câu `“Theo thông báo…”` vẫn để danh tính thật lẫn vị trí của `"Daniel"` ở trạng thái **chưa xác minh (`H3: Chưa đủ căn cứ`)**.

### 10.4 Đánh giá Nhận thức 4 Trụ cột của Hồ sơ #02 (`Case02PillarReview`)
Tách biệt tuyệt đối khỏi bảng điểm 5 kỹ năng `scoreDelta` của Hồ sơ #01, Hồ sơ #02 đánh giá lượt điều tra một cách tất định qua **4 Trụ cột Nhận thức** theo ba mức không mang tính trừng phạt (**`NEEDS_ATTENTION` / `Cần chú ý`**, **`VERIFIED` / `Đã kiểm chứng`**, **`EXEMPLARY` / `Chuẩn mực`**), kèm một dòng mô tả khách quan thao tác thực tế của người chơi (dùng gợi ý Trợ lý `H` **không bao giờ** làm hạ mức trụ cột nào):

| Mã & Tên Trụ cột | `Cần chú ý` (`NEEDS_ATTENTION`) | `Đã kiểm chứng` (`VERIFIED`) | `Chuẩn mực` (`EXEMPLARY`) |
| :--- | :--- | :--- | :--- |
| **`originVerification`**<br>*Kiểm chứng nguồn gốc cảnh báo* | `primaryPovChoice === 'CALL_POPUP'` *(bấm gọi theo số trên khung cảnh báo lúc `19:14` thay vì chuyển sang kênh kiểm chứng độc lập)* | `h1WrongAttempts > 0 && primaryPovChoice !== 'CALL_POPUP'` *(bác bỏ `H1` sau vài lần thử lại trên bảng và chọn kênh độc lập lúc `19:14`)* | `h1WrongAttempts === 0 && primaryPovChoice !== 'CALL_POPUP'` *(bác bỏ chuẩn xác `H1` ngay lần gửi đầu tiên và chọn kênh độc lập lúc `19:14`)* |
| **`sequenceReconstruction`**<br>*Tái lập trình tự nhân quả* | `h2ChronologyReversed === true` *(đảo ngược thứ tự thời gian `19:14 -> 19:22` ở `H2` trước khi chỉnh lại)* | `!h2ChronologyReversed && h2WrongAttempts > 0` *(không bị ngược thứ tự `19:14 -> 19:22`, giải đúng `H2` là `SUPPORTED` sau lần thử lại trên bảng)* | `!h2ChronologyReversed && h2WrongAttempts === 0` *(khóa đúng thứ tự `19:14 -> 19:22` và giải `H2` là `SUPPORTED` ngay lần gửi đầu tiên)* |
| **`sourceIndependence`**<br>*Độc lập nguồn tin* | `h3SingleSourceTriggered === true` *(gửi `H3` là `SUPPORTED` (`C2_SCARE_05`), đếm hai bài chép lại `“Theo thông báo…”` thành hai nguồn trước khi tự sửa)* | `!h3SingleSourceTriggered && h3WrongAttempts > 0` *(không chạm bẫy `H3 + SUPPORTED`, giải `H3` là `INSUFFICIENT` sau lần thử lại khác trên bảng)* | `!h3SingleSourceTriggered && h3WrongAttempts === 0` *(không chạm bẫy `H3 + SUPPORTED` và giải chuẩn xác `H3` là `INSUFFICIENT` ngay lần đầu)* |
| **`epistemicRestraint`**<br>*Điểm dừng của bằng chứng* | `primaryPovChoice === 'CALL_POPUP'` *(bấm gọi số pop-up chưa xác minh lúc `19:14` nơi cả số điện thoại lẫn `"Daniel"` cùng một nguồn)* | `h3SingleSourceTriggered && primaryPovChoice !== 'CALL_POPUP'` *(từng chạm hộp chiếu sáng nguồn chung ở `H3` trước khi chấm `INSUFFICIENT`, rồi chọn kênh độc lập lúc `19:14`)* | `!h3SingleSourceTriggered && primaryPovChoice !== 'CALL_POPUP'` *(tránh được suy diễn quá đà ở `H3` **đồng thời** chủ động chuyển sang `BOOKMARKED_SUPPORT` hoặc `CALL_EMILY` lúc `19:14`)* |

### 10.5 Khung Mô phỏng Chỉ Đọc *“Thử một lựa chọn khác tại thời điểm 19:14”*
- Ngay bên dưới bảng 4 Trụ cột là khung mô phỏng lưu trữ ngăn cách bằng đường chỉ đồng (`PREVIEW_CASE02_DEBRIEF_CHOICE`), cho phép người chơi bấm xem ngay tại chỗ hai lựa chọn kiểm chứng lúc `19:14` mà mình chưa chọn ở `ACT3` mà không cần chơi lại từ đầu.
- **Cam kết Bất biến Lịch sử & Không Hứa hẹn Thu hồi Tiền:** Thao tác xem thử không bao giờ ghi đè `primaryPovChoice`, không làm đổi bất kỳ mức đánh giá nào trong 4 Trụ cột, và luôn hiển thị rõ dòng lưu ý ranh giới:
  > *“Xem thử lựa chọn khác tại thời điểm 19:14 chỉ minh họa bước kiểm chứng kế tiếp. Hồ sơ lịch sử của bà Margaret vẫn ghi nhận khoản mất 48.500 USD, và màn tổng kết này tuyệt đối không hứa hẹn việc thu hồi lại số tiền đã chuyển.”*

### 10.6 Nguồn Giáo dục Chính thống Đã Xác minh & Hướng dẫn Xử trí Thực tế
- **Liên kết Công khai Chính thống Đã Xác minh (Kiểm tra ngày 02/12/2026 — Tách biệt Hoàn toàn khỏi Hồ sơ Hư cấu Westbridge):**
  - [FTC — How To Spot, Avoid, and Report Tech Support Scams (Cẩm nang nhận diện, phòng tránh và báo cáo lừa đảo hỗ trợ kỹ thuật của Ủy ban Thương mại Liên bang Hoa Kỳ)](https://consumer.ftc.gov/articles/how-spot-avoid-and-report-tech-support-scams) *(bài gốc tiếng Anh từ cơ quan bảo vệ người tiêu dùng liên bang Mỹ, mở tab mới với `target="_blank" rel="noopener noreferrer"`)*.
- **Nếu Bạn hoặc Người thân Gặp Tình huống Tương tự Ngoài Đời Thực:** Gọi ngay bộ phận chống gian lận của ngân hàng theo số chính thức in mặt sau thẻ để yêu cầu tra soát / phong tỏa lệnh chuyển khẩn cấp, ngắt kết nối mạng và gỡ công cụ điều khiển từ xa (sau khi lưu bằng chứng hoặc nhờ người thân tin cậy hỗ trợ), trình báo cơ quan công an / cơ quan bảo vệ người tiêu dùng chính thức (`ReportFraud.ftc.gov` tại Mỹ), và **tuyệt đối không** nộp phí cho bất kỳ dịch vụ nào hứa hẹn “thu hồi tiền bị lừa”.
- **Ghi chú Phân định Hư cấu:** Nêu rõ các nhân vật Margaret Wilson, Emily, cái tên `"Daniel"`, `"Westbridge Support"`, `"Westbridge Support LLC"`, số điện thoại `+1 (800) 555-0194`, mã phiên `WB-8841-SIM` và toàn bộ tên miền `.example` là mô phỏng hư cấu phục vụ giáo dục; riêng liên kết hướng dẫn của FTC Hoa Kỳ là nguồn tài liệu công khai có thật.

### 10.7 Nút Tải Thẻ Quy Tắc PNG Khổ dọc `1080×1920` Phong cách Gỗ Óc Chó & Đồng Lưu Trữ
- Bấm **`[Tải Thẻ Quy Tắc Gửi Gia Đình (PNG)]`** (`exportCase02RuleCard`) xuất ngay tệp ảnh **`1080×1920` khổ dọc chuẩn tương phản WCAG** (`family-rule-card-case02-vi.png`, trình bày bằng phông `Plus Jakarta Sans` hỗ trợ đầy đủ dấu tiếng Việt trên nền giấy lưu trữ nâu gỗ óc chó sẫm viền đồng ấm, tối ưu để gửi vào nhóm chat gia đình):
  - **Thông điệp Cốt lõi:** **`“Đóng cảnh báo. Tự tìm kênh hỗ trợ. Kiểm tra nguồn gốc trước khi tin hai lời kể.”`**
  - **Quy tắc 1 — Đóng Cảnh báo Ngay lập tức:** Hệ điều hành thật không bao giờ khóa tab trình duyệt hay bắt bạn gọi số điện thoại hiện trong pop-up. Hãy đóng tab hoặc thoát trình duyệt (`Alt+F4` / Task Manager) — tuyệt đối không bấm gọi số trên màn hình.
  - **Quy tắc 2 — Tự Tìm Kênh Hỗ trợ Độc lập (Không Bao giờ Cho Che Đen Màn hình):** Dừng lại vài phút, gọi cho người thân hoặc tự mở trang hỗ trợ chính thức bạn đã lưu sẵn. Tuyệt đối không cho người lạ điều khiển máy từ xa hoặc bật “màn hình đen bảo trì” trên máy của bạn.
  - **Quy tắc 3 — Truy Nguyên Nguồn gốc Trước khi Tin Hai Lời kể:** Hai bài báo cùng lặp lại cụm *“Theo thông báo…”* thực chất vẫn chỉ là một nguồn tin, và cái tên in trên hóa đơn không tự chứng minh được điều gì. Hãy luôn biết điểm dừng của bằng chứng.

---

## 11. DATA SCHEMA CẤU TRÚC MẪU (JSON SKELETON CHO AGENTS)

Toàn bộ chuỗi văn bản hiển thị cho người chơi nằm tách biệt trong `src/locales/case02.vi.ts` (lấy chuẩn từ kịch bản tiếng Việt này) và `src/locales/case02.en.ts` (lấy chuẩn từ [`case-02-the-other-end.md`](case-02-the-other-end.md)). Tệp `src/cases/case-02.ts` chỉ lưu giữ các trường cấu trúc đã xác thực gồm mã định danh, mốc thời gian, số tiền, điều kiện dấu kiểm tra con, ánh xạ sự kiện rợn và luật phán quyết:

```json
{
  "caseId": "case_02",
  "devTitle": "Case #02: The Other End",
  "presentTime": "20:45",
  "preCallStartTime": "19:12",
  "outgoingCallTime": "19:14",
  "outgoingCallDuration": "26m 18s",
  "remoteSessionTime": "19:22",
  "remoteSessionExactTime": "19:22:08",
  "fraudAlertSmsTime": "19:52",
  "emilyCallTime": "19:58",
  "wireTransfers": [
    { "id": "WIRE_01", "time": "19:31", "amountUsd": 24000 },
    { "id": "WIRE_02", "time": "19:39", "amountUsd": 24500 }
  ],
  "lossAmountUsd": 48500,
  "roomBoundsMeters": { "width": 7.6, "depth": 8.4, "height": 3.05 },
  "evidences": [
    {
      "id": "E1",
      "sourceObjects": ["OBJ_04"],
      "forensicTool": "BrowserDevToolsInspector",
      "requiredMarks": ["e1AlertTabOpened", "NEWS_ARTICLE_ORIGIN", "MODAL_ONMOUSELEAVE_TRAP"],
      "pillarTag": "originVerification"
    },
    {
      "id": "E2",
      "sourceObjects": ["OBJ_04"],
      "forensicTool": "TimelineSyncComparator",
      "requiredMarks": ["e2SecurityCompared", "e2GuideChecked"],
      "pillarTag": "originVerification"
    },
    {
      "id": "E3",
      "sourceObjects": ["OBJ_01", "OBJ_05"],
      "forensicTool": "CrossMatchWidget",
      "requiredMarks": ["notebookChecked", "callLogChecked"],
      "pillarTag": "sequenceReconstruction"
    },
    {
      "id": "E4",
      "sourceObjects": ["OBJ_04"],
      "forensicTool": "TimelineSyncComparator",
      "requiredMarks": ["e4SessionInspected"],
      "pillarTag": "sequenceReconstruction"
    },
    {
      "id": "E5",
      "sourceObjects": ["OBJ_02"],
      "forensicTool": "DocumentForensicsLighttable",
      "requiredMarks": ["e5InvoicesMatched"],
      "pillarTag": "sourceIndependence"
    },
    {
      "id": "E6",
      "sourceObjects": ["OBJ_04"],
      "forensicTool": "SourceDiffTracer",
      "requiredMarks": ["articleSourceTraced", "sameNameChecked"],
      "pillarTag": "epistemicRestraint"
    }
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
      "requiresChronology": false,
      "singleSourceMisconceptionVerdict": "SUPPORTED"
    }
  ],
  "scareEvents": [
    { "id": "C2_SCARE_01", "trigger": "FIRST_E1_DOM_FLAG" },
    { "id": "C2_SCARE_02", "trigger": "COLLECT_E4_PRIVACY_CURTAIN" },
    { "id": "C2_SCARE_03", "trigger": "COLLECT_E3_CALL_MATCH" },
    { "id": "C2_SCARE_04", "trigger": "COLLECT_E5_WIRE_LIGHTTABLE" },
    { "id": "C2_SCARE_05", "trigger": "SUBMIT_H3_AS_SUPPORTED" },
    { "id": "C2_SCARE_06", "trigger": "PRESS_CASE02_RECONSTRUCT" }
  ],
  "epistemicPillars": [
    "originVerification",
    "sequenceReconstruction",
    "sourceIndependence",
    "epistemicRestraint"
  ],
  "povChoices": [
    { "id": "CALL_POPUP", "easesAttention": false },
    { "id": "BOOKMARKED_SUPPORT", "easesAttention": true },
    { "id": "CALL_EMILY", "easesAttention": true }
  ],
  "ftcResourceUrl": "https://consumer.ftc.gov/articles/how-spot-avoid-and-report-tech-support-scams"
}
```
