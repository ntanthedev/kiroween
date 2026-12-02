# Kiroween · Playbook riêng sau vòng Design
Ngày 02/12/2026. Bản review GitHub main tại `d4fda376bdba5fe94cf3ca35acfde3c28fd8bb9a`. Tài liệu dành cho người điều phối. Bản playbook cùng tên đã tồn tại công khai ở root repo tại commit này. Bản cập nhật này giữ ngoài checkout. Phần nộp bài và kinh nghiệm đội thắng nằm cuối tài liệu.

## 1. Bắt đầu từ trạng thái hiện tại

Repo có AGENTS.md, product/tech/structure steering, case-engine/requirements.md và design.md, hai bản truyện VI/EN. Cấu hình MCP có context7, chrome-devtools, playwright, sequential-thinking. Chưa có tasks.md, package.json, mã ứng dụng hoặc hook trong cây Git được kiểm. Máy của bạn có thể có diff mới hơn.

Mở phiên Spec hiện tại, đọc git status và diff local. Làm prompt 1 dưới đây. Khi các mục chặn đã đóng, duyệt design, tạo tasks bằng prompt 2. Sau đó mới đánh giá task nào nặng trong **bản ghi riêng** theo ID thật. Hai repo mẫu chỉ dùng để tham khảo cách làm.

## 2. Phạm vi có thể duyệt

Case 01 có cả vòng điều tra và hồi ức. Requirements R10/R11 và design phần Flashback đã quy định bốn beat, choice một lần, màn consequence ở ACT3 và debrief ở ACT4. Bảo toàn các ranh giới reducer / store / world / UI. Có thể duyệt quyết định phần cuối design về OBJ_01: UI quản lý overlay đang mở, engine giữ sự kiện lần đầu, nên mở sổ lại không cộng thẻ hay phát scare lần nữa. Tránh thêm một state machine chỉ để trình bày lời giải. [design.md · L334](https://github.com/ntanthedev/kiroween/blob/d4fda376bdba5fe94cf3ca35acfde3c28fd8bb9a/.kiro/specs/case-engine/design.md#L334) · [design.md · L964](https://github.com/ntanthedev/kiroween/blob/d4fda376bdba5fe94cf3ca35acfde3c28fd8bb9a/.kiro/specs/case-engine/design.md#L964)

Case 02 là **một vụ độc lập**. Catalog cố định ba slot; schema kiểm chính xác caseId và nhóm ID của vụ 01. Đổi tên placeholder thống nhất EN/VI và giữ nguyên tiến độ demo. Chỉ chuyển sang playable với spec riêng có phiên bản mới của luật catalog, chọn dữ liệu theo caseId, reset đúng active case, và test lại P29/P36. Tách dữ liệu, luật riêng của case và phần dùng chung khi Case 02 thực sự cần; không mở rộng tất cả type thành string. [design.md · L153](https://github.com/ntanthedev/kiroween/blob/d4fda376bdba5fe94cf3ca35acfde3c28fd8bb9a/.kiro/specs/case-engine/design.md#L153) · [design.md · L533](https://github.com/ntanthedev/kiroween/blob/d4fda376bdba5fe94cf3ca35acfde3c28fd8bb9a/.kiro/specs/case-engine/design.md#L533) · [requirements.md · L157](https://github.com/ntanthedev/kiroween/blob/d4fda376bdba5fe94cf3ca35acfde3c28fd8bb9a/.kiro/specs/case-engine/requirements.md#L157)

## 3. Những điểm cần xử lý trước Tasks

| Điểm | Quyết định và ví dụ kiểm |
|---|---|
| SUBMIT_COMBINATION | Design L249 từ chối unknown nhưng L321 bỏ qua rồi xét tiếp. Trong ACT2 đã thu 02,07, gửi [02,07,UNKNOWN] giữ nguyên state, số lần sai và event. [07,02,02] có thể giải DED_03 đúng một lần. [design.md · L249](https://github.com/ntanthedev/kiroween/blob/d4fda376bdba5fe94cf3ca35acfde3c28fd8bb9a/.kiro/specs/case-engine/design.md#L249) · [design.md · L321](https://github.com/ntanthedev/kiroween/blob/d4fda376bdba5fe94cf3ca35acfde3c28fd8bb9a/.kiro/specs/case-engine/design.md#L321) |
| Typo nguồn EN | “respDuyệt thionsibly” có thật ở §1 L8. Trả về “responsibly”. R19.5 lấy nguyên văn khi nội dung thuộc Required_Key_Set; riêng câu tổng quan này chưa chắc là một key runtime. [case-01-dem-xe-so.md · L8](https://github.com/ntanthedev/kiroween/blob/d4fda376bdba5fe94cf3ca35acfde3c28fd8bb9a/docs/story/case-01-dem-xe-so.md#L8) |
| Restart và properties | P7/P18/P19 thêm tiền điều kiện thử thao tác khi modal đóng và bắt đầu ở đúng phase, P8/P34 tính các submission/open có hiệu lực. Test riêng REQUEST_RESTART → SUBMIT_PIN → CANCEL_RESTART phải giữ điện thoại khóa. Đồng bộ bảng properties trong cả requirements và design. [requirements.md · L536](https://github.com/ntanthedev/kiroween/blob/d4fda376bdba5fe94cf3ca35acfde3c28fd8bb9a/.kiro/specs/case-engine/requirements.md#L536) |
| Selector và i18n | Thẻ kết luận đã giải có heading/text ngay ở 1/3; notice trả key/null hoặc visibility + content key; skill row có nameKey/levelKey; Hint trả textKey (nội bộ có thể dẫn xuất); PASSCODE và AREA trỏ OBJ_01 hết hiệu lực sau khi sổ được thu. Các key và semantics đã có một phần trong design; thống nhất hợp đồng ra UI. [design.md · L458](https://github.com/ntanthedev/kiroween/blob/d4fda376bdba5fe94cf3ca35acfde3c28fd8bb9a/.kiro/specs/case-engine/design.md#L458) · [design.md · L663](https://github.com/ntanthedev/kiroween/blob/d4fda376bdba5fe94cf3ca35acfde3c28fd8bb9a/.kiro/specs/case-engine/design.md#L663) |
| ACT3 và Store | R10.5/R11 nêu rõ Beat 4; sửa bảng getPhoneActions để đồng bộ. Chưa fully presented → action hiện và disabled; consequence → null. P32 xét FIFO tại lúc top-level dispatch trả về, sửa cả câu chữ R18.13; callback phải đọc snapshot đã commit của lượt hiện tại. [design.md · L475](https://github.com/ntanthedev/kiroween/blob/d4fda376bdba5fe94cf3ca35acfde3c28fd8bb9a/.kiro/specs/case-engine/design.md#L475) · [requirements.md · L464](https://github.com/ntanthedev/kiroween/blob/d4fda376bdba5fe94cf3ca35acfde3c28fd8bb9a/.kiro/specs/case-engine/requirements.md#L464) |
| Hai chi tiết bổ sung | getCaseStatus khai return CaseStatus nhưng sentinel UNAVAILABLE thiếu trong union. R18.5 giao event theo lúc delivery, R18.6 cấm replay event đã phát trước subscribe. Chốt người đăng ký trong state-listener lúc event hiện tại đã emit sẽ bắt đầu từ các event sau; vẫn kiểm unsubscribe trước từng delivery. [design.md · L156](https://github.com/ntanthedev/kiroween/blob/d4fda376bdba5fe94cf3ca35acfde3c28fd8bb9a/.kiro/specs/case-engine/design.md#L156) · [design.md · L437](https://github.com/ntanthedev/kiroween/blob/d4fda376bdba5fe94cf3ca35acfde3c28fd8bb9a/.kiro/specs/case-engine/design.md#L437) · [requirements.md · L455](https://github.com/ntanthedev/kiroween/blob/d4fda376bdba5fe94cf3ca35acfde3c28fd8bb9a/.kiro/specs/case-engine/requirements.md#L455) |

## 4. Cho người chơi hiểu từng bước khi nhập vai cô Lan

| Nhịp | Chi tiết người chơi thấy | Phản hồi mẫu, để tác giả duyệt VI/EN |
|---|---|---|
| 10/10 | Tự xác nhận nạp 2 triệu rồi thấy 2,4 triệu về | “Tiền thực sự đã về. Đó là lý do lần sau cô Lan tin lời hứa hơn.” |
| 12/10 | Thêm một lần rút và cả nhóm chúc mừng | “Lan nhìn thấy rất nhiều lời xác nhận. Tất cả đều đến từ cùng một nhóm.” |
| 15/10 | Suất VIP cuối, phải giấu Minh, tài khoản đóng băng | “Lúc cô cần một người đối chiếu nhất, cô đã được dặn phải giữ bí mật.” |
| 23:15 | Tin nhắn của Hùng và cuộc gọi của Minh hiện đủ | Đợi lựa chọn. Trên Consequence, cho nhân vật làm một việc cụ thể rồi hiện một câu giải thích riêng cho A/B/C. |
| Hệ quả | A chuyển thêm 20 triệu; B từ chối Minh, giữ 20 triệu; C nghe Minh, giữ 20 triệu và cùng giữ chứng cứ | A: “Lời hứa lấy lại khoản cũ đã tạo ra khoản mất thứ hai.” B: “Lan đã dừng chuyển tiền. Cô vẫn phải đối diện sự việc một mình.” C: “Khi hai mẹ con đọc lại tin nhắn cùng nhau, yêu cầu giữ bí mật mất tác dụng.” |

Dùng nhịp xác nhận/Next và Consequence có sẵn. Mẫu “Điều vừa xảy ra” ở ảnh tham khảo phù hợp ngay sau hành động; chỉ nhắc phần thông tin người chơi vừa biết. ACT4 mới xếp lại toàn bộ timeline và cho xem hai phương án còn lại.

## 5. Khi nào tạo hook và khi nào phân việc?

| Mốc | Hành động |
|---|---|
| Design hiện tại | Rà spec; chưa có command triển khai để hook thực thi. |
| Design duyệt → Tasks | Generate Tasks. Liên kết ID tới requirement/property, dependency, vùng ghi và tiêu chí kiểm. Tra coverage P1–P36; số property không quyết định số task. |
| Scaffold đã chạy | Ghi các lệnh thực chạy xanh vào structure.md. Tạo command hook PostTaskExec chạy nhóm kiểm nhanh phù hợp. Đo thời gian rồi mới thêm kiểm nặng. |
| Case data và locales đã có validator | PostFileSave lọc đúng đường dẫn; gọi validator qua package script đã xác nhận. Kiểm thử bằng đổi một key trong fixture rồi phục hồi. Dùng cùng script khi thay đổi qua Claude/Gemini. |
| Có bản browser | Dùng Playwright chơi từ sổ đến thẻ thật và ca đóng overlay; khi cần dùng Chrome DevTools chẩn đoán. Smoke đầy đủ trước tích hợp. |
| Có tasks.md thật | Đọc ID, codebase, mức mơ hồ, số lớp bị ảnh hưởng, nguy cơ chặn người khác và test tái hiện. Trả riêng *chỉ các task đáng model mạnh*, kèm lý do và điều kiện hạ model. Phần còn lại dùng cấu hình thường. |

Nguồn cấu hình: [Kiro Hooks](https://kiro.dev/docs/hooks/). Theo AGENTS.md, integrator cập nhật trạng thái task. Quy ước push của implementation không áp dụng cho phiên review local mà bạn đã yêu cầu giữ riêng.

## 6. Hai prompt cho Kiro

### Prompt 1 · Resolve trong Spec hiện tại

Bạn đang làm chủ spec case-engine trong Kiro IDE, ở phiên Spec hiện có. Đây là lượt chỉnh tài liệu local trước Tasks. Đọc AGENTS.md, requirements.md, design.md, kịch bản EN/VI và git diff hiện tại. Giữ các sửa đổi local đang có; kiểm tra từng finding bằng nội dung, vì số dòng dựa trên d4fda37. Không commit, push, tạo PR, viết code hoặc thêm cấu hình model vào repo.

1. Sửa typo ở §1 EN. Với SUBMIT_COMBINATION, validate toàn bộ ID thô trước khi dedup. Có một ID lạ thì giữ Run_State, wrongCombinations và events. Đồng bộ R2.6, §Deduction board, P10/P13; ví dụ một cặp thắng cộng UNKNOWN và một cặp thắng có bản sao hợp lệ.
2. P7/P18/P19: dùng tiền trạng thái có thể thực hiện thao tác, ghi rõ Phase, trạng thái bảng và restartConfirmationVisible=false nếu cần. P8/P34 xét action có hiệu lực trong run, kể cả lần mở điện thoại. Giữ một test cố tình thao tác khi modal mở để chứng minh no-op. P32 VÀ R18.13: phân biệt state đã commit bên trong listener với state sau khi dispatch ngoài cùng rút hết FIFO. Chốt eligibility của subscriber theo R18.5–7 khi đăng ký giữa lượt notify; thêm một ví dụ subscribe và unsubscribe ở giữa lượt.
3. R8.1: đọc được headingKey/textKey ngay khi giải 1 kết luận. Làm rõ key và unavailable result của coming-soon, skill name/level, Hint và phone actions; bảo toàn selector đếm/ID hiện có nếu cần. PASSCODE nhắm OBJ_01 cũng được clear khi nhận CLUE_01; không tự sinh hint mới. getPhoneActions chỉ có ở Beat 4 trước khi chọn, disabled cho đến report-presented; null ở Beat 1–3 và Consequence. Cập nhật bảng selector, type, R19/R20 và các property tương ứng ở cả hai tài liệu. Ghi rõ kiểu trả về của getCaseStatus bao gồm sentinel ngoài phase.
4. Hồi ức Case 01 giữ nguyên 4 beat, click để tiến, không timer. Bổ sung một câu giải thích ngắn cho mỗi beat 1–3 sau hành động/thông tin thích hợp; Beat 4 chỉ hiện hệ quả và lời giải theo đúng nhánh đã chọn sau khi chọn. A: phí thu hồi gây thêm thiệt hại; B: từ chối cuộc gọi và giữ 20 triệu nhưng vẫn một mình; C: nghe Minh, lưu chứng cứ, cùng trình báo, giữ 20 triệu. 300 triệu đã mất ở cả ba. Không lộ trước đáp án, không thêm điểm hoặc một pha bắt buộc. Đưa copy đã duyệt vào §9 EN/VI, tận dụng key beat/consequence hiện có, chỉ thêm key nếu UI cần hiển thị riêng. Nếu phải thêm trạng thái/action, giải thích lý do trước. ACT4 giữ chức năng tổng kết.
5. Đề xuất duyệt thay tên hồ sơ case_02 ở §2 EN/VI sang The Other End / Đầu dây bên kia. Giữ nguyên caseId, quy tắc LOCKED → COMING_SOON và R1.14 trong scope hiện tại. Nội dung chi tiết của Case 02 ở brief riêng; đợi spec triển khai riêng mới chuyển playable. Không nhét luật Case 02 vào Case 01.

Trả bảng “finding → file/mục đã sửa hoặc đã đúng → một ca kiểm”. Phân biệt lỗi vừa sửa với phần đã có trên máy. Cho tôi xem diff local, vị trí một màn giải thích mẫu và các quyết định còn cần duyệt; dừng trước Generate Tasks.

### Prompt 2 · Sau khi đã duyệt diff Design

Design đã duyệt. Generate Tasks cho duy nhất case-engine dựa vào requirements/design hiện tại. Với mỗi task ghi ID, requirement/property, dependency, file sở hữu, hành vi kiểm được và bằng chứng để bàn giao. Gom theo những mốc có thể chạy được. Cho thấy commit mốc sớm nhất để world và UI dùng chung store thật qua thao tác sổ; liệt kê phần kiểm còn lại trước khi đóng spec. Chạy typecheck/test/lint sau khi có scaffold; hook chỉ có nhiệm vụ gọi lại lệnh đã chạy xanh. Không gán model hoặc quota vào tasks.md, không commit/push. Trả danh sách task và dependencies để tôi đánh giá riêng sau, chưa Run all Tasks.

### Khi mở nhánh Case 02

Đọc CASE_02_THE_OTHER_END.md như bản đề xuất biên tập. Nếu chỉ duyệt đưa vào catalog, đồng bộ tên EN/VI, giữ trạng thái. Nếu duyệt làm playable, tạo feature spec riêng; ghi rõ delta R1/R3/R16, P17/P29/P36, chọn case, reset, nguồn/locale riêng và chơi lại hai case. Cắt tìm kiếm mở, voice acting, phòng thứ hai độc nhất và nhánh hội thoại sâu trước khi cắt bài học hai bài cùng dẫn một nguồn. Không có yêu cầu phân model ở giai đoạn này.

## 7. Hai repo mẫu và hai đội thắng đã làm gì

| Nguồn | Điều nên mang vào Đêm Xé Sổ |
|---|---|
| **AbdulHadi1010/kiro-hackathon-kit** | Starter hỏi điều còn thiếu rồi tạo steering, reviewer và spec đầu. Vibe kit bổ sung hook theo stack. Bạn đã chốt game và có ba MCP, nên chỉ lấy cách phỏng vấn ngắn, tạo reviewer và kiểm sau mỗi task. [README](https://github.com/AbdulHadi1010/kiro-hackathon-kit/blob/main/README.md) |
| **coleam00/dynamous-kiro-hackathon** | Nhịp nạp context → lập kế hoạch tính năng → thực hiện → review (`@prime`, `@plan-feature`, `@execute`, `@code-review` trong template). Với repo này, chuyển nhịp đó thành spec native và gói bàn giao. Lệnh có tiền tố @ thuộc template. [README](https://github.com/coleam00/dynamous-kiro-hackathon) |
| **InteractionKit, hạng nhất toàn cuộc 2025** | Nhóm mô tả hook nối gesture mới vào nhiều chỗ, steering giữ ranh giới kiến trúc, Context7 tra API khi làm computer vision. Tương ứng ở game của bạn là thêm một clue rồi kiểm ngay ID, tham chiếu từ kết luận và bản dịch. [Bài dự thi và giải thưởng](https://devpost.com/software/kiro-interactionkit) |
| **SpookBnB, hạng ba toàn cuộc 2025** | Họ dùng spec và steering qua nhiều phiên, vibe các chi tiết tương tác và dùng hook xử lý nhu cầu ngôn ngữ. Phần horror làm thay đổi cách người chơi sử dụng giao diện. Với bạn, tiếng gõ cửa và điện thoại rung có lý do vì người chơi đang bị ép quyết định. [Cách đội xây game và kết quả](https://devpost.com/software/spookbnb-when-dark-mode-gets-truly-dark) |

## 9. Chốt nộp theo giờ Việt Nam

| Mốc đề xuất | Đầu ra |
|---|---|
| **02/12** | Kịch bản trong repo, steering, S1 và contract, phòng khối, một vòng chơi nhỏ đi xuyên suốt |
| **03/12** | Đủ 7 thẻ/3 kết luận/3 nhánh; EN và VI cho luồng chính; có preview public; hai người chơi mới thử nếu tìm được. Hỏi họ “Vì sao cô Lan thấy lời đề nghị rất đáng tin?” và “Bạn sẽ làm gì ở phút cuối?”. Ghi số người và câu trả lời thực |
| **04/12, ban ngày** | Sửa chỗ người chơi kẹt, chạy test, rà chữ ở 1366×768, tắt hiệu ứng để chơi lại, kiểm URL public từ cửa sổ riêng tư. Chốt footage và README |
| **04/12, 22:00** | Mốc nộp nội bộ. Hạn BTC là **05:00 sáng thứ Bảy 05/12/2026** giờ Việt Nam, tương ứng 14:00 PST ngày 04/12 |

**Category đề xuất: Costume Contest.** Năm tiêu chí Impact, Technological Implementation, Design, Innovation/Idea và Presentation có trọng số 20% mỗi mục. Để có cơ sở cho từng mục, quay một khó khăn thực tế trong gia đình, một quyết định có chứng cứ của Kiro, một cảnh chuyển vai rõ ràng, khoảnh khắc nhập vai có lựa chọn, và một lượt chơi chạy từ đầu đến hệ quả. Nếu cần cắt, bỏ shader phức tạp, bớt scare hoặc đồ trang trí trước. Giữ vòng điều tra, đổi POV, ba kết quả và bản EN chơi được. Hạng mục Best Student Project yêu cầu tất cả thành viên đội đều là sinh viên và cung cấp thông tin theo form.

**Mốc quay gợi ý — 2:40.** 0:00–0:15 câu hỏi về 20 triệu. 0:15–0:55 điều tra hai vật chứng. 0:55–1:20 ghép bảng và tua ngược. 1:20–1:55 cuộc gọi của Minh, lựa chọn và hệ quả. 1:55–2:25 một ví dụ đã kiểm chứng về spec, PBT hoặc MCP. 2:25–2:40 thẻ quy tắc và URL chơi. Có thể cắt dựng từ một lượt chơi thật dài 6–10 phút. Ghi chú chuyển đoạn nếu cần để giám khảo hiểu thời gian đã được rút ngắn.

**Hồ sơ nộp:** URL game hoạt động, GitHub public có mã nguồn/asset/hướng dẫn và license open source được GitHub nhận diện, commit `.kiro/` ở root, không ignore thư mục hay thư mục con; rà cấu hình để không commit secret. Ghi xuất xứ starter, assets và phần có sẵn. YouTube public dưới 3 phút, text description, testing instructions, write-up sử dụng Kiro và bản tiếng Anh theo thể lệ. Duy trì bản public suốt kỳ chấm. [Thể lệ 2026, tiêu chí và yêu cầu ngôn ngữ](https://kiroween.devpost.com/rules)

**Mẫu một dòng bằng chứng để điền khi làm**: “Ngày/commit — trước đó người chơi gặp ___ ở bước ___ — dùng tính năng Kiro ___ — quan sát ___ — sửa/quyết định ___ — test/ảnh ___ — công cụ và tác giả thực hiện ___.” Nếu PBT chưa tìm ra lỗi, ghi đúng thuộc tính đã kiểm và phạm vi đã chạy. Nếu chưa playtest trên máy thật, giữ trạng thái đó là chưa kiểm.